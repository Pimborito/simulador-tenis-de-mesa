"""Los muebles sueltos."""
import math
import numpy as np
from taller import *
from escena import nodo_madera
from base import *

def banco(x, y, largo=1.8, giro=0, gastado=False):
    g = vacio('banco', (x, y, 0), (0, 0, giro)); ma = nodo_madera('banco', MEDIO if gastado else CLARO, 'x'); me = mat('pata-bn', 0x23282d, .4, .6)
    for k in (-.12, .12): caja('tabla', ma, 0, k, .46, largo, .20, .05, .012, padre=g)
    for s in (-1, 1): caja('p', me, s * (largo / 2 - .2), 0, .22, .07, .36, .44, .012, padre=g)


def silla(x, y, giro=0, color=BORDO):
    g = vacio('silla', (x, y, 0), (0, 0, giro)); pl = mat(f'silla{color:x}', color, .45, coat=.3); me = mat('pata-s', 0x8d9598, .3, .9)
    caja('a', pl, 0, 0, .46, .46, .44, .05, .02, padre=g); caja('r', pl, 0, -.21, .78, .46, .05, .40, .02, padre=g)
    for a in (-1, 1):
        for b in (-1, 1): caja('p', me, a * .19, b * .18, .23, .035, .035, .46, .006, padre=g)


def maceta(x, y, k=1.0):
    cil('maceta', mat('barro', 0xb5613a, .8), (x, y, .22 * k), .20 * k, .44 * k, r2=.27 * k); rs = np.random.RandomState(int(abs(x * 31 + y * 7)) % 1000); ho = [mat('hoja1', 0x2f7a43, .6), mat('hoja2', 0x49955a, .6)]
    for i in range(26):
        a, el = rs.rand() * 6.28, rs.uniform(.25, 1.4); l = rs.uniform(.35, .65) * k; fin = (x + math.cos(a) * math.cos(el) * l, y + math.sin(a) * math.cos(el) * l, .44 * k + math.sin(el) * l)
        tubo('hoja', [(x, y, .42 * k), ((x + fin[0]) / 2, (y + fin[1]) / 2, (.42 * k + fin[2]) / 2 + .12 * k), fin], .06 * k, ho[i % 2], radios=[.2, 1, .1])


def caja_de_carton(x, y, z, w, d, h, giro):
    g = vacio('carton', (x, y, z), (0, 0, giro)); m = mat('carton', 0xb08457, .95, bump=('ruido', 30, .3, .004))
    caja('c', m, 0, 0, h / 2, w, d, h, .02, padre=g); caja('cinta', mat('cinta-c', 0xd9c79a, .5), 0, 0, h + .003, w + .006, .09, .006, 0, padre=g)


def copa(x, y, z, h, color):
    m = mat(f'copa{color:x}', color, .22, 1); P = ((0, .16), (.04, .22), (.10, .22), (.14, .07), (.30, .05), (.36, .09), (.46, .2), (.66, .29), (1, .33), (1, .30), (.68, .25), (.48, .1), (.44, .0))
    caja('peana', mat('peana', 0x2a160c, .4), x, y, z + .08 * h, .5 * h, .5 * h, .16 * h, .02 * h)
    vs, fs, uv = rejilla([[(x + r * h * math.cos(a), y + r * h * math.sin(a), z + .16 * h + q * h * .84) for q, r in P] for a in np.linspace(0, 2 * math.pi, 25)]); objeto('copa', vs, fs, m, uv)
    for s in (-1, 1): tubo('asa', [(x + s * r * h, y, z + q * h) for r, q in ((.27, .62), (.45, .7), (.46, .86), (.31, .92))], .028 * h, m)


def sofa(x, y, ancho, color=0xb85c33):
    cu = mat(f'sofa{color:x}', color, .65, sheen=.4, bump=('ruido', 70, .25, .004))
    caja('base', cu, x, y, .26, ancho, .82, .30, .08, 6); caja('respaldo', cu, x, y + .36, .66, ancho, .22, .62, .09, 6)
    for s in (-1, 1): caja('brazo', cu, x + s * (ancho / 2 - .10), y, .52, .22, .84, .34, .09, 6)
    n = 3 if ancho > 1.9 else 2
    for i in range(n): caja('almohadon', cu, x - ancho / 2 + .22 + (ancho - .44) / n * (i + .5), y - .06, .46, (ancho - .44) / n - .03, .60, .14, .06, 6)


def camilla(x, y, giro=0):
    g = vacio('camilla', (x, y, 0), (0, 0, giro)); cu = mat('cuerina-k', 0x2f9d8f, .4, coat=.4); me = mat('pata-k', 0xc9ced3, .25, .9)
    caja('colchon', cu, -.18, 0, .74, 1.55, .70, .13, .05, 6, padre=g); o = caja('cabezal', cu, .80, 0, .82, .52, .70, .11, .05, 6, padre=g); o.rotation_euler = (0, -.32, 0)
    for a in (-.82, .52):
        for b in (-.27, .27): caja('p', me, a, b, .34, .06, .06, .68, .012, padre=g)
    caja('toalla', mat('toalla-k', 0xf6f4ee, .95, sheen=.5), -.55, 0, .83, .36, .72, .05, .02, padre=g)


def mancuerna(x, y, z, k=1.0, giro=0):
    g = vacio('mancuerna', (x, y, z), (0, 0, giro), k); me = mat('hierro', 0x15181c, .35, .7); cr = mat('cromo', 0xc9ced3, .2, 1)
    cil('barra', cr, (0, 0, 0), .025, .34, 'x', padre=g)
    for s in (-1, 1): cil('disco', me, (s * .15, 0, 0), .10, .09, 'x', bisel=.02, padre=g)
