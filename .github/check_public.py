"""Lectura manual de la versión pública. No envía datos a Analytics ni solicita la indexación."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import build_opener, HTTPRedirectHandler, Request
from xml.etree import ElementTree as ET
import json
import re

from configure_seo import SCRIPT
from discovery import file_name
from verify_site import Page

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://edstudiosanimation.com/'
MAX_BYTES = 2 * 1024 * 1024
ASSETS = ('robots.txt', 'sitemap.xml', 'llms.txt', 'site/medicion.js', 'site/hub.js')
AUDIO = ('ix-trezzor/original.flac', 'ix-trezzor/procesado.flac')


class DirectOnly(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None  # Una redirección en una dirección canónica requiere revisión.


def read_public(url):
    request = Request(url, headers={'User-Agent': 'EdStudios-Revision/1.0', 'Accept-Encoding': 'identity'})
    with build_opener(DirectOnly).open(request, timeout=12) as response:
        if response.status != 200:
            raise ValueError('HTTP ' + str(response.status))
        raw = response.read(MAX_BYTES + 1)
        if len(raw) > MAX_BYTES:
            raise ValueError('supera el límite de lectura')
        return raw.decode('utf-8-sig').replace('\r\n', '\n'), response.headers


def records(html):
    return [json.loads(s) for s in re.findall(r'<script type="application/ld\+json">(.*?)</script>', html, re.S)]


def compare_page(url, expected, live, headers):
    local, remote = Page(expected), Page(live)
    diff = []
    if 'html' not in headers.get('Content-Type', '').lower():
        diff.append('tipo de documento')
    rules = remote.meta.get('robots', '') + ' ' + headers.get('X-Robots-Tag', '')
    if re.search(r'\b(noindex|nofollow|none)\b', rules, re.I):
        diff.append('restricción de rastreo')
    if remote.canonical != url:
        diff.append('URL canónica')
    if remote.title != local.title or any(
            remote.meta.get(key) != local.meta.get(key) for key in
            ('description', 'og:image', 'og:url', 'google-site-verification', 'msvalidate.01')):
        diff.append('cabecera')
    if not records(live) or records(live) != records(expected):
        diff.append('JSON-LD')
    if set(local.anchors) - set(remote.anchors):
        diff.append('enlaces del HTML')
    if local.metrics != remote.metrics:
        diff.append('medición')
    if url == BASE + 'tools/IX-Trezzor.html' and not set(AUDIO) <= set(remote.links):
        diff.append('faltan las pistas generadas por GitHub Actions')
    return ', '.join(diff)


def check(url, reader=read_public):
    try:
        parsed = urlsplit(url)
        name = file_name(url)
        path = (ROOT / name).resolve()
        if (not url.startswith(BASE) or parsed.query or parsed.fragment or not path.is_relative_to(ROOT)
                or (name not in ASSETS and not name.endswith('.html'))):
            raise ValueError('dirección fuera del sitio público')
        source = path.read_text(encoding='utf-8')
        live, headers = reader(url)
        if name in ASSETS:
            if name == 'sitemap.xml':
                def links(xml):
                    return sorted(n.text for n in ET.fromstring(xml).findall('.//{*}loc'))
                return '' if links(source) == links(live) else 'direcciones del mapa diferentes'
            if name == 'site/medicion.js' and re.findall(SCRIPT, live) != re.findall(SCRIPT, source):
                return 'configuración de Analytics diferente'
            return '' if source.strip() == live.strip() else 'archivo diferente'
        return compare_page(url, source, live, headers)
    except HTTPError as exc:
        return f'HTTP {exc.code}'
    except (OSError, URLError, ValueError, ET.ParseError) as exc:
        return str(exc)[:90]


def targets():
    pages = [n.text for n in ET.parse(ROOT / 'sitemap.xml').findall('.//{*}loc')]
    return [BASE + name for name in ASSETS] + pages


def deployment_checks():
    """Distingue el paquete verificado del repositorio servido directamente por Pages."""
    yield BASE.replace('https:', 'http:', 1), 'https'
    yield BASE + 'tools/WM.html', 'local'
    for track in AUDIO:
        yield BASE + 'tools/' + track, 'flac'


def check_delivery(target, opener=None):
    url, kind = target
    if target not in set(deployment_checks()):
        return 'comprobación fuera del sitio'
    headers = {'User-Agent': 'EdStudios-Revision/1.0', 'Accept-Encoding': 'identity'}
    if kind == 'flac':
        headers['Range'] = 'bytes=0-3'
    request = Request(url, method='GET' if kind == 'flac' else 'HEAD', headers=headers)
    try:
        with (opener or build_opener(DirectOnly)).open(request, timeout=12) as response:
            if kind == 'flac':
                if response.status in (200, 206) and response.read(4) == b'fLaC':
                    return ''
                return 'la pista no es un archivo FLAC'
            return 'debe redirigir a HTTPS' if kind == 'https' else 'archivo local expuesto'
    except HTTPError as exc:
        with exc:
            if kind == 'https' and exc.code in (301, 308) and exc.headers.get('Location') == BASE:
                return ''
            if kind == 'local' and exc.code == 404:
                return ''
            return f'HTTP {exc.code} inesperado'
    except (OSError, URLError, ValueError) as exc:
        return str(exc)[:90]


def main():
    urls = targets()
    delivery = list(deployment_checks())
    with ThreadPoolExecutor(max_workers=3) as pool:
        results = list(pool.map(check, urls))
        published = list(pool.map(check_delivery, delivery))
    for url, result in zip(urls, results):
        print(('REVISAR' if result else 'OK'), url, result, sep='  ')
    pending = sum(bool(result) for result in results)
    print(f'{len(urls) - pending}/{len(urls)} comprobaciones coinciden con la copia local.')
    for (url, kind), result in zip(delivery, published):
        print(('REVISAR' if result else 'OK'), kind, url, result, sep='  ')
    errors = sum(bool(result) for result in published)
    print(f'{len(delivery) - errors}/{len(delivery)} comprobaciones de publicación correctas.')
    print('Solo se comprueban archivos, enlaces y etiquetas. La indexación y la recepción de eventos se revisan en los paneles.')
    return int(bool(pending or errors))


if __name__ == '__main__':
    raise SystemExit(main())
