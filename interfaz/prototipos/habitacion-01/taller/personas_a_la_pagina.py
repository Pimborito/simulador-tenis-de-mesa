"""Pasa al juego lo que sacó `personas.py`: python3 personas_a_la_pagina.py <carpeta interfaz/prototipos> cuarto|oficina

Deja las partes en comun/persona/sentado/<lugar>-<vista>/ y, en la carpeta de la pantalla, `personas.js`: el borde del celular y las zonas del jugador y del celular a cada edad.
"""
import json, shutil, sys
from pathlib import Path
import numpy as np
from PIL import Image
from contorno import contorno_de, zona_del_celular
from sombra import sombra_del_pelo

R, LUGAR = Path(sys.argv[1]), sys.argv[2]; PANTALLA = R / dict(cuarto='habitacion-01', oficina='oficina-01')[LUGAR]; CUERPOS = ('delgado', 'normal', 'atletico', 'robusto'); SAL = {}
COSTADO = dict(cuarto=21, oficina=13)[LUGAR]   # cuánto se ensancha la zona del celular a cada lado: en la oficina la laptop y la tablilla quedan cerca


def recorte(i): x, y, a, b = i.getchannel('A').point(lambda q: 255 if q > 3 else 0).getbbox(); return x & ~1, y & ~1, min(i.width, a + 1 & ~1), min(i.height, b + 1 & ~1)


def pasar(vista):
    D = Path('personas') / f'{LUGAR}-{vista}'; S = R / 'comun/persona/sentado' / f'{LUGAR}-{vista}'; shutil.rmtree(S, ignore_errors=True); (S / 'piezas').mkdir(parents=True); L = json.loads((D / 'lugares.json').read_text()); W, H = L['foto']; med = dict(foto=[W, H], cabeza=L['cabeza'], piezas={}, sombras={}); abrir = lambda n: Image.open(D / f'{n}.png').convert('RGBA')
    for r in sorted(D.glob('*.png')):
        n = r.stem; que = n.split('-')[0]
        if n.endswith('-clases') or que in ('celular', 'sombra'): continue
        i = abrir(n); c = recorte(i); med['piezas'][n] = [c[0], c[1], c[2] - c[0], c[3] - c[1]]; donde = S / 'piezas' / f'{n}.webp'
        if que == 'adelante': blanco = Image.new('RGBA', i.size, 'white'); blanco.putalpha(i.getchannel('A')); blanco.crop(c).save(donde, quality=60, alpha_quality=80, method=6); continue
        i.crop(c).save(donde, quality=88, alpha_quality=92, method=6)
        if que != 'anteojos': abrir(f'{n}-clases').convert('RGB').crop(c).save(S / 'piezas' / f'{n}-clases.webp', quality=82, method=6)
    for r in sorted(D.glob('sombra-*.png')):
        n = r.stem
        if '-sin' in n: continue
        parte = n.split('-')[1]; cuerpo = n.split('-')[3] if n.count('-') == 3 else 'normal'; s = sombra_del_pelo(*(np.asarray(abrir(q)).astype(np.float32) / 255 for q in (n, 'sombra-cabeza-sin' if parte == 'cabeza' else f'sombra-cuerpo-sin-{cuerpo}'))); b = np.argwhere(s < .985)
        if len(b) < 40: continue
        (y, x), (y2, x2) = b.min(0), b.max(0) + 1; k = W / s.shape[1]; med['sombras'][n[7:]] = [round(q * k) for q in (x, y, x2 - x, y2 - y)]; Image.fromarray((s * 255).astype(np.uint8)).crop((x, y, x2, y2)).convert('RGB').save(S / 'piezas' / f'{n}.webp', quality=80, method=6)
    (S / 'medidas.json').write_text(json.dumps(med, separators=(',', ':'))); print(LUGAR, vista, len(med['piezas']), 'piezas')
    # el borde del celular y lo que se toca
    u = {'pc': 1920 / 1366, 'celular': 1290 / 393}[vista]; en = lambda q: [round(float(v) / t, 4) for v, t in zip(q, (W, H, W, H))]; SAL[vista] = {}
    for e in sorted({n.split('-')[1] for n in med['piezas'] if n.startswith('cuerpo-')}):
        con = {c: contorno_de(np.asarray(abrir(f'celular-{e}-{c}'))[..., 3], u) for c in CUERPOS}; suyas = [q for n, q in med['piezas'].items() if n == f'cuerpo-{e}-normal' or n.startswith(f'cabeza-{e}-')]; x, y = (min(q[k] for q in suyas) for k in (0, 1))
        SAL[vista][e] = dict(celular=con, zonas=dict(jugador=en([x, y, max(q[0] + q[2] for q in suyas) - x, max(q[1] + q[3] for q in suyas) - y]), celular=en(zona_del_celular(con['normal'], u, COSTADO))))


for v in ('celular', 'pc'): pasar(v)
(PANTALLA / 'personas.js').write_text('// La gente sentada a cada edad: el borde de su celular con cada cuerpo y dónde se la toca. Lo escribe taller/personas_a_la_pagina.py.\nexport const PERSONAS = ' + json.dumps(SAL, separators=(',', ':')) + ';\n')
