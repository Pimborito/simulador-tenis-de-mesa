"""De qué color queda cada luz: la misma persona con cada piel, pelo y color de club, comparada con la de las piezas (piel media, pelo castaño y ropa gris). Deja curvas.json: 33 puntos por color.
Las fotos que ya están en la carpeta no se vuelven a sacar.
Uso: python3 curvas.py <carpeta>"""
import json, re, sys
from pathlib import Path
from PIL import Image
from escena import *
import pelos

PIELES = dict(tono1='f4b48a', tono2='eba474', tono3='dc9562', tono4='bf7443', tono5='9a5533', tono6='6b3a24')


def colores_de_club():
    """Los de los 21 clubes (la tela y el detalle) y los de la paleta de los clubes nuevos."""
    aca = Path(__file__).parent; t = (aca / '../../placard-01/taller/clubes.py').read_text(); C = {}
    for m in re.finditer(r"(?:'([\w-]+)': |\b(\w+)=)dict\(lamina=.*?base='#(\w{6})'.*?remate=0x(\w{6})", t): C[m[1] or m[2]] = [m[3].lower(), m[4].lower()]
    del C['neutra']  # la de los clubes nuevos: esos van con su propia identidad
    C['tmr'] = ['7a1532', 'd9a441']; paleta = re.findall(r"'#(\w{6})'\]", (aca / '../../comun/identidad/colores.js').read_text()); return C, paleta


def abrir(ruta): return np.asarray(Image.open(ruta).convert('RGBA')).astype(np.float32) / 255
def luz(x): return x[..., 0] * .3 + x[..., 1] * .59 + x[..., 2] * .11


def curva_de_color(t, destino, zona):
    """El color medio de cada nivel de luz, emparejado y completado en las puntas."""
    i = (t[zona] * 255).astype(int); n = np.bincount(i, minlength=256).astype(float); w = np.exp(-(np.arange(-12, 13) / 5.) ** 2); peso = np.convolve(n, w, 'same'); vale = peso > 12; x = np.arange(256); salida = []
    for k in range(3):
        v = np.convolve(np.bincount(i, destino[..., k][zona], 256), w, 'same') / np.maximum(peso, 1e-6); a, z = x[vale][0], x[vale][-1]; y = np.interp(x, np.r_[0, x[vale], 255], np.r_[v[a] * .0, v[vale], min(1, v[z] + (1 - v[z]) * (255 - z) / 255 * 1.4)]); salida.append(y)
    return [[round(float(c[min(255, j * 8)]) * 255) for c in salida] for j in range(33)]


if __name__ == '__main__':
    carpeta = Path(sys.argv[1]); carpeta.mkdir(parents=True, exist_ok=True); clubes, paleta = colores_de_club(); telas = sorted({c for par in clubes.values() for c in par} | set(paleta)); poner = lambda n, c: setattr(material(n).node_tree.nodes['Principled BSDF'].inputs['Base Color'], 'default_value', rgb(c) + (1,))
    partes = persona(pelo='corto'); todo = [o for p in partes.values() for o in p]; base = carpeta / 'base'; pieza(base, todo, muestras=64, escala=.5)
    # el pelo y la piel comparten el rojo en las clases: se separan con la pieza del pelo sola
    pieza(carpeta / 'pelo', partes['pelo'], partes['cuerpo'] + partes['cabeza'], escala=.5); b, c, p = abrir(f'{base}.png'), abrir(f'{base}-clases.png'), abrir(carpeta / 'pelo-clases.png'); t = luz(b); sin_pelo = p[..., 3] < .02
    Z = dict(pelo=p[..., 0] * p[..., 3] > .97, piel=sin_pelo & (c[..., 0] > .97) & (c[..., 3] > .97), ceja=sin_pelo & (c[..., 1] > .9) & (np.arange(t.shape[0])[:, None] < 265), tela=sin_pelo & (c[..., 1] > .97) & (np.arange(t.shape[0])[:, None] >= 265)); salida = dict(piel={}, pelo={}, ceja={}, tela={}, clubes=clubes); salida['original'] = {n: curva_de_color(t, b, z) for n, z in Z.items()}  # la persona de las piezas, contra sí misma
    pieles, cabellos = list(PIELES.items()), list(pelos.COLORES.items())
    for i in range(max(len(telas), 6)):
        if i < 6: poner('piel', pieles[i][1]); poner('oreja', '%02x%02x%02x' % tuple(int(int(pieles[i][1][j:j + 2], 16) * f) for j, f in ((0, .84), (2, .74), (4, .65)))); pelos.pintar_pelo(cabellos[i][1])
        poner('remera', telas[i]); poner('vivo', telas[i]); ruta = carpeta / f'color-{i}'
        if not Path(f'{ruta}.png').exists(): pieza(ruta, todo, muestras=32, escala=.5, clases=False)
        d = abrir(f'{ruta}.png'); salida['tela'][telas[i]] = curva_de_color(t, d, Z['tela'])
        if i < 6: salida['piel'][pieles[i][0]] = curva_de_color(t, d, Z['piel']); salida['pelo'][cabellos[i][0]] = curva_de_color(t, d, Z['pelo']); salida['ceja'][cabellos[i][0]] = curva_de_color(t, d, Z['ceja'])
        print('color', i, telas[i], flush=True)
    (carpeta / 'curvas.json').write_text(json.dumps(salida, separators=(',', ':')))
