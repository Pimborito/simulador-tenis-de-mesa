"""La entrada del club: la pared baja del frente con su puerta, la vereda y el cartel con el escudo (el frente) y, aparte, la calle:
tierra con yuyos y una bici, o el estacionamiento.

Todo va por delante del salón: desde y0 (el borde de adelante del piso) hacia -y, `v['frente']` metros.
"""
import math
import numpy as np
from PIL import Image, ImageDraw
from taller import *
from escena import nodo_madera
from base import *
from muebles import maceta
from detalles import *

PARED, VEREDA = .24, 1.15   # el grueso de la pared del frente y el ancho de la vereda


def dibujo_de_vereda(n, nuevo):
    """Las baldosas de la vereda: nuevas, parejas; viejas, manchadas, rajadas y con alguna que falta."""
    N, q = 1024, 128; rs = np.random.RandomState(21); im = Image.new('RGB', (N, N), '#6f6a62'); d = ImageDraw.Draw(im)
    base = (186, 180, 168) if nuevo else (160, 152, 138)
    for i in range(N // q):
        for j in range(N // q):
            f = rs.uniform(.95, 1.03) if nuevo else rs.uniform(.82, 1.08); hueco = not nuevo and rs.rand() < .06
            d.rectangle((i * q + 3, j * q + 3, i * q + q - 4, j * q + q - 4), fill=(122, 96, 68) if hueco else tuple(int(min(255, c * f)) for c in base))
            for k in (1, 2, 3): d.line((i * q + 6, j * q + k * q // 4, i * q + q - 7, j * q + k * q // 4), fill=(140, 134, 124) if not hueco else (122, 96, 68), width=3)
    if not nuevo:
        for _ in range(26):
            x, y = rs.rand() * N, rs.rand() * N
            for _ in range(5): nx, ny = x + rs.uniform(-40, 40), y + rs.uniform(-40, 40); d.line((x, y, nx, ny), fill=(96, 88, 76), width=3); x, y = nx, ny
    im.save(n)


def pared_del_frente(v, nuevo, puerta):
    """Baja, para que se vea adentro; con el hueco de la puerta, sus dos pilares y la hoja abierta."""
    (x0, x1), (y0, _) = v['x'], v['y']; y = y0 - PARED / 2; alto, ancho = .52, 1.7
    zo = mat('zocalo', PETROLEO if nuevo else 0x5d7479, .5, coat=.2); tp = nodo_madera('tope', MEDIO, 'x')
    for a, b in ((x0 - PARED, puerta - ancho / 2), (puerta + ancho / 2, x1 + PARED)):
        caja('frente', zo, (a + b) / 2, y, alto / 2, b - a, PARED, alto, .012); caja('tope-f', tp, (a + b) / 2, y, alto + .03, b - a, PARED + .06, .06, .012)
    cr = mat('pilar', CREMA if nuevo else 0xd8ccb0, .9)
    for s in (-1, 1):
        x = puerta + s * (ancho / 2 + .1); caja('pilar', cr, x, y, .65, .30, .34, 1.3, .02); caja('capitel', mat('guarda', MOSTAZA if nuevo else 0xb59a66, .6), x, y, 1.34, .38, .42, .09, .02)
    hoja = vacio('hoja', (puerta - ancho / 2 + .06, y0 + .02, 0), (0, 0, math.radians(175 if nuevo else 66)))
    if nuevo:   # de vidrio, con su marco: se ve a través
        ma = mat('marco-puerta', BORDO, .35, coat=.4); vi = mat('vidrio-puerta', 0xbfe6ee, .05, Alpha=.28)
        caja('vidrio-p', vi, ancho / 2 - .06, 0, .60, ancho - .24, .02, 1.06, 0, padre=hoja)
        for x in (.04, ancho - .16): caja('jamba', ma, x, 0, .60, .09, .07, 1.18, .012, padre=hoja)
        for z in (.05, 1.15): caja('travesanio', ma, ancho / 2 - .06, 0, z, ancho - .12, .07, .09, .012, padre=hoja)
    else:
        caja('hoja-p', nodo_madera('puerta', (0x3f2414, 0x633c22, 0x7d5232), 'z'), ancho / 2 - .06, 0, .60, ancho - .12, .07, 1.18, .015, padre=hoja)
    cil('picaporte', cromo(), (ancho - .32, -.07, .72), .04, .09, 'y', padre=hoja)
    felpudo(puerta, y0 + .42, 1.3, .62, BORDO if nuevo else 0x6b4a2e)


def cartel_del_club(x, y, nuevo):
    """El cartel con el escudo. Recién empezado es una tabla torcida; después, un cartel con marco y luces."""
    ancho = 1.5 if nuevo else 1.2; z = 1.18 if nuevo else .98; me = mat('poste-c', 0x23282d, .35, .6)
    if nuevo:
        for s in (-1, 1): cil('poste-c', me, (x + s * ancho * .36, y + .05, z / 2 - .1), .055, z - .2)
    else: cil('poste-c', nodo_madera('estaca', MEDIO, 'z'), (x, y + .05, z / 2 - .2), .07, z - .1)
    g = vacio('tablero', (x, y, z), (-.45, 0 if nuevo else .09, 0))
    caja('marco-c', mat('marco-c', MOSTAZA if nuevo else 0x7a5a38, .5), 0, .04, 0, ancho + .12, .06, ancho * .78 + .12, .03, padre=g)
    caja('fondo-c', mat('fondo-c', BORDO if nuevo else 0xc9bc9c, .6), 0, 0, 0, ancho, .05, ancho * .78, .02, padre=g)
    c = cartel('escudo-c', 't-escudo.png', 0, -.032, 0, ancho * .72, ancho * .72); c.parent = g
    if nuevo:
        lu = luz_propia('foco-c', 0xfff0c0, 3.0)
        for s in (-1, 1): tubo('brazo-c', [(s * ancho * .3, 0, ancho * .42), (s * ancho * .3, -.14, ancho * .52), (s * ancho * .3, -.24, ancho * .47)], .022, me, padre=g); esfera('foco-c', lu, (s * ancho * .3, -.26, ancho * .45), .075).parent = g


def lugares_de_entrada(v):
    """Dónde van la puerta, el cartel y los autos según la forma de la imagen."""
    (x0, x1), (y0, _) = v['x'], v['y']; f = v['frente']; vy = y0 - PARED - VEREDA / 2; calle = (y0 - PARED - VEREDA + (y0 - f)) / 2
    E = v['entrada']
    return dict(puerta=E['puerta'], cartel=(E['cartel'], vy - .15), autos=[(x, calle, g) for x, g in E['autos']], vereda=vy, calle=calle)


def _borde_de_la_vereda(v): return v['y'][0] - PARED - VEREDA


def frente(v, nuevo):
    """Lo que es del edificio: la vereda, la pared con la puerta y el cartel."""
    (x0, x1), (y0, _) = v['x'], v['y']; L = lugares_de_entrada(v); a, b = x0 - PARED, x1 + PARED; borde = _borde_de_la_vereda(v)
    caja('base-e', mat('canto', 0x3a2a22, .8), (a + b) / 2, y0 - v['frente'] / 2, -.22, b - a, v['frente'], .4, .04)
    dibujo_de_vereda(f't-vereda-{int(nuevo)}.png', nuevo); plano('vereda', mat('vereda', img=f't-vereda-{int(nuevo)}.png', rug=.85, bump=('ruido', 14, .35, .01)), a, b, borde, y0 - PARED, 0, 3.2)
    caja('cordon', mat('cordon', 0xd9d5c8 if nuevo else 0x9b948a, .85), (a + b) / 2, borde, .02, b - a, .14, .09, .02)
    pared_del_frente(v, nuevo, L['puerta']); cartel_del_club(*L['cartel'], nuevo)
    if nuevo:
        for x in (L['puerta'] - 1.55, L['puerta'] + 1.55): maceta(x, L['vereda'] + .25, .8)
        farol(x1 - .5, L['vereda']); farol(x0 + .5, L['vereda'])


def calle(v, asfaltada):
    """Delante de la vereda: el estacionamiento con sus autos, o la tierra que todavía no se arregló."""
    (x0, x1), (y0, _) = v['x'], v['y']; f = v['frente']; L = lugares_de_entrada(v); a, b = x0 - PARED, x1 + PARED; borde = _borde_de_la_vereda(v) - .07
    if asfaltada:
        plano('asfalto', mat('asfalto', 0x3d4045, .9, bump=('ruido', 40, .5, .006)), a, b, y0 - f, borde, .004)
        raya = mat('raya', 0xece8da, .6)
        for x in np.arange(x0 + .5, x1, 3.6): caja('raya-e', raya, x, (borde + y0 - f) / 2, .008, .09, borde - (y0 - f) - .35, .006, 0)
        for (x, y, giro), color in zip(L['autos'], (BORDO, 0xe9e3d2, PETROLEO, MOSTAZA)): auto(x, y, giro, color)
        return
    plano('tierra', mat('tierra', 0x8a6844, 1, bump=('ruido', 5, .8, .04)), a, b, y0 - f, borde, .004)
    rs = np.random.RandomState(31)
    for i in range(26): yuyos(rs.uniform(a + .3, b - .3), rs.uniform(y0 - f + .2, borde - .15), i)
    for i in range(70): x, y = rs.uniform(a + .2, b - .2), rs.uniform(y0 - f + .1, borde - .1); esfera('piedra', mat('piedra', 0x9a9284, .9), (x, y, .01), rs.uniform(.02, .07), (1.3, 1, .6))
    bicicleta(L['puerta'] + 2.6, y0 - PARED - .35, 0)
