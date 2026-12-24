"""Deja las piezas listas para la página en ../../comun/persona: cada una recortada a lo que ocupa, y todas en chico en una sola lámina, para las fotos de elegir.
Uso: python3 a_la_pagina.py <carpeta de piezas.py> <curvas.json>"""
import json, shutil, sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image

ANCHO, ALTO, CHICO = 1000, 1500, .25
desde, curvas = Path(sys.argv[1]), Path(sys.argv[2]); hasta = Path(__file__).parent / '../../comun/persona'; (hasta / 'piezas').mkdir(parents=True, exist_ok=True); medidas = dict(foto=[ANCHO, ALTO], piezas={}, sombras={}, chicas={})
abrir = lambda n: Image.open(desde / f'{n}.png').convert('RGBA'); luz = lambda x: x[..., 0] * .3 + x[..., 1] * .59 + x[..., 2] * .11; chicas = []


def recorte(i): x, y, a, b = i.getchannel('A').point(lambda v: 255 if v > 3 else 0).getbbox(); return x & ~1, y & ~1, min(ANCHO, a + 1 & ~1), min(ALTO, b + 1 & ~1)
def guardar(i, nombre, **k): i.save(hasta / 'piezas' / f'{nombre}.webp', method=6, **k)
def chica(nombre, *imagenes): chicas.append((nombre, [i.resize((round(ANCHO * CHICO), round(ALTO * CHICO)), Image.LANCZOS) for i in imagenes]))


for r in sorted(desde.glob('*.png')):
    n = r.stem
    if n.endswith('-clases') or n.startswith('sombra-'): continue
    i = abrir(n); caja = recorte(i); medidas['piezas'][n] = [caja[0], caja[1], caja[2] - caja[0], caja[3] - caja[1]]; guardar(i.crop(caja), n, quality=86, alpha_quality=92); clases = None
    if (desde / f'{n}-clases.png').exists(): clases = abrir(f'{n}-clases').convert('RGB'); guardar(clases.crop(caja), f'{n}-clases', quality=80)
    if '-adelante' not in n or not any(n.endswith(f'-{c}') for c in ('delgado', 'atletico', 'robusto')): chica(n, i, clases or Image.new('RGB', i.size))
for r in sorted(desde.glob('sombra-*.png')):
    n = r.stem
    if '-sin' in n: continue
    parte = n.split('-')[1]; cuerpo = n.split('-')[3] if n.count('-') == 3 else 'normal'; con, sin = (np.asarray(abrir(q)).astype(np.float32) / 255 for q in (n, 'sombra-cabeza-sin' if parte == 'cabeza' else f'sombra-cuerpo-sin-{cuerpo}'))
    vale = ((con[..., 3] > .9) & (sin[..., 3] > .9)).astype(np.float32); s = np.clip(luz(con) / np.maximum(luz(sin), .02), 0, 1)
    # afuera de la silueta sigue la sombra más cercana: así sirve también para las otras caras
    for radio in (2, 4, 8, 16, 32):
        borroso = lambda a: cv2.blur(a.astype(np.float32), (radio * 2 + 1,) * 2); p = borroso(vale); s = np.where(vale > 0, s, np.where(p > .02, borroso(s * vale) / np.maximum(p, 1e-4), 1)); vale = np.maximum(vale, (p > .02).astype(np.float32))
    i = Image.fromarray((s * 255).astype(np.uint8)); b = np.argwhere(s < .985)
    if len(b) < 50: continue
    (y, x), (y2, x2) = b.min(0), b.max(0) + 1; medidas['sombras'][n[7:]] = [int(v) * 2 for v in (x, y, x2 - x, y2 - y)]; guardar(i.crop((x, y, x2, y2)).convert('RGB'), n, quality=78)
    if cuerpo == 'normal': chica(n, i.convert('RGBA'), Image.new('RGB', i.size))

# la lámina de las chicas: una al lado de la otra, por filas
x = y = alto = 0; LADO = 2048; lugares = []
for n, (color, clases) in sorted(chicas, key=lambda c: -(c[1][0].getbbox()[3] - c[1][0].getbbox()[1])):
    caja = medidas['sombras'].get(n[7:]) if n.startswith('sombra-') else medidas['piezas'][n]; a, b = int(caja[0] * CHICO), int(caja[1] * CHICO); w, h = int(np.ceil((caja[0] + caja[2]) * CHICO)) - a, int(np.ceil((caja[1] + caja[3]) * CHICO)) - b
    if x + w > LADO: x, y, alto = 0, y + alto + 2, 0
    medidas['chicas'][n] = [x, y, w, h, a, b]; lugares.append((color.crop((a, b, a + w, b + h)), clases.crop((a, b, a + w, b + h)), x, y)); x += w + 2; alto = max(alto, h)
laminas = Image.new('RGBA', (LADO, y + alto)), Image.new('RGB', (LADO, y + alto))
for color, clases, a, b in lugares: laminas[0].paste(color, (a, b)); laminas[1].paste(clases, (a, b))
laminas[0].save(hasta / 'chicas.webp', quality=88, method=6); laminas[1].save(hasta / 'chicas-clases.webp', quality=85, method=6)
(hasta / 'medidas.json').write_text(json.dumps(medidas, separators=(',', ':'))); shutil.copy(curvas, hasta / 'curvas.json')
