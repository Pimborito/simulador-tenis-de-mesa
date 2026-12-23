# La mesa chica: la del comedor de casa, con una red de libros y las líneas de cinta de papel.
import random
from taller import *
from escena import nodo_madera

NOGAL = (0x4b2a16, 0x6b3f22, 0x86552f)
TAPAS = (0x7a1f2b, 0x1f5a5e, 0xc98a2e, 0x2b3f6b, 0x4d6b3c, 0xa8472a, 0x5b3a63, 0xd8c39a, 0x29343d)
def libro(x, y, z, ancho, prof, alto, giro, k):
    """Un libro acostado, con el lomo hacia el que mira."""
    g = vacio('libro', (x, y, z), (0, 0, giro)); t = mat(f'tapa{k}', TAPAS[k % len(TAPAS)], .62, coat=.15, bump=('ruido', 60, .25, .004)); h = mat('hojas', 0xeadfc4, .9, bump=('ruido', (2, 2, 160), .8, .006)); o = mat('dorado', 0xd9a441, .35, .8); e = .022
    for s in (e / 2, alto - e / 2): caja('tapa', t, 0, 0, s, ancho, prof, e, .008, padre=g)
    caja('hojas', h, 0, .03, alto / 2, ancho - .07, prof - .08, alto - 2 * e, .004, padre=g)
    v, f, uv = rejilla([[(a, -prof / 2 + .012 - .035 * math.cos(b), alto / 2 + (alto / 2) * math.sin(b)) for b in np.linspace(-pi / 2, pi / 2, 14)] for a in (-ancho / 2, ancho / 2)]); objeto('lomo', v, f, t, uv, padre=g)
    for a in ((-.40, -.36, .36, .40) if k % 2 else (-.38, .38)):
        v, f, uv = rejilla([[(a * ancho + c, -prof / 2 + .010 - .038 * math.cos(b), alto / 2 + (alto / 2 - .004) * math.sin(b)) for b in np.linspace(-1.2, 1.2, 12)] for c in (-.008, .008)]); objeto('filete', v, f, o, uv, padre=g)
    if k % 3 == 0: caja('rotulo', mat('rotulo', 0xf0e2c0, .8), 0, -prof / 2 - .024, alto / 2, ancho * .34, .006, alto * .5, .002, padre=g)


def red(desde, hasta, pilas, altura):
    rs = random.Random(11); w = (hasta - desde) / pilas; k = 0
    for i in range(pilas):
        z = 0
        for _ in range(altura):
            al = rs.uniform(.15, .23); libro(desde + w * (i + .5) + rs.uniform(-.03, .03), rs.uniform(-.05, .05), z, w * rs.uniform(.86, .97), rs.uniform(.82, .98), al, rs.uniform(-.045, .045), k); z += al; k += 1 + (rs.random() < .3)


def luces(e):
    mundo(.5, 0xfff0d8, 0x8a6a50); area((-7, 5, 7), (0, 0, 0), 2.6, 1650, 0xffd29a); area((3.5, -7, 8), (0, 0, 0), 5, 570, 0xfff2e2); area((8, 2, 4), (0, 0, 0), 3, 176, 0xcfe0ff); area((0, 1, 7), (0, 5, 0), 5, 330, 0xffe2b8)
    if e['vista'] == 'celular': area((-3, -7, 9), (0, -3, 0), 4, 330, 0xffe9cf)


def armar(e):
    """@param e: la escena de portada.py: `ancho` y `mitad` (medio largo) de la mesa, `k` (tamaño de lo que la rodea) y `vista`."""
    W, M = e['ancho'], e['mitad']; m = nodo_madera('mesa', NOGAL, 'x', .42, .3, .95); n = round(2 * M / .92); w = 2 * M / n
    for i in range(n): caja('tabla', m, 0, -M + w * (i + .5), -.09, W, w - .008, .18, .02)
    red(-W / 2, W / 2, e['pilas'], 4)
    c = mat('cinta', 0xf3ead2, .85, bump=('ruido', 14, .4, .004)); caja('cinta', c, 0, 0, .003, .07, 2 * M - .1, .008, .002)
    for s in (-1, 1): caja('cinta', c, s * (W / 2 - .09), 0, .003, .09, 2 * M - .1, .008, .002); caja('cinta', c, 0, s * (M - .09), .006, W - .09, .09, .008, .002)
    f = M + 4.5; piso = -4.6; caja('piso', nodo_madera('piso', (0x6d4527, 0x8f6038, 0xa97a4c), 'y', .5, .2), 0, f - 6, piso - .05, 40, 24, .1, 0); caja('pared', mat('pared', 0x2f6b62, .7), 0, f, 0, 40, .2, 12, 0)
    luces(e)
