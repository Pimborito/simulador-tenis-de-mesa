"""Baja las grabaciones de fuentes.py, corta los pedazos y deja un archivo por opción en sonidos/, con js/indice.js (dónde empieza cada pedazo) y CREDITOS.md.
Uso: python3 preparar/preparar.py <carpeta para las grabaciones enteras>. Necesita numpy, scipy y ffmpeg."""
import json, os, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfiltfilt
from fuentes import GRUPOS

CRUDO = sys.argv[1]
AQUI = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 44100
SILENCIO = 0.06  # entre pedazo y pedazo
VOLUMEN = {'lapiz': -25, 'fondo': -27, 'gano': -20, 'pierdo': -21, 'hoja': -24, 'papel': -26}  # el promedio de cada grupo; la pelota y el corazón van por el pico
PICO = {'pelota': 0.7, 'corazon': 0.8}
GRAVES = {'pelota': 140, 'lapiz': 250, 'fondo': 90, 'gano': 120, 'pierdo': 100, 'hoja': 120, 'papel': 150, 'corazon': 25}  # se saca lo que está por debajo: zumbidos y golpes del micrófono


def bajar(numero, usuario):
    destino = os.path.join(CRUDO, f'{numero}.mp3')
    if not os.path.exists(destino):
        subprocess.run(['curl', '-sfL', '-o', destino, f'https://cdn.freesound.org/previews/{numero // 1000}/{numero}_{usuario}-hq.mp3'], check=True)
    crudo = subprocess.run(['ffmpeg', '-v', 'error', '-i', destino, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(crudo, np.float32).astype(np.float64)


def cortar(x, desde, dura, entra, sale):
    a = max(0, int(desde * SR))
    s = x[a:a + int(dura * SR)].copy()
    n, m = max(1, int(entra * SR)), max(1, int(sale * SR))
    s[:n] *= np.linspace(0, 1, n)
    s[-m:] *= np.cos(np.linspace(0, np.pi / 2, m)) ** 2
    return s


def dar_vuelta(x, desde, dura, cruce=1.5):
    """Un pedazo que se repite sin que se note dónde: el final se funde con el principio."""
    a, n, c = int(desde * SR), int(dura * SR), int(cruce * SR)
    s, t = x[a:a + n].copy(), np.linspace(0, np.pi / 2, c)
    s[:c] = s[:c] * np.sin(t) + x[a + n:a + n + c] * np.cos(t)
    return s


def al_volumen(s, grupo):
    if grupo in PICO:
        return s * PICO[grupo] / np.abs(s).max()
    s = s * 10 ** (VOLUMEN[grupo] / 20) / np.sqrt((s ** 2).mean())
    return np.tanh(s * 1.1) / 1.1  # un aplauso suelto no satura


def pedazos_de(grupo, op):
    """Los pedazos de una opción, por tipo: la pelota tiene dos (mesa y paleta) y el resto, uno."""
    limpia = lambda de: sosfiltfilt(butter(3, GRAVES[grupo], 'highpass', fs=SR, output='sos'), bajar(*de[:2]))
    if grupo == 'pelota':
        golpe = lambda tipo: [al_volumen(cortar(x, t - 0.006, 0.15, 0.002, 0.09), grupo) * op.get('fuerza', {}).get(tipo, 1) for x in [limpia(op[tipo][0])] for t in op[tipo][1]]
        return {tipo: golpe(tipo) for tipo in ('mesa', 'paleta')}
    x = limpia(op['de'])
    if 'vuelta' in op:
        return {'todo': [al_volumen(dar_vuelta(x, *op['vuelta']), grupo)]}
    entra, sale = {'lapiz': (0.015, 0.05), 'corazon': (0.004, 0.12)}.get(grupo, (0.02, 0.4 if grupo != 'gano' else 1.4))
    return {'todo': [al_volumen(cortar(x, a, d, entra, sale), grupo) for a, d in op['pedazos']]}


os.makedirs(os.path.join(AQUI, 'sonidos'), exist_ok=True)
for viejo in os.listdir(os.path.join(AQUI, 'sonidos')):
    os.remove(os.path.join(AQUI, 'sonidos', viejo))
indice, creditos = {}, []
for grupo, g in GRUPOS.items():
    opciones = []
    for op in g['opciones']:
        van, tira, lugares = SILENCIO, [np.zeros(int(SILENCIO * SR))], {}
        for tipo, lista in pedazos_de(grupo, op).items():
            for s in lista:
                lugares.setdefault(tipo, []).append([round(van, 4), round(len(s) / SR, 4)])
                tira += [s, np.zeros(int(SILENCIO * SR))]
                van += len(s) / SR + int(SILENCIO * SR) / SR
        archivo = f'{grupo}-{op["clave"]}.mp3'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '64k' if grupo == 'fondo' else '96k', os.path.join(AQUI, 'sonidos', archivo)],
                       input=np.concatenate(tira).astype(np.float32).tobytes(), check=True)
        opciones.append({'clave': op['clave'], 'nombre': op['nombre'], 'dice': op['dice'], 'archivo': archivo, 'pedazos': lugares})
        for numero, _, autor in dict.fromkeys([op['de']] if 'de' in op else [op['mesa'][0], op['paleta'][0]]):
            creditos.append(f'| {g["titulo"]}: {op["nombre"]} | [{numero}](https://freesound.org/s/{numero}/) | {autor} |')
    indice[grupo] = {'titulo': g['titulo'], 'opciones': opciones}

with open(os.path.join(AQUI, 'js', 'indice.js'), 'w') as f:
    f.write('// Lo escribe preparar/preparar.py: cada opción, su archivo y dónde está cada pedazo adentro ([desde, dura], en segundos).\nexport const GRUPOS = ' + json.dumps(indice, ensure_ascii=False, indent=1) + ';\n')
with open(os.path.join(AQUI, 'CREDITOS.md'), 'w') as f:
    f.write('# De dónde salen los sonidos\n\nGrabaciones de freesound.org con licencia CC0: de uso libre, sin pedir permiso ni nombrar al autor. Se anotan igual. Lo escribe `preparar/preparar.py`.\n\n| Sonido | Grabación | De |\n| --- | --- | --- |\n' + '\n'.join(creditos) + '\n')
