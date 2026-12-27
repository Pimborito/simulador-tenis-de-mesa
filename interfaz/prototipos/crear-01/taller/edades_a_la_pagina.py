"""Deja lo de edades.py listo para la página en ../../comun/persona/edades: cada pieza recortada a lo que ocupa, y las formas de los pelos largos.
Uso: python3 edades_a_la_pagina.py <carpeta de edades.py>"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image
from sombra import sombra_del_pelo

desde, hasta = Path(sys.argv[1]), Path(__file__).parent / '../../comun/persona/edades'; (hasta / 'piezas').mkdir(parents=True, exist_ok=True); medidas = dict(cabeza=json.loads((desde / 'lugares.json').read_text()), piezas={}, sombras={})


def recorte(i): x, y, a, b = i.getchannel('A').point(lambda v: 255 if v > 3 else 0).getbbox(); return x & ~1, y & ~1, min(i.width, a + 1 & ~1), min(i.height, b + 1 & ~1)


for r in sorted(desde.glob('*.png')):
    n = r.stem
    if n.endswith('-clases') or n == 'sombra-entrenador-sin': continue
    if n.startswith('sombra-'):
        q = sombra_del_pelo(*(np.asarray(Image.open(desde / f'{k}.png').convert('RGBA')).astype(np.float32) / 255 for k in (n, 'sombra-entrenador-sin'))); b = np.argwhere(q < .985); (y, x), (y2, x2) = b.min(0), b.max(0) + 1; medidas['sombras'][n[7:]] = [int(v) * 2 for v in (x, y, x2 - x, y2 - y)]; Image.fromarray((q * 255).astype(np.uint8)).crop((x, y, x2, y2)).convert('RGB').save(hasta / 'piezas' / f'{n}.webp', quality=78, method=6); continue
    i = Image.open(r).convert('RGBA'); caja = recorte(i); medidas['piezas'][n] = [caja[0], caja[1], caja[2] - caja[0], caja[3] - caja[1]]; destino = hasta / 'piezas' / f'{n}.webp'
    if n.startswith('adelante-'): blanco = Image.new('RGBA', i.size, 'white'); blanco.putalpha(i.getchannel('A')); blanco.crop(caja).save(destino, quality=60, alpha_quality=80, method=6); continue
    i.crop(caja).save(destino, quality=86, alpha_quality=92, method=6); Image.open(desde / f'{n}-clases.png').convert('RGB').crop(caja).save(hasta / 'piezas' / f'{n}-clases.webp', quality=80, method=6)
(hasta / 'medidas.json').write_text(json.dumps(medidas, separators=(',', ':'))); print(len(medidas['piezas']), 'piezas')
