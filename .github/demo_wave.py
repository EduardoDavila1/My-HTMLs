"""Regenera la envolvente de la demo de IX-Trezzor sin normalizar las pistas por separado."""
from math import log10
from pathlib import Path
import wave

ROOT = Path(__file__).resolve().parents[1]
WIDTH = 512


def envelope(file, color):
    with wave.open(str(file), 'rb') as wav:
        if (wav.getnchannels(), wav.getsampwidth(), wav.getframerate()) != (2, 3, 48000):
            raise ValueError(f'Se esperaba PCM estéreo de 24 bits a 48 kHz en {file.name}')
        count = wav.getnframes()
        peaks, energy = [], 0
        for i in range(WIDTH):
            data = wav.readframes((i + 1) * count // WIDTH - wav.tell())
            samples = [int.from_bytes(data[n:n + 3], 'little', signed=True) for n in range(0, len(data), 3)]
            energy += sum(s * s for s in samples)
            peaks.append(max(abs(min(samples)), max(samples)))
    crest = 20 * log10(max(peaks) / (2 ** 23))
    rms = 10 * log10(energy / (2 * count * 2 ** 46))
    print(f'{file.name} · {count / 48000:.6f} s · pico {crest:.4f} dBFS · RMS {rms:.4f} dBFS')
    # Una misma escala lineal para las dos señales, con el límite del dibujo en −10 dBFS.
    heights = [round(82 * peak / (2 ** 23 * 10 ** (-10/20)), 1) for peak in peaks]
    if max(heights) > 82:
        raise ValueError('Actualiza la escala del gráfico para no recortar los picos')
    bars = ' '.join(f'M{2*i+1},-{v}V{v}' for i, v in enumerate(heights))
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -84 1024 168">\n'
            '  <path stroke="#544043" d="M0 0H1024"/>\n'
            f'  <path stroke="{color}" stroke-width="1.55" d="{bars}"/>\n</svg>\n')


if __name__ == '__main__':
    for name, color in [('original', '#c6c3d4'), ('procesado', '#ffb27d')]:
        image = envelope(ROOT / f'tools/ix-trezzor/{name}.wav', color)
        dest = ROOT / 'guias/compresion-de-bateria'
        dest.mkdir(parents=True, exist_ok=True)
        (dest / f'{name}.svg').write_text(image, encoding='utf-8', newline='\n')
