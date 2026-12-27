"""Baja las grabaciones, corta los pedazos y deja un archivo por sonido en sonidos/, con js/grabaciones.js (dónde empieza cada pedazo) y sonidos/CREDITOS.md. Uso: python3 preparar/sonidos.py <carpeta para las grabaciones enteras> (desde esta carpeta). Necesita numpy, scipy y ffmpeg."""
import json, os, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfiltfilt

CRUDO = sys.argv[1]
SR = 44100
SILENCIO = 0.06  # entre pedazo y pedazo

# Todas son de freesound.org con licencia CC0 (de uso libre, sin condiciones). `de`: número de la grabación, número de usuario y autor; `pedazos`: [desde, dura] en segundos; `vuelta`: el pedazo que se repite;
# `volumen`: el promedio, en dB, o `pico`: lo más fuerte, de 0 a 1; `graves`: se saca lo que está por debajo, en Hz (zumbidos y golpes del micrófono); `bordes`: cuánto tarda en entrar y en irse.
SONIDOS = {
    'lapiz': {'que': 'El lápiz', 'de': (650994, 1920058, 'GeorgeHopkins'), 'pedazos': [[0.13, 1.35], [3.03, 1.22], [14.07, 1.56], [18.98, 1.7], [27.27, 1.25]], 'volumen': -25, 'graves': 250, 'bordes': (0.015, 0.05)},
    'fondo': {'que': 'La gente de fondo', 'de': (449054, 2061858, 'Garuda1982'), 'vuelta': [37, 14], 'volumen': -27, 'graves': 90},
    'corazon': {'que': 'El corazón', 'de': (332821, 5859881, 'loudernoises'), 'pedazos': [[0.0, 0.66]], 'pico': 0.8, 'graves': 25, 'bordes': (0.004, 0.12)},
    'hoja': {'que': 'Dar vuelta la hoja', 'de': (119127, 1990695, 'esperri'), 'pedazos': [[0.1, 0.85]], 'volumen': -24, 'graves': 120, 'bordes': (0.02, 0.4)},
    'papel': {'que': 'El papel del minuto', 'de': (711853, 365075, 'dalexgray'), 'pedazos': [[0.25, 1.75]], 'volumen': -26, 'graves': 150, 'bordes': (0.02, 0.4)},
}


def bajar(numero, usuario):
    destino = os.path.join(CRUDO, f'{numero}.mp3')
    if not os.path.exists(destino):
        subprocess.run(['curl', '-sfL', '-o', destino, f'https://cdn.freesound.org/previews/{numero // 1000}/{numero}_{usuario}-hq.mp3'], check=True)
    crudo = subprocess.run(['ffmpeg', '-v', 'error', '-i', destino, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(crudo, np.float32).astype(np.float64)


def cortar(x, desde, dura, entra, sale):
    s = x[int(desde * SR):int(desde * SR) + int(dura * SR)].copy()
    n, m = int(entra * SR), int(sale * SR)
    s[:n] *= np.linspace(0, 1, n)
    s[-m:] *= np.cos(np.linspace(0, np.pi / 2, m)) ** 2
    return s


def dar_vuelta(x, desde, dura, cruce=1.5):
    """Un pedazo que se repite sin que se note dónde: el final se funde con el principio."""
    a, n, c = int(desde * SR), int(dura * SR), int(cruce * SR)
    s, t = x[a:a + n].copy(), np.linspace(0, np.pi / 2, c)
    s[:c] = s[:c] * np.sin(t) + x[a + n:a + n + c] * np.cos(t)
    return s


def al_volumen(s, como):
    if 'pico' in como:
        return s * como['pico'] / np.abs(s).max()
    s = s * 10 ** (como['volumen'] / 20) / np.sqrt((s ** 2).mean())
    return np.tanh(s * 1.1) / 1.1  # un golpe suelto no satura


os.makedirs('sonidos', exist_ok=True)
grabaciones, creditos = {}, []
for clave, como in SONIDOS.items():
    x = sosfiltfilt(butter(3, como['graves'], 'highpass', fs=SR, output='sos'), bajar(*como['de'][:2]))
    pedazos = [dar_vuelta(x, *como['vuelta'])] if 'vuelta' in como else [cortar(x, a, d, *como['bordes']) for a, d in como['pedazos']]
    silencio = np.zeros(int(SILENCIO * SR))
    van, tira, grabaciones[clave] = SILENCIO, [silencio], []
    for s in pedazos:
        grabaciones[clave].append([round(van, 4), round(len(s) / SR, 4)])
        tira += [al_volumen(s, como), silencio]
        van += (len(s) + len(silencio)) / SR
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '64k' if 'vuelta' in como else '96k', f'sonidos/{clave}.mp3'], input=np.concatenate(tira).astype(np.float32).tobytes(), check=True)
    numero, _, autor = como['de']
    creditos.append(f'| {como["que"]} | [{numero}](https://freesound.org/s/{numero}/) | {autor} |')

with open('js/grabaciones.js', 'w') as f:
    f.write('// Lo escribe preparar/sonidos.py: los pedazos que hay en cada archivo de sonidos/, [desde, dura] en segundos.\nexport const GRABACIONES = {\n' + ''.join(f'  {k}: {json.dumps(v)},\n' for k, v in grabaciones.items()) + '};\n')
with open('sonidos/CREDITOS.md', 'w') as f:
    f.write('# De dónde salen los sonidos\n\nGrabaciones de freesound.org con licencia CC0: de uso libre, también en un juego que se vende, sin pedir permiso ni nombrar al autor. Se anotan igual. Lo escribe `preparar/sonidos.py`.\n\n| Sonido | Grabación | De |\n| --- | --- | --- |\n' + '\n'.join(creditos) + '\n')
