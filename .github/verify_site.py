"""Verificación local del paquete. No visita sitios de terceros ni envía formularios."""
import json
import re
import sys
from decimal import Decimal, InvalidOperation
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit
from xml.etree import ElementTree as ET
from verify_discovery import verify_discovery


def css_links(css):
    """Recoge fondos, iconos, tipografías y hojas de estilo asociadas."""
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    pattern = r"""url\(\s*(?:"([^"]*)"|'([^']*)'|([^"'()]+?))\s*\)"""
    return [a or b or c for a, b, c in re.findall(pattern, css)]


def verify_metadata(page, source, root):
    for block in re.findall(r'<script type="application/ld\+json">(.*?)</script>', source, re.S):
        data = json.loads(block)
        if data.get('@context') != 'https://schema.org' or data.get('url') != page.canonical:
            page.errors.append('datos estructurados sin contexto o URL correctos')
        for item in data.get('mainEntity', {}).get('itemListElement', []):
            if item['url'] not in {urljoin(page.canonical, link) for link in page.links}:
                page.errors.append('el catálogo anuncia un enlace ausente')
        if data.get('@type') == 'Product':
            offer = data['offers']
            if data.get('image') != page.meta.get('og:image'):
                page.errors.append('las imágenes del producto no coinciden')
            checkout = (root / 'tools/ix-trezzor/compra.html').read_text(encoding='utf-8')
            detail = re.search(r'\$([\d.]+)\s*<small>([A-Z]+)</small>', source)
            total = re.search(r'<strong>\$([\d.]+)\s+([A-Z]+)</strong>', checkout)
            try:
                if not all(m and Decimal(m[1]) == Decimal(offer['price'])
                           and m[2] == offer['priceCurrency'] for m in (detail, total)):
                    page.errors.append('el precio debe coincidir en ficha, compra y buscadores')
            except InvalidOperation:
                page.errors.append('precio de producto no válido')


def verify_captions(root, errors):
    source = (root / 'gaia/historia.es.vtt').read_text(encoding='utf-8')
    stamp = r'(\d{2}):(\d{2}):(\d{2}\.\d{3})'
    cues = re.findall(rf'^{stamp} --> {stamp}', source, re.M)
    if not source.startswith('WEBVTT') or not cues or len(cues) != source.count('-->'):
        errors.append('formato de subtítulos incorrecto')
    last = 0
    for h, m, s, hh, mm, ss in cues:
        start = int(h) * 3600 + int(m) * 60 + float(s)
        end = int(hh) * 3600 + int(mm) * 60 + float(ss)
        if not last <= start < end:
            errors.append('los subtítulos de GAIA se solapan o están invertidos')
            break
        last = end


class Page(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.links = []
        self.anchors = []
        self.metrics = []
        self.title = ''
        self.in_title = False
        self.templates = 0
        self.ids = set()
        self.alias = None
        self.errors = []
        self.meta = {}
        self.canonical = None
        self.headings = 0
        self.in_style = False
        self.feed(source)
        self.close()

    def handle_data(self, data):
        if self.in_title:
            self.title += data
        if self.in_style:
            self.links.extend(css_links(data))

    def handle_endtag(self, tag):
        if tag == 'title':
            self.in_title = False
        if tag == 'template':
            self.templates -= 1
        if tag == 'style':
            self.in_style = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'title':
            self.in_title = True
        if tag == 'template':
            self.templates += 1
        if tag == 'a' and attrs.get('href') and not self.templates and 'nofollow' not in attrs.get('rel', ''):
            self.anchors.append(attrs['href'])
        if tag == 'script' and (attrs.get('src') or '').endswith('site/medicion.js'):
            self.metrics.append(attrs.get('data-page'))
        if tag == 'style':
            self.in_style = True
        if 'style' in attrs:
            self.links.extend(css_links(attrs['style']))
        if tag == 'html' and not attrs.get('lang'):
            self.errors.append('falta el idioma del documento')
        if tag == 'img' and 'alt' not in attrs:
            self.errors.append('imagen sin atributo alt')
        if tag == 'h1':
            self.headings += 1
        if 'id' in attrs:
            if attrs['id'] in self.ids:
                self.errors.append('identificador duplicado #' + attrs['id'])
            self.ids.add(attrs['id'])
        if tag == 'link' and attrs.get('rel') == 'canonical':
            self.canonical = attrs.get('href')
        if tag == 'script' and attrs.get('data-tracks'):
            folder = attrs['src'].rsplit('/', 1)[0]
            self.links.extend(folder + '/' + track for track in attrs['data-tracks'].split())
        if tag == 'meta':
            self.meta[attrs.get('property') or attrs.get('name')] = attrs.get('content', '')
        for name in ('src', 'href', 'poster', 'data-photo'):
            if attrs.get(name):
                self.links.append(attrs[name])
        if tag == 'meta' and attrs.get('property') in ('og:url', 'og:image'):
            self.links.append(attrs['content'])
        if tag == 'meta' and attrs.get('http-equiv', '').lower() == 'refresh':
            self.alias = re.split(r'url\s*=\s*', attrs['content'], flags=re.I)[-1].strip()
            self.links.append(self.alias)


def verify(root):
    domain = (root / 'CNAME').read_text().strip()
    base = 'https://' + domain + '/'
    files = {f.relative_to(root).as_posix() for f in root.rglob('*') if f.is_file()}
    errors = []
    pages, resources = {}, {}
    expected = set()
    for name in sorted(files):
        if name.endswith(('.bat', '.zip', '.py')) or name.startswith(('.git', 'gaia/__manus__/')) or name == 'push.txt':
            errors.append(f'Archivo fuera de la web: {name}')
        if name.lower().endswith('.html'):
            source = (root / name).read_text(encoding='utf-8')
            page = pages[name] = Page(source)
            verify_metadata(page, source, root)
            resources[name] = page.links
            errors.extend(f'{name}: {message}' for message in page.errors)
            if '<title>' not in source or '<body' not in source:
                errors.append(f'Falta título o contenido en {name}')
            if not page.meta.get('viewport'):
                errors.append(f'Falta la configuración móvil en {name}')
            if page.alias:
                if urljoin(base + name, page.alias) != page.canonical:
                    errors.append(f'El destino de {name} difiere de su enlace canónico')
                continue
            if page.headings != 1:
                errors.append(f'{name}: se espera un título h1, hay {page.headings}')
            if 'noindex' not in page.meta.get('robots', '').lower():
                for field in ('description', 'og:title', 'og:image', 'og:url', 'twitter:card'):
                    if not page.meta.get(field):
                        errors.append(f'{name}: falta {field}')
                if not page.canonical or page.meta.get('og:url') != page.canonical:
                    errors.append(f'{name}: revisar URL canónica y URL para compartir')
                elif urlsplit(page.canonical).scheme != 'https' or urlsplit(page.canonical).hostname != domain:
                    errors.append(f'{name}: la URL canónica no pertenece al sitio')
                else:
                    expected.add(page.canonical)
        elif name.endswith('.css'):
            resources[name] = css_links((root / name).read_text(encoding='utf-8'))
    catalog = (root / 'site/catalog.js').read_text(encoding='utf-8')
    groups = json.loads(catalog.split('window.edProjects = ', 1)[1].strip().removesuffix(';'))
    for group, names in groups.items():
        for name in names:
            target = name if group == 'Extras' else f'{group}/{name}'
            if target not in pages:
                errors.append(f'{group}: falta {target}')
            elif pages[target].alias or pages[target].canonical not in expected:
                errors.append(f'El catálogo debe enlazar una página pública directamente: {target}')
    for link in ('estudio/index.html#contacto', 'tools/IX-Trezzor.html#prueba'):
        if link not in pages['index.html'].anchors:
            errors.append(f'Falta el acceso directo en la portada: {link}')
    if groups['tools'][0] != 'IX-Trezzor.html':
        errors.append('El acceso destacado de Tools debe ser IX-Trezzor')
    for path in ('tools/ix-trezzor/original.wav', 'tools/ix-trezzor/procesado.wav',
                 'black-pearl/entrada.mp4', 'black-pearl/pearl-hub.mp4'):
        if path not in files or not (root / path).stat().st_size:
            errors.append(f'Falta el medio solicitado desde JavaScript: {path}')
    verify_captions(root, errors)
    for name, links in resources.items():
        for link in links:
            if link.startswith(('data:', 'mailto:', 'tel:', 'javascript:')):
                continue
            url = urlsplit(urljoin(base + name, link))
            if url.hostname != domain:
                continue
            target = unquote(url.path).lstrip('/')
            if not target or target.endswith('/'):
                target += 'index.html'
            if target not in files:
                errors.append(f'{name}: recurso local ausente {target}')
            elif name in pages and pages[name].alias == link and target in pages and pages[target].alias:
                errors.append(f'{name}: redirección encadenada o circular hacia {target}')
            elif url.fragment and target in pages and unquote(url.fragment) not in pages[target].ids:
                if (target, url.fragment) != ('index.html', 'tools'):
                    errors.append(f'{name}: no existe #{url.fragment} en {target}')
    urls = ET.parse(root / 'sitemap.xml').findall('.//{*}loc')
    if not urls:
        errors.append('El mapa de páginas está vacío')
    if len(urls) != len(expected) or {item.text for item in urls} != expected:
        errors.append('El mapa y las direcciones canónicas públicas no coinciden')
    if 'Sitemap: ' + base + 'sitemap.xml' not in (root / 'robots.txt').read_text(encoding='utf-8'):
        errors.append('Revisar enlace al mapa en robots.txt')
    for item in urls:
        url = urlsplit(item.text)
        target = unquote(url.path).lstrip('/')
        if not target or target.endswith('/'):
            target += 'index.html'
        if url.hostname != domain or target not in pages or pages[target].alias:
            errors.append(f'Destino incorrecto en el mapa: {target}')
        elif 'noindex' in (root / target).read_text(encoding='utf-8').split('</head>', 1)[0].lower():
            errors.append(f'Página excluida de buscadores en el mapa: {target}')
    verify_discovery(root, base, pages, expected, errors)
    if errors:
        raise SystemExit('\n'.join(errors))
    print(f'OK · {len(pages)} páginas · {sum(map(len, resources.values()))} referencias · {len(urls)} URL públicas')


if __name__ == '__main__':
    verify(Path(sys.argv[1]).resolve())
