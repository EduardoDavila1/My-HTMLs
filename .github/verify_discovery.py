"""Comprueba la navegación desde el HTML inicial y los límites de medición antes de publicar."""
import json
import re
from collections import Counter, deque
from decimal import Decimal
from urllib.parse import urljoin
from urllib.robotparser import RobotFileParser

from configure_seo import GA_ID, SCRIPT
from discovery import file_name

SEARCH_BOTS = ('Googlebot', 'bingbot', 'OAI-SearchBot', 'Claude-SearchBot', 'PerplexityBot', 'Applebot')
FILES_WITHOUT_METRICS = {'tools/Alpha Check.html', 'Web/Insta.html'}


def graph(pages, start, base):
    """Cuenta solo enlaces de navegación reales. No abre imágenes, scripts o etiquetas canonical."""
    queue = deque([(start, 0)])
    distance = {}
    while queue:
        name, hops = queue.popleft()
        if name in distance or name not in pages:
            continue
        distance[name] = hops
        page = pages[name]
        if 'nofollow' in page.meta.get('robots', '').lower():
            continue
        for ref in ([page.alias] if page.alias else page.anchors):
            url = urljoin(base + name, ref)
            if url.startswith(base):
                queue.append((file_name(url), hops + 1))
    return distance


def check_video(name, data, page, errors):
    required = ('description', 'name', 'thumbnailUrl', 'uploadDate', 'embedUrl', 'duration', 'sameAs')
    if not all(data.get(prop) for prop in required):
        errors.append(f'{name}: ficha de video incompleta')
        return
    source = data['embedUrl']
    clip_id = source.rstrip('/').rsplit('/', 1)[-1]
    if not re.fullmatch(r'https://www\.youtube(?:-nocookie)?\.com/embed/[\w-]{11}', source):
        errors.append(f'{name}: revisa el reproductor de YouTube')
    if not any(link.split('?')[0] == source for link in page.links):
        errors.append(f'{name}: el reproductor del video anunciado no está en el HTML')
    if data['sameAs'] not in page.anchors or clip_id not in data['thumbnailUrl'] or clip_id not in data['sameAs']:
        errors.append(f'{name}: la imagen y el enlace deben apuntar al mismo video')
    if not re.fullmatch(r'\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:Z|[+-]\d\d:\d\d)', data['uploadDate']):
        errors.append(f'{name}: falta la fecha de publicación del video con zona horaria')
    if not re.fullmatch(r'PT(?:\d+H)?(?:\d+M)?\d+S', data['duration']):
        errors.append(f'{name}: duración de video no válida')


def check_measurement(code, errors):
    values = re.findall(SCRIPT, code)
    if len(values) != 1 or (values[0] and not re.fullmatch(GA_ID, values[0])):
        errors.append('Identificador de medición inválido')
    if re.search(r"""['"](purchase|generate_lead)['"]""", code):
        errors.append('Un clic no confirma un pago ni la recepción de un mensaje')
    # La etiqueta puede abrir una vista con la URL original en cuanto procesa «js».
    # Evita que un cambio de orden reactive esa vista y duplique la que emite el sitio.
    commands = re.findall(r"""gtag\(\s*['"](set|js|config)['"]""", code)
    views = re.findall(r"""send\(\s*['"]page_view['"]""", code)
    if (commands != ['set', 'js', 'config'] or len(views) != 1
            or not re.search(r'send_page_view\s*:\s*false\b', code)):
        errors.append('Revisa el inicio de Analytics. Antes de js debe desactivarse la vista automática')


def verify_discovery(root, base, pages, public_urls, errors):
    allowed = {file_name(url) for url in public_urls}
    distance = graph(pages, 'index.html', base)
    for name in sorted(allowed - distance.keys()):
        errors.append(f'{name}: no se alcanza por enlaces HTML desde el Index')
    if 'index.html' not in allowed:
        errors.append('Falta el Index en el mapa')
    for attr in ('title', 'description', 'og:image'):
        counts = Counter((pages[p].title if attr == 'title' else pages[p].meta.get(attr, '')).strip()
                         for p in allowed if p in pages)
        if '' in counts or any(n > 1 for n in counts.values()):
            errors.append(f'Revisa {attr} en el mapa. Hay valores ausentes o repetidos')

    markdown = (root / 'llms.txt').read_text(encoding='utf-8')
    links = re.findall(r'\]\((https?://[^)]+)\)', markdown)
    if len(links) != len(public_urls) or set(links) != public_urls:
        errors.append('El índice Markdown debe enlazar solo las direcciones públicas del mapa')
    robots = RobotFileParser()
    robots.parse((root / 'robots.txt').read_text(encoding='utf-8').splitlines())
    for bot in SEARCH_BOTS:
        if any(not robots.can_fetch(bot, url) for url in public_urls):
            errors.append(f'robots.txt limita el acceso de {bot} a una página del mapa')

    event_ids = set()
    formats = Counter()
    for name, page in pages.items():
        html = (root / name).read_text(encoding='utf-8')
        if re.search(r'<script[^>]+src=["\'][^"\']*(?:googletagmanager\.com|google-analytics\.com|manus-analytics\.com)', html, re.I):
            errors.append(f'{name}: se intenta cargar analítica fuera de la elección del visitante')
        if name not in allowed or name in FILES_WITHOUT_METRICS:
            if page.metrics:
                errors.append(f'{name}: la medición debe quedar fuera de esta página')
        elif page.metrics:
            key = page.metrics[0]
            if not re.fullmatch('[a-z][a-z0-9_]{0,39}', key or '') or key in event_ids or len(page.metrics) != 1:
                errors.append(f'{name}: identificador de medición ausente o repetido')
            event_ids.add(key)
        else:
            errors.append(f'{name}: falta el módulo de medición opcional')
        if name not in allowed:
            continue
        nodes = [json.loads(text) for text in re.findall(r'<script type="application/ld\+json">(.*?)</script>', html, re.S)]
        if not nodes:
            errors.append(f'{name}: faltan datos estructurados')
        for data in nodes:
            kind = data.get('@type')
            formats[kind] += 1
            if not kind or not data.get('name') or not data.get('url', '').startswith(base):
                errors.append(f'{name}: encabezado de datos estructurados incompleto')
            if kind == 'VideoObject':
                check_video(name, data, page, errors)
            if kind == 'Product':
                amount = Decimal(str(data['offers']['price']))
                summaries = [page.meta.get('description', ''), page.meta.get('og:description', ''),
                             page.title, page.meta.get('og:title', ''), html.partition('id="questions">')[2]]
                prices = [Decimal(n.replace(',', '')) for s in summaries
                          for n in re.findall(r'\$([0-9,]+(?:\.\d+)?)\s+MXN', s)]
                if any(n != amount for n in prices):
                    errors.append(f'{name}: precio diferente en el título, resumen o preguntas del producto')
            if kind == 'WebSite' and not (root / file_name(data['publisher']['logo'])).is_file():
                errors.append('El logo del estudio no se encuentra en el paquete')

    check_measurement((root / 'site/medicion.js').read_text(encoding='utf-8'), errors)
    if any(key not in event_ids for key in ('ix_trezzor', 'estudio', 'perla_negra', 'guia_compresion')):
        errors.append('Falta la medición opcional en una página de conversión')
    print(f'Enlaces HTML · {len(allowed & distance.keys())}/{len(allowed)} destinos · '
          f'{sum(formats.values())} fichas · {formats["VideoObject"]} videos · '
          f'{len(event_ids)} páginas preparadas para medición opcional')
