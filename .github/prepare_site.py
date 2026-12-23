"""Prepara GitHub Pages y actualiza los enlaces del catálogo y la transcripción."""
import argparse
import base64
import json
import re
import shutil
import subprocess
from pathlib import Path
from urllib.parse import quote
from xml.etree import ElementTree as ET
from discovery import file_name, publish_directory, publish_transcript

ROOT = Path(__file__).resolve().parents[1]
DOMAIN = 'https://' + (ROOT / 'CNAME').read_text().strip()
TYPES = set('.html .css .js .mjs .svg .jpg .jpeg .png .gif .ico .webp .avif .woff .woff2 .ttf .otf .mp3 .mp4 .webm .ogg .wav .flac .vtt .srt .webmanifest'.split())
SKIP = {'gaia/__manus__', 'gaia/assets', 'Games', 'Agentic IA'}
LOCAL_ONLY = {'en construccion.html', 'gaia/INTEGRACION.html', 'tools/WM.html', 'tools/Ed.HTML'}


def web_files():
    # Git conserva el uso exacto de mayúsculas aunque el disco de Windows no lo haga.
    names = subprocess.check_output(
        ['git', 'ls-files', '-z', '--cached', '--others', '--exclude-standard'], cwd=ROOT
    ).decode().strip('\0').split('\0')
    files = []
    for name in sorted(set(names)):
        path = Path(name)
        if name in LOCAL_ONLY or (path.parts[0] == 'Web' and name != 'Web/Insta.html'):
            continue
        if name == 'gaia/historia.local.js' or any(part.startswith('.') for part in path.parts):
            continue
        if any(folder.as_posix() in SKIP for folder in path.parents):
            continue
        license_file = path.parent.as_posix() == 'site/licenses' and path.suffix == '.txt'
        if not license_file and path.suffix.lower() not in TYPES and name not in {'CNAME', 'robots.txt'}:
            continue
        source = ROOT / path
        if source.is_file() and not source.is_symlink() and source.resolve().is_relative_to(ROOT):
            files.append(path)
    return files


def projects(pages):
    result = {}
    for source in ('index.html', 'tools/WM.html'):
        for category in re.findall(r'data-category="([^"]+)"', (ROOT / source).read_text(encoding='utf-8')):
            if category == 'Contact':
                continue
            folder = Path('.') if category == 'Extras' else Path(category)
            names = [p.name for p in pages if p.parent == folder and p.name.lower() not in ('index.html', '404.html')]
            if category == 'tools' and 'IX-Trezzor.html' in names:
                names.remove('IX-Trezzor.html')
                names.insert(0, 'IX-Trezzor.html')
            result[category] = names
    return result


def catalog_text(groups):
    return ('// Generado por .github/prepare_site.py a partir de las carpetas del hub.\n'
            'window.edProjects = ' + json.dumps(groups, ensure_ascii=False, indent=4) + ';\n')


def audio_tracks(out):
    """Extrae las pistas originales sin transcodificarlas ni cambiar su ganancia."""
    folder = out / 'tools/ix-trezzor'
    js = (folder / 'demo-audio.js').read_text(encoding='utf-8')
    tracks = re.findall(r'^\s*"([A-Za-z0-9+/=]+)",?\s*$', js, re.MULTILINE)
    names = ['original.flac', 'procesado.flac']
    if len(tracks) != 2:
        raise ValueError('Se necesitan dos pistas de IX-Trezzor')
    for track, name in zip(tracks, names):
        data = base64.b64decode(track, validate=True)
        if not data.startswith(b'fLaC'):
            raise ValueError(f'Formato inesperado en {name}')
        (folder / name).write_bytes(data)
    page = out / 'tools/IX-Trezzor.html'
    html = page.read_text(encoding='utf-8')
    tag = 'src="ix-trezzor/demo.js"'
    if html.count(tag) != 1:
        raise ValueError('Falta el reproductor de IX-Trezzor')
    page.write_text(html.replace(tag, f'{tag} data-tracks="{" ".join(names)}"'), encoding='utf-8')


def sitemap(pages):
    tree = ET.Element('urlset', xmlns='http://www.sitemaps.org/schemas/sitemap/0.9')
    for page in pages:
        html = (ROOT / page).read_text(encoding='utf-8').split('</head>', 1)[0]
        if 'noindex' in html.lower() or 'http-equiv="refresh"' in html.lower():
            continue
        route = page.as_posix()
        if page.name == 'index.html':
            route = route.removesuffix('index.html')
        address = DOMAIN + '/' + quote(route)
        # La inclusión en el mapa es explícita para no indexar invitaciones nuevas.
        if f'rel="canonical" href="{address}"' in html:
            ET.SubElement(ET.SubElement(tree, 'url'), 'loc').text = address
    ET.indent(tree)
    return ET.tostring(tree, encoding='unicode', xml_declaration=True) + '\n'


def main():
    parser = argparse.ArgumentParser()
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--output', type=Path, help='Carpeta nueva para el paquete de publicación')
    mode.add_argument('--refresh', action='store_true', help='Actualizar el catálogo local y el mapa')
    args = parser.parse_args()
    files = web_files()
    pages = [p for p in files if p.suffix.lower() == '.html']
    xml = sitemap(pages)
    groups = projects([Path(file_name(loc.text)) for loc in ET.fromstring(xml).findall('.//{*}loc')])
    out = ROOT
    if args.output:
        out = args.output.resolve()
        out.mkdir(parents=True, exist_ok=False)
        for relative in files:
            target = out / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(ROOT / relative, target)
        audio_tracks(out)
    else:
        # Los navegadores restringen el uso de archivos VTT al abrir HTML desde disco.
        text = (out / 'gaia/historia.es.vtt').read_text(encoding='utf-8')
        fallback = (
            '// Generado con prepare_site.py --refresh. Edita historia.es.vtt.\n'
            'document.getElementById("storyCaptions").src = URL.createObjectURL(\n'
            f'    new Blob([{json.dumps(text, ensure_ascii=False)}], {{type: "text/vtt"}})\n'
            ');\n'
        )
        (out / 'gaia/historia.local.js').write_text(fallback, encoding='utf-8', newline='\n')
    (out / 'site/catalog.js').write_text(catalog_text(groups), encoding='utf-8', newline='\n')
    (out / 'sitemap.xml').write_text(xml, encoding='utf-8', newline='\n')
    publish_directory(out, groups)
    publish_transcript(out)
    print(f'{len(pages)} páginas en {out}')


if __name__ == '__main__':
    main()
