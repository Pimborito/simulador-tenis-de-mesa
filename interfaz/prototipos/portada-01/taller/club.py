# La mesa del club: verde y gastada, con red de verdad, y atrás el salón con banderines y otra mesa.
from taller import *
from escena import nodo_madera, toalla
from paleta import pelota
from reglamentaria import red, tablero

COLORES = (0xd8452e, 0xf2b63a, 0xf0ead8, 0x2f8f86, 0x7a1f3d)


def banderines(x0, x1, y, z0, z1, k, n):
    """Una tira de banderines que cuelga entre dos puntos."""
    c = [mat(f'banderin{i}', q, .85) for i, q in enumerate(COLORES)]; q = lambda t: (x0 + (x1 - x0) * t, z0 + (z1 - z0) * t - 1.1 * k * 4 * t * (1 - t)); tubo('piola', [(q(t)[0], y, q(t)[1]) for t in np.linspace(0, 1, 14)], .025 * k, mat('piola', 0xf0ead8, .8))
    for i in range(n): (a, b), (d, e) = q((i + .12) / n), q((i + .88) / n); objeto('banderin', [(a, y, b), (d, y, e), ((a + d) / 2, y - .1 * k, (b + e) / 2 - 1.25 * k)], [(0, 1, 2)], c[i % len(c)], suave=False)


def otra_mesa(x, y, k, giro):
    g = vacio('otra', (x, y, 0), (0, 0, giro), k); v = mat('verde-o', 0x1f6b4a, .6); b = mat('blanco-o', 0xf0f0e6, .7); o = mat('pata-o', 0x23282d, .5); W, M = 9.6, 8.2
    caja('t', v, 0, 0, -.1, W, 2 * M, .2, .02, padre=g); caja('l', b, 0, 0, .004, .08, 2 * M, .01, 0, padre=g); caja('red', mat('red-o', 0x2b3a3c, .9), 0, 0, .42, W + .8, .03, .84, 0, padre=g); caja('banda', b, 0, 0, .9, W + .8, .05, .13, 0, padre=g)
    for s in (-1, 1):
        caja('l', b, s * (W / 2 - .08), 0, .004, .14, 2 * M, .01, 0, padre=g); caja('l', b, 0, s * (M - .08), .004, W, .14, .01, 0, padre=g)
        for q in (-1, 1): caja('pata', o, s * W * .4, q * M * .7, -2.5, .25, .25, 4.6, .03, padre=g)


def armar(e):
    W, M, k = e['ancho'], e['mitad'], e['k']; cel = e['vista'] == 'celular'; tablero(W, M, k, 0x1d6446, 1); red(W, k, (0xaeb4b8, .32, 1), .09)
    f = M + (4.9 if cel else 9.5); piso = -4.6 if cel else -4.8; caja('piso', nodo_madera('piso', (0xa9773f, 0xc4925a, 0xd9ad78), 'y', .35, .35, 1 / k * .6), 0, f - 12, piso - .05, 60, 40, .1, 0)
    caja('pared', mat('pared', 0x1f4c66, .85), 0, f, 0, 60, .2, 30, 0); caja('zocalo', mat('zocalo', 0xc8542f, .7), 0, f - .13, piso + 1.0 * k, 60, .1, 2.0 * k, 0); caja('filete', mat('filete', 0xf0e6cc, .7), 0, f - .16, piso + 2.1 * k, 60, .1, .22 * k, 0)
    if cel: banderines(-5.6, -1.95, f - .3, -.5, 1.0, .4, 9); banderines(1.95, 5.6, f - .3, 1.0, -.5, .4, 9); otra_mesa(-6.15, M + 2.3, k, pi / 2); otra_mesa(6.2, M + 2.3, k, pi / 2)
    else: banderines(-15, -6.9, f - .4, .7, .3, .8, 10); banderines(6.9, 15, f - .4, .3, .7, .8, 10); otra_mesa(-12, M + 2.6, .62, .08); otra_mesa(12.2, M + 2.8, .62, -.08)
    t = vacio('t', *(((1.3, .98, 0), (0, 0, .15), .85) if cel else ((3.35, 1.55, 0), (0, 0, .2), 1.5))); toalla(t, 0, 0xf0ead8, 0xc8542f)
    for x, y in (((.35, 2.3), (-.45, 1.1)) if cel else ((.8, 2.4), (-.5, 4.4), (-3.7, 2.3))): pelota((x, y, .11 if cel else .14), .11 if cel else .14, rot=(x, y, .5))
    mundo(.75, 0xf4f6ff, 0x9a9088); [area((x, y, 9), (x, y, 0), 5, 420, 0xf6f8ff) for x in (-5, 5) for y in (-4, 6)]; area((0, -9, 7), (0, 0, 0), 4, 330, 0xfff4e4); area((0, f - 5, 6), (0, f, 0), 6, 420, 0xf4f6ff)
