"""Pasa a la pantalla lo dibujado del patio: cada pieza a webp, limpia y recortada, `medidas.js`, y las partes del entrenador a `comun/persona/sentado/patio-<vista>/`.

    python3 <esta carpeta>/al_juego.py <carpeta de trabajo>     (con piezas-<vista>.json, sus p-<vista>-*.png y entrenador-<vista>/; se corre desde el repo)
"""
import importlib.util, json, shutil, sys
from pathlib import Path
from PIL import Image

AQUI = Path(__file__).resolve().parent
PANTALLA = AQUI.parent
PERSONAS = PANTALLA.parent / 'comun/persona/sentado'
# las piezas se limpian igual que las del salón: su archivo se llama como este, así que se carga por su ruta
_ficha = importlib.util.spec_from_file_location('al_juego_del_salon', PANTALLA.parent / 'salon-01/taller/al_juego.py')
_salon = importlib.util.module_from_spec(_ficha); _ficha.loader.exec_module(_salon); limpia, CALIDAD = _salon.limpia, _salon.CALIDAD

AIRE = 6   # lo que queda de margen alrededor del patio


def recorte(i): x, y, a, b = i.getchannel('A').point(lambda q: 255 if q > 3 else 0).getbbox(); return x & ~1, y & ~1, min(i.width, a + 1 & ~1), min(i.height, b + 1 & ~1)


def pasar_el_entrenador(carpeta, vista):
    """Las partes de quien esté de entrenador, en el formato de las demás personas del juego (ver `comun/persona/persona.js`). Devuelve dónde cae su foto en el patio."""
    D = carpeta / f'entrenador-{vista}'; S = PERSONAS / f'patio-{vista}'; shutil.rmtree(S, ignore_errors=True); (S / 'piezas').mkdir(parents=True)
    L = json.loads((D / 'lugares.json').read_text()); med = dict(foto=L['foto'], cabeza=L['cabeza'], piezas={}, sombras={}); abrir = lambda n: Image.open(D / f'{n}.png').convert('RGBA')
    for r in sorted(D.glob('*.png')):
        n = r.stem
        if n.endswith('-clases'): continue
        i = abrir(n); c = recorte(i); med['piezas'][n] = [c[0], c[1], c[2] - c[0], c[3] - c[1]]; donde = S / 'piezas' / f'{n}.webp'
        if n.startswith('adelante-'): blanco = Image.new('RGBA', i.size, 'white'); blanco.putalpha(i.getchannel('A')); blanco.crop(c).save(donde, quality=60, alpha_quality=80, method=6); continue
        i.crop(c).save(donde, quality=88, alpha_quality=92, method=6)
        if n != 'anteojos': abrir(f'{n}-clases').convert('RGB').crop(c).save(S / 'piezas' / f'{n}-clases.webp', quality=82, method=6)
    (S / 'medidas.json').write_text(json.dumps(med, separators=(',', ':')))
    print(f'entrenador {vista}: {len(med["piezas"])} piezas, {sum(f.stat().st_size for f in (S / "piezas").iterdir()) / 1e6:.1f} MB')
    return L['parte']


def pasar(carpeta, vista):
    M = json.loads((carpeta / f'piezas-{vista}.json').read_text()); W, H = M['ancho'], M['alto']
    salida = PANTALLA / 'imagenes' / vista; shutil.rmtree(salida, ignore_errors=True); salida.mkdir(parents=True)
    bases = {n: limpia(Image.open(carpeta / f'p-{vista}-{n}.png')) for n in ('base-gastada', 'base-cuidada')}
    sueltas = {n: (p, limpia(Image.open(carpeta / p['archivo']))) for n, p in M['piezas'].items()}
    # todo se recorta a lo que ocupa el patio con lo que puede tener encima: en el celular, cada margen es patio que se ve más chico
    cajas = [b.getchannel('A').point(lambda q: 255 if q > 40 else 0).getbbox() for b in bases.values()]
    cajas += [(p['x'] + c[0], p['y'] + c[1], p['x'] + c[2], p['y'] + c[3]) for p, i in sueltas.values() if (c := i.getchannel('A').point(lambda q: 255 if q > 40 else 0).getbbox())]
    x0, y0 = (max(0, min(c[k] for c in cajas) - AIRE) for k in (0, 1)); x1, y1 = (min(t, max(c[k] for c in cajas) + AIRE) for k, t in ((2, W), (3, H)))
    for n, i in bases.items(): i.crop((x0, y0, x1, y1)).save(salida / f'{n}.webp', quality=CALIDAD['base'], alpha_quality=85, method=6)
    piezas = {}
    for n, (p, i) in sueltas.items():
        caja = i.getchannel('A').getbbox() or (0, 0, 1, 1)
        i.crop(caja).save(salida / f'{n}.webp', quality=CALIDAD['pieza'], alpha_quality=80, method=6)
        piezas[n] = dict(x=p['x'] + caja[0] - x0, y=p['y'] + caja[1] - y0, frente=round(p['frente'], 3), capa=p['capa'], **({'sobre': p['sobre']} if p['sobre'] else {}))
    en = lambda q: [round(q[0] - x0, 1), round(q[1] - y0, 1)]
    px, py, pw, ph = pasar_el_entrenador(carpeta, vista); E = M['entrenador']
    entrenador = dict(parte=[round(px * W - x0, 1), round(py * H - y0, 1), round(pw * W, 1), round(ph * H, 1)], frente=E['frente'], pies=en(E['pies']), medioMetro=en(E['medio_metro']))
    print(f'{vista}: {len(piezas)} piezas, {sum(f.stat().st_size for f in salida.iterdir()) / 1e6:.1f} MB, {x1 - x0} × {y1 - y0}')
    return dict(ancho=x1 - x0, alto=y1 - y0, piezas=piezas, carteles={k: [en(q) for q in v] for k, v in M['carteles'].items()}, entrenador=entrenador)


if __name__ == '__main__':
    carpeta = Path(sys.argv[1]); todas = {v: pasar(carpeta, v) for v in ('celular', 'pc')}
    (PANTALLA / 'medidas.js').write_text('// Dónde va cada pieza del patio, en píxeles de su vista. Lo escribe `taller/al_juego.py`: no se toca a mano.\n\n' f'export const MEDIDAS = {json.dumps(todas, separators=(",", ":"))};\n')
