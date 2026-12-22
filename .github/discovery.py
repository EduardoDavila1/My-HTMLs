"""Navegación accesible y directorio público a partir de las mismas URL del sitemap."""
from html import escape
from html.parser import HTMLParser
from urllib.parse import quote, unquote, urlsplit
from xml.etree import ElementTree as ET
import re


class Info(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.title, self.description, self.in_title = '', '', False
        self.feed(path.read_text(encoding='utf-8').split('</head>', 1)[0])
        self.close()

    def handle_starttag(self, name, attrs):
        if name == 'title':
            self.in_title = True
        if name == 'meta' and dict(attrs).get('name') == 'description':
            self.description = dict(attrs).get('content', '')

    def handle_endtag(self, name):
        if name == 'title':
            self.in_title = False

    def handle_data(self, data):
        if self.in_title:
            self.title += data


def file_name(url):
    route = unquote(urlsplit(url).path).lstrip('/')
    return route + ('index.html' if not route or route.endswith('/') else '')


def publish_transcript(out):
    """El texto de lectura y los subtítulos proceden de la misma pista."""
    page = out / 'gaia/Gaiaa.html'
    html = page.read_text(encoding='utf-8')
    vtt = (out / 'gaia/historia.es.vtt').read_text(encoding='utf-8')
    pattern = re.compile(r'(<section><button type="button" data-start="([\d.]+)">.*?</button>).*?(</section>)', re.S)
    chapters = [float(match[2]) for match in pattern.finditer(html)]
    if not chapters or chapters[0] != 0 or chapters != sorted(set(chapters)):
        raise ValueError('El orden de capítulos de GAIA no es válido')
    paragraphs = {t: [] for t in chapters}
    for cue in re.split(r'\n\s*\n', vtt.strip()):
        stamp, _, speech = cue.partition('\n')
        if '-->' not in stamp:
            continue
        hh, mm, ss = map(float, stamp.split()[0].split(':'))
        start = hh * 3600 + mm * 60 + ss
        group = paragraphs[max(t for t in chapters if t <= start)]
        if not group or (len(group[-1]) > 240 and group[-1].endswith(('.', '?', '!', '…'))):
            group.append('')
        group[-1] = ' '.join((group[-1] + ' ' + speech).split())

    def section(match):
        text = paragraphs[float(match[2])]
        if not text:
            raise ValueError('Capítulo de GAIA sin texto')
        body = ''.join('\n                    <p>' + escape(p) + '</p>' for p in text)
        return match[1] + body + '\n                ' + match[3]

    updated = pattern.sub(section, html)
    if updated != html:
        page.write_text(updated, encoding='utf-8', newline='\n')


def publish_directory(out, groups):
    """Las páginas privadas, noindex y los alias quedan fuera de ambos directorios."""
    routes = {file_name(n.text): n.text for n in ET.parse(out / 'sitemap.xml').findall('.//{*}loc')}
    info = {name: Info(out / name) for name in routes}
    index = out / 'index.html'
    html = index.read_text(encoding='utf-8')
    categories = re.findall(r'data-category="([^"]+)"', html)
    public = []
    for category in categories:
        for name in groups.get(category, []):
            route = name if category == 'Extras' else category + '/' + name
            if route in routes:
                label = info[route].title.split(' | Ed Studios')[0]
                public.append(f'<a class="project-btn" href="{quote(route)}">{escape(label)}</a>')
    if not public:
        raise ValueError('El catálogo necesita proyectos públicos')
    start, end = '<!-- enlaces del catálogo -->', '<!-- fin del catálogo -->'
    if html.count(start) != 1 or html.count(end) != 1:
        raise ValueError('Faltan los límites de la navegación del Index')
    prefix, suffix = html.split(start)[0], html.split(end)[1]
    links = '\n'.join('                    ' + item for item in public)
    result = f'{prefix}{start}\n{links}\n                    {end}{suffix}'
    if result != html:
        index.write_text(result, encoding='utf-8', newline='\n')

    # Índice Markdown opcional. No impone permisos de rastreo ni de entrenamiento.
    sections = {
        'Estudio y contacto': ['index.html', 'estudio/index.html'],
        'Plugins y pruebas de mezcla': ['black-pearl/index.html', 'tools/IX-Trezzor.html'],
        'Video, animación y sesiones en vivo': ['Motion Graphics/en construccion.html', 'tools/PerlaNegra.html'],
        'Música y narrativa': ['My Music/IxAdvenom.html', 'gaia/Gaiaa.html'],
        'Herramientas y guías': [],
    }
    for route in routes:
        if any(route in section for section in sections.values()):
            continue
        if route.startswith(('Music Videos/', 'IA/')):
            key = 'Video, animación y sesiones en vivo'
        elif route.startswith('guias/compresion-'):
            key = 'Plugins y pruebas de mezcla'
        else:
            key = 'Herramientas y guías'
        sections[key].append(route)
    md = ['# Ed Studios', '', '> ' + info['index.html'].description]
    for title, names in sections.items():
        if any(name in routes for name in names):
            md.extend(['', '## ' + title, ''])
        for name in names:
            if name not in routes:
                continue
            item = info[name]
            if not item.title or not item.description:
                raise ValueError(f'Falta la descripción pública de {name}')
            md.append(f'- [{item.title}]({routes[name]}) — {item.description}')
    (out / 'llms.txt').write_text('\n'.join(md) + '\n', encoding='utf-8', newline='\n')
