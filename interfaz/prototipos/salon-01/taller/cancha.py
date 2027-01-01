"""Lo de jugar: las mesas, las paletas, los separadores y el balde."""
import math
import numpy as np
from taller import *
from escena import nodo_madera
from base import *

def paleta_apoyada(g, x, y, color, giro):
    """Una paleta sobre la tapa, un poco más grande que la real para que se lea desde arriba."""
    a = vacio('paleta', (x, y, .800), (0, 0, giro), 1.4, padre=g)
    cil('hoja', nodo_madera('hoja-p', CLARO, 'x'), (0, 0, 0), .135, .022, padre=a); cil('goma', mat(f'goma{color:x}', color, .7), (.004, 0, .014), .125, .008, padre=a)
    caja('mango', nodo_madera('mango-p', MEDIO, 'x'), -.18, 0, .0, .14, .055, .035, .014, padre=a)


def mesa(x, y, torneo=False, gastada=False, vertical=False, paletas=False):
    """Una mesa de 2,74 por 1,525 m con su red. La de torneo es azul y de patas gruesas; la del club, verde."""
    g = vacio('mesa', (x, y, 0), (0, 0, math.pi / 2 if vertical else 0))
    color = 0x1d5fb0 if torneo else (0x5f7a6b if gastada else 0x1d7a53)
    ta = mat(f'tapa{color:x}', color, .75 if gastada else .35, coat=0 if gastada else .2, bump=('ruido', 4, .3, .004) if gastada else None); bl = mat('linea', 0xd9d6c8 if gastada else 0xf6f7f2, .5); ne = mat('herraje', 0x1d242b, .45, .3)
    L, W = 2.74, 1.525
    caja('t', ta, 0, 0, .76, L, W, .045, .006, padre=g); caja('f', mat('faldon-t', 0x12386b, .4) if torneo else ne, 0, 0, .70, L - .10, W - .10, .09 if torneo else .06, .006, padre=g)
    for s in (-1, 1): caja('l', bl, s * (L / 2 - .02), 0, .7835, .04, W, .003, 0, padre=g); caja('l', bl, 0, s * (W / 2 - .02), .7835, L, .04, .003, 0, padre=g)
    caja('l', bl, 0, 0, .7835, L, .012, .003, 0, padre=g)
    caja('red', mat('red', 0x16304a, .9, Alpha=.75), 0, 0, .855, .012, W + .30, .15, 0, padre=g); caja('banda', bl, 0, 0, .935, .022, W + .30, .026, 0, padre=g)
    for s in (-1, 1): caja('poste', ne, 0, s * (W / 2 + .14), .855, .045, .045, .19, .006, padre=g)
    if torneo:
        base = mat('base-t', 0x14467f, .35, .2, coat=.3)
        for a in (-1, 1):
            caja('pie', base, a * .78, 0, .06, .20, W - .10, .12, .04, padre=g); caja('columna', base, a * .78, 0, .40, .16, .66, .60, .06, padre=g)
    else:
        for a in (-1, 1):
            for b in (-1, 1): caja('pata', ne, a * (L / 2 - .42), b * (W / 2 - .16), .35, .08, .08, .70, .01, padre=g)
    if paletas: paleta_apoyada(g, .84, .28, 0xc2302a, 2.3); paleta_apoyada(g, -.90, -.25, 0x17191d, -.7)
    return g


def vallas(x0, x1, y, piso=0, color=BORDO):
    """Los separadores de tela entre canchas, a lo largo de x."""
    te = mat(f'tela{color:x}', color, .9, sheen=.3); ca = mat('cano', 0x1b2026, .4, .5); n = max(1, round((x1 - x0) / 1.5)); w = (x1 - x0) / n
    for i in range(n):
        x = x0 + w * (i + .5); caja('tela', te, x, y, piso + .40, w - .10, .03, .62, 0)
        for z in (.09, .73): caja('cano', ca, x, y, z, w - .06, .045, .045, .008)
        for s in (-1, 1): caja('parante', ca, x + s * (w / 2 - .03), y, .37, .045, .045, .76, .008); caja('pie', ca, x + s * (w / 2 - .03), y, .02, .06, .34, .04, .008)


def balde_de_pelotas(x, y, lleno=True):
    cil('balde', mat('balde', MOSTAZA, .4, coat=.3), (x, y, .66), .20, .28, r2=.25); cil('boca', mat('boca', 0x2a1a10, .9), (x, y, .805), .23, .012)
    for i in range(3): a = i * 2.1; tubo('pata', [(x, y, .52), (x + .12 * math.cos(a), y + .12 * math.sin(a), .25), (x + .24 * math.cos(a), y + .24 * math.sin(a), .02)], .018, mat('pata-b', 0x23282d, .4, .5))
    if lleno:
        rs = np.random.RandomState(2)
        for _ in range(46): a, q = rs.rand() * 6.28, rs.rand() ** .5 * .19; bola(x + q * math.cos(a), y + q * math.sin(a), .82 + (.19 - q) * .35 + rs.uniform(0, .03), .05)


def toallero(x, y, color=CREMA):
    """El pie con la toalla al lado de la mesa."""
    me = mat('cano', 0x1b2026, .4, .5); te = mat(f'toalla{color:x}', color, .95, sheen=.5)
    caja('base-to', me, x, y, .02, .34, .30, .04, .01); cil('palo-to', me, (x, y, .45), .025, .86); cil('barra-to', me, (x, y, .88), .022, .40, 'x')
    caja('toalla-c', te, x, y - .035, .72, .28, .035, .34, .014); caja('toalla-c', te, x, y + .035, .76, .28, .035, .26, .014); caja('toalla-c', te, x, y, .905, .28, .10, .035, .014)
