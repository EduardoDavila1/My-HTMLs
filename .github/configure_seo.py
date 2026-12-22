"""Configura solo valores públicos. No inicia sesión, no publica ni envía datos."""
import argparse
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GA_ID = r"G-[A-Z0-9]{6,16}"
SCRIPT = r"(?m)^    const measurementId = '([^']*)';$"
META = {
    'google': ('google-site-verification', r'[A-Za-z0-9_-]{12,128}'),
    'bing': ('msvalidate.01', r'[A-Fa-f0-9]{32}'),
}


def settings(root, ga4=None, google=None, bing=None):
    tracking = root / 'site/medicion.js'
    index = root / 'index.html'
    code = tracking.read_text(encoding='utf-8')
    page = index.read_text(encoding='utf-8')
    if len(re.findall(SCRIPT, code)) != 1 or page.count('</head>') != 1:
        raise ValueError('Falta la línea de configuración o la cabecera de inicio.')
    if ga4 is not None:
        ga4 = ga4.strip().upper()
        if ga4 and (not re.fullmatch(GA_ID, ga4) or len(set(ga4[2:])) == 1):
            raise ValueError('Usa el ID público de medición que empieza por G-. No uses un número de propiedad.')
        code = re.sub(SCRIPT, f"    const measurementId = '{ga4}';", code)
    status = {'GA4': 'preparado con ID' if re.search(SCRIPT, code)[1] else 'desactivado'}
    for field, value in [('google', google), ('bing', bing)]:
        name, pattern = META[field]
        tag = rf'(?m)^ *<meta name="{re.escape(name)}" content="[^"]*">\n'
        if value is not None:
            value = value.strip()
            if not re.fullmatch(pattern, value):
                raise ValueError(f'Para {field} pega solo el valor público de content de la etiqueta HTML.')
            page = re.sub(tag, '', page)
            page = page.replace('</head>', f'    <meta name="{name}" content="{value}">\n</head>')
        status[field] = 'etiqueta presente' if re.search(tag, page) else 'sin etiqueta HTML'
    # Se valida todo antes de escribir. Una consulta de estado no modifica los archivos.
    for dest, text in ((tracking, code), (index, page)):
        if text != dest.read_text(encoding='utf-8'):
            dest.write_text(text, encoding='utf-8', newline='\n')
    return status


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    ga = parser.add_mutually_exclusive_group()
    ga.add_argument('--ga4', help='ID de medición G-… del flujo web de Google Analytics')
    ga.add_argument('--off', action='store_true', help='Dejar de cargar Analytics después de publicar esta versión')
    parser.add_argument('--google', help='Valor content de google-site-verification para la propiedad con prefijo de URL')
    parser.add_argument('--bing', help='Valor content de msvalidate.01')
    args = parser.parse_args()
    try:
        data = settings(ROOT, '' if args.off else args.ga4, args.google, args.bing)
    except ValueError as exc:
        parser.error(str(exc))
    for key, value in data.items():
        print(f'{key} · {value}')
    print('Solo se comprueba la configuración local. Las propiedades se verifican después de publicar.')


if __name__ == '__main__':
    main()
