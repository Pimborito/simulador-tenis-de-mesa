"""La escuelita de barrio vista desde arriba, como una maqueta: un patio que se llena de mesas y de chicos a medida que crece.

    python3 patio.py <pc|celular> <abierta|llena> <ancho> <muestras>   → patio-<vista>-<etapa>.png (y .json con dónde va cada cosa)

Se corre desde una carpeta armada con `sh preparar.sh <carpeta>`: usa las mesas, los muebles, la gente, las luces y la cámara del salón.
Coordenadas de Blender: x a la derecha, y hacia el fondo, z hacia arriba.
"""
import sys, math, json, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from taller import *
from escena import nodo_madera
from base import *
from cancha import mesa, balde_de_pelotas
from muebles import banco, silla, maceta, caja_de_carton, copa
from detalles import *
import gente
import salon as S

ADELANTE, DERECHA, ATRAS, IZQUIERDA = 0, math.pi / 2, math.pi, -math.pi / 2
PARED = .24
ROJO, VERDE, CELESTE, AMARILLO, NARANJA = 0xc8432f, 0x3c9460, 0x4aa3d6, 0xf2c230, 0xe8772e
REMERAS = (('c8432f', 'f5ecd7'), ('3c9460', 'f5ecd7'), ('4aa3d6', '1b2f52'), ('f2c230', '7a1f3d'), ('e8772e', 'f5ecd7'), ('7b4fa0', 'f2c230'), ('f5ecd7', 'c8432f'), ('2b5a6b', 'f2c230'), ('e86a9a', 'f5ecd7'))
LETRA = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'

VISTAS = {
    'celular': dict(x=(-4.6, 4.6), y=(-8.8, 8.4), frente=2.9, razon=393 / 760, altura=54, fov=16,
                    mesas=((0, .5), (0, -3.0), (0, 4.0)), vertical=False),
    'pc': dict(x=(-10.6, 10.6), y=(-5.4, 5.6), frente=2.6, razon=16 / 9, altura=48, fov=17,
               mesas=((-.2, -.2), (4.6, -.9), (-5.0, -.9)), vertical=False),
}
ETAPAS = {'abierta': dict(chicos=5, dias=1, fama=0), 'llena': dict(chicos=36, dias=3, fama=3)}


# ---------- las texturas ----------
def dibujo_del_piso(n, cuidado):
    """Las baldosas coloradas del patio: parejas y barridas, o gastadas, con manchas, rajaduras y yuyos en las juntas."""
    N, q = 2048, 160; rs = np.random.RandomState(8); junta = (138, 108, 88) if cuidado else (112, 104, 80); im = Image.new('RGB', (N, N), junta); d = ImageDraw.Draw(im)
    base = (184, 98, 68) if cuidado else (163, 104, 80)
    for i in range(N // q + 1):
        for j in range(N // q + 1):
            f = rs.uniform(.97, 1.025) if cuidado else rs.uniform(.92, 1.06)
            d.rectangle((i * q + 3, j * q + 3, i * q + q - 4, j * q + q - 4), fill=tuple(int(min(255, c * f)) for c in base))
    for _ in range(4000):
        x, y, r = rs.rand() * N, rs.rand() * N, rs.uniform(1.2, 3.0); d.ellipse((x - r, y - r, x + r, y + r), fill=(150, 78, 56) if rs.rand() < .5 else (206, 132, 100))
    if not cuidado:
        for _ in range(90):
            x, y, r = rs.rand() * N, rs.rand() * N, rs.uniform(18, 80); capa = Image.new('L', (N, N), 0); ImageDraw.Draw(capa).ellipse((x - r, y - r * .7, x + r, y + r * .7), fill=int(rs.uniform(25, 60))); im.paste((92, 70, 52), (0, 0), capa)
        for _ in range(34):
            x, y = rs.rand() * N, rs.rand() * N
            for _ in range(6): nx, ny = x + rs.uniform(-46, 46), y + rs.uniform(-46, 46); d.line((x, y, nx, ny), fill=(104, 66, 48), width=3); x, y = nx, ny
    im.save(n)


def dibujo_del_mural(n):
    """El mural que pintan entre todos: el cielo, el sol, el barrio y una paleta grande con su pelota."""
    W, H = 2048, 440; im = Image.new('RGB', (W, H), '#5fb4d9'); d = ImageDraw.Draw(im)
    for i, c in enumerate(('#6cbcdd', '#82c8e2', '#9bd3e6')): d.rectangle((0, 110 + i * 60, W, 170 + i * 60), fill=c)
    d.ellipse((140, 40, 320, 220), fill='#f7c531')
    for k in range(12):
        a = k * math.pi / 6; d.line((230 + 108 * math.cos(a), 130 + 108 * math.sin(a), 230 + 150 * math.cos(a), 130 + 150 * math.sin(a)), fill='#f7c531', width=16)
    rs = np.random.RandomState(4); x = 0
    while x < W:   # las casas del barrio
        w, h = int(rs.uniform(110, 200)), int(rs.uniform(90, 170)); c = ('#e8772e', '#c8432f', '#f2e3c2', '#7b4fa0', '#f2c230', '#e86a9a')[rs.randint(6)]
        d.rectangle((x, H - h, x + w, H), fill=c); d.polygon(((x - 8, H - h), (x + w / 2, H - h - 55), (x + w + 8, H - h)), fill='#8a3a28')
        for i in range(2): d.rectangle((x + 20 + i * (w - 80), H - h + 30, x + 56 + i * (w - 80), H - h + 68), fill='#2b4a6a')
        x += w + 22
    d.rectangle((0, H - 34, W, H), fill='#3c9460')
    for cx, cy, r, goma, s in ((1680, 140, 92, '#c8432f', 1), (620, 150, 78, '#1d242b', -1)):   # las dos paletas, con el mango a la vista
        fin = (cx + s * r * 1.75, cy + r * 1.75); d.line((cx, cy, *fin), fill='#3a2414', width=int(r * .62)); d.line((cx, cy, *fin), fill='#d9934e', width=int(r * .44))
        d.ellipse((cx - r - 9, cy - r - 9, cx + r + 9, cy + r + 9), fill='#3a2414'); d.ellipse((cx - r, cy - r, cx + r, cy + r), fill='#f2e3c2'); d.ellipse((cx - r * .86, cy - r * .86, cx + r * .86, cy + r * .86), fill=goma)
    for x, y, r in ((1480, 130, 44), (800, 90, 34)):
        d.ellipse((x - r, y - r, x + r, y + r), fill='#ffffff')
        for k in range(1, 4): d.arc((x - r - k * 34, y - r + k * 6, x + r - k * 34, y + r + k * 6), 100, 250, fill='#ffffff', width=8)
    im.save(n)


def dibujo_del_cartel(n, nombre, nuevo):
    """El cartel de la entrada: «Clases gratis» y el nombre que le pone el entrenador."""
    W, H = 900, 360; im = Image.new('RGB', (W, H), '#7a1f3d' if nuevo else '#d9ccaa'); d = ImageDraw.Draw(im)
    d.rectangle((14, 14, W - 15, H - 15), outline='#f2c230' if nuevo else '#8a7250', width=12)
    def centrado(texto, y, tam, color):
        f = ImageFont.truetype(LETRA, tam)
        while d.textlength(texto, font=f) > W - 80: tam -= 4; f = ImageFont.truetype(LETRA, tam)
        d.text((W / 2, y), texto, font=f, fill=color, anchor='mm')
    centrado('CLASES GRATIS', 124, 104, '#ffe3a8' if nuevo else '#7a1f3d'); centrado(nombre, 258, 66, '#ffffff' if nuevo else '#3a2a1c')
    im.save(n)


# ---------- el patio ----------
def paredon(v, cuidado):
    """La medianera del fondo y las de los costados, más bajas, para ver adentro."""
    (x0, x1), (y0, y1) = v['x'], v['y']
    cr = mat('revoque-p', 0xefe4c8 if cuidado else 0xcbbd9e, .93, bump=('ruido', 9, .35, .012)); tope = mat('tope-p', 0xa9503a, .8); zo = mat('zocalo-p', 0x2b5a6b if cuidado else 0x8c8574, .6, bump=('ruido', 9, .2, .008))
    caja('base', mat('canto', 0x3a2a22, .8), (x0 + x1) / 2, (y0 + y1) / 2, -.22, x1 - x0 + 2 * PARED, y1 - y0 + 2 * PARED, .4, .04)
    caja('fondo', cr, (x0 + x1) / 2, y1 + PARED / 2, 1.3, x1 - x0 + 2 * PARED, PARED, 2.6, .02); caja('tope-f', tope, (x0 + x1) / 2, y1 + PARED / 2, 2.66, x1 - x0 + 2 * PARED + .1, PARED + .12, .12, .02)
    caja('z', zo, (x0 + x1) / 2, y1 - .012, .35, x1 - x0, .024, .7, .004)
    for s, x in ((-1, x0), (1, x1)):
        caja('costado', cr, x + s * PARED / 2, (y0 + y1) / 2, .6, PARED, y1 - y0, 1.2, .02); caja('tope-c', tope, x + s * PARED / 2, (y0 + y1) / 2, 1.25, PARED + .1, y1 - y0, .1, .02)
        caja('z', zo, x - s * .012, (y0 + y1) / 2, .35, .024, y1 - y0, .7, .004)
    if not cuidado:   # el revoque caído deja ver el ladrillo
        rs = np.random.RandomState(11); ju = mat('mezcla', 0x8f8069, .95); ladrillos = [mat(f'ladrillo-e{c:x}', c, .9) for c in (0xa5553a, 0x94482f, 0xb0664a)]
        for fx, z, filas in ((.16, 2.1, (3, 5, 6, 4, 3)), (.47, 1.5, (2, 4, 3)), (.80, 2.3, (4, 6, 5, 3)), (.93, 1.2, (3, 2))):
            x = x0 + (x1 - x0) * fx
            for j, n in enumerate(filas):
                corrido = (j % 2) * .12 + rs.uniform(-.06, .06)
                for i in range(n):
                    lx, lz = x + (i - n / 2) * .27 + corrido, z - j * .14
                    caja('junta-l', ju, lx, y1 - .004, lz, .29, .008, .16, 0); caja('ladrillo-p', ladrillos[rs.randint(3)], lx, y1 - .012, lz, .24, .008, .11, .006)


def piso(v, cuidado):
    (x0, x1), (y0, y1) = v['x'], v['y']; n = f't-patio-{int(cuidado)}.png'; dibujo_del_piso(n, cuidado)
    plano('piso', mat('patio', img=n, rug=.6 if cuidado else .85, coat=.12 if cuidado else 0, bump=('ruido', 10, .15, .006)), x0, x1, y0, y1, 0, 3.2)


def casa(v, cuidado):
    """En el fondo, a un costado, la puerta y la ventana de la casa que presta el patio; el resto de la pared queda para el mural."""
    (x0, x1), (_, y1) = v['x'], v['y']; vertical = v['razon'] < 1; x = x0 + (.95 if vertical else 2.6)
    ma = nodo_madera('puerta-casa', (0x24485a, 0x2f5d72, 0x3a718a) if cuidado else (0x3f2414, 0x633c22, 0x7d5232), 'z'); marco = mat('marco-casa', 0xf4efe2 if cuidado else 0xb5a98c, .6)
    caja('marco-pu', marco, x, y1 - .04, 1.02, 1.12, .07, 2.04, .012); caja('puerta', ma, x, y1 - .08, .98, .92, .04, 1.9, .012); cil('picaporte-c', cromo(), (x + .3, y1 - .12, 1.0), .05, .05, 'y')
    vidrio = luz_propia('vidrio-casa', 0xdff1ff, 1.2); vx = x + 1.38
    caja('marco-ve', marco, vx, y1 - .03, 1.5, 1.16, .06, .86, .012); caja('vidrio', vidrio, vx, y1 - .07, 1.5, 1.0, .02, .70, 0); caja('parteluz', marco, vx, y1 - .085, 1.5, .05, .02, .70, .004)
    for sx in (-1, 1): caja('postigo', ma, vx + sx * .76, y1 - .06, 1.5, .34, .04, .86, .012)


def soga_con_ropa(a, b, z=1.75):
    for p in (a, b): cil('poste-soga', mat('poste-c', 0x23282d, .35, .6), (p[0], p[1], z / 2), .045, z + .1)
    a, b = Vector((*a, z)), Vector((*b, z)); tubo('soga-r', [tuple(a), tuple((a + b) / 2 - Vector((0, 0, .14))), tuple(b)], .012, mat('soga', 0x3a2a1c, .8))
    for i, col in enumerate((0x4aa3d6, 0xf4efe2, 0xc8432f, 0xf2c230, 0x3c9460)):
        p = a.lerp(b, .14 + i * .18); ancho_ = .42
        caja('ropa', mat(f'ropa{col:x}', col, .95, sheen=.4), p.x, p.y, p.z - .40, ancho_, .03, .52 if i % 2 else .66, .012)


def frente(v, cuidado):
    """La pared baja con su portón de reja abierto y la vereda."""
    (x0, x1), (y0, _) = v['x'], v['y']; f = v['frente']; y = y0 - PARED / 2; puerta, ancho = 0.0, 2.0
    cr = mat('revoque-p', 0xefe4c8 if cuidado else 0xcbbd9e, .93); tope = mat('tope-p', 0xa9503a, .8); fe = mat('reja', 0x1f3a30 if cuidado else 0x5d4636, .4, .7)
    caja('base-e', mat('canto', 0x3a2a22, .8), (x0 + x1) / 2, y0 - f / 2, -.22, x1 - x0 + 2 * PARED, f, .4, .04)
    plano('vereda', mat('vereda', 0xb3ab9d if cuidado else 0x9a8e7a, .9, bump=('malla', 2.4, .3, .01)), x0 - PARED, x1 + PARED, y0 - f + .5, y0 - PARED, 0)
    plano('calle', mat('asfalto', 0x42464c, .9, bump=('ruido', 40, .5, .006)), x0 - PARED, x1 + PARED, y0 - f, y0 - f + .5, .003)
    for a, b in ((x0 - PARED, puerta - ancho / 2), (puerta + ancho / 2, x1 + PARED)):
        caja('frente', cr, (a + b) / 2, y, .26, b - a, PARED, .52, .012); caja('tope-f2', tope, (a + b) / 2, y, .55, b - a, PARED + .06, .06, .012)
        for x in np.arange(a + .15, b - .05, .22): caja('barrote', fe, x, y, .78, .035, .035, .42, .006)
        caja('baranda', fe, (a + b) / 2, y, 1.0, b - a - .1, .05, .05, .01)
    for s in (-1, 1): caja('pilar', cr, puerta + s * (ancho / 2 + .11), y, .65, .30, .34, 1.3, .02); caja('capitel', tope, puerta + s * (ancho / 2 + .11), y, 1.34, .38, .42, .09, .02)
    hoja = vacio('porton', (puerta - ancho / 2 + .06, y0 + .02, 0), (0, 0, math.radians(72)))
    for x in np.linspace(.05, ancho - .16, 9): caja('barrote', fe, x, 0, .62, .04, .04, 1.06, .006, padre=hoja)
    for z in (.14, 1.12): caja('travesanio', fe, ancho / 2 - .06, 0, z, ancho - .14, .05, .06, .01, padre=hoja)


def cartel_de_entrada(v, nombre, nuevo):
    (x0, _), (y0, _) = v['x'], v['y']; vertical = v['razon'] < 1; n = f't-cartel-{int(nuevo)}.png'; dibujo_del_cartel(n, nombre, nuevo)
    x = -2.9 if vertical else -3.3; y = y0 - 1.25; ancho = 2.9 if vertical else 3.0; alto = ancho * .4; z = .95
    for s in (-1, 1): cil('poste-c', mat('poste-c', 0x23282d, .35, .6), (x + s * ancho * .38, y + .05, z / 2 - .15), .05, z - .2)
    g = vacio('tablero', (x, y, z), (-.6, 0 if nuevo else .07, 0))
    caja('marco-c', mat('marco-c', 0xf2c230 if nuevo else 0x7a5a38, .5), 0, .04, 0, ancho + .1, .06, alto + .1, .03, padre=g)
    c = cartel(f'nombre-{int(nuevo)}', n, 0, -.032, 0, ancho, alto); c.parent = g


def arbol(x, y, radio=1.15):
    """El paraíso del patio."""
    tronco = nodo_madera('tronco', (0x3f2a18, 0x5d4228, 0x7a5a38), 'z')
    tubo('tronco', [(x, y, 0), (x - .08, y, .8), (x + .05, y - .05, 1.6), (x, y - .1, 2.3)], .16, tronco, radios=[1.3, 1, .9, .7])
    rs = np.random.RandomState(9); hojas = [mat(f'copa-a{c:x}', c, .8, bump=('ruido', 14, .9, .05)) for c in (0x3f7d3a, 0x559a46, 0x6fb054)]
    for i in range(46):
        a, q, h = rs.rand() * 6.28, rs.rand() ** .6, rs.uniform(-.45, .5)
        esfera('hojas', hojas[(i % 3)], (x + math.cos(a) * q * radio, y - .1 + math.sin(a) * q * radio * .8, 2.65 + h * (1 - q * .4)), rs.uniform(.22, .42))
    cil('cantero', mat('barro', 0xb5613a, .8), (x, y, .1), .55, .2, bisel=.03); cil('tierra-c', mat('tierra-c', 0x5a3f2a, 1), (x, y, .205), .46, .02)


def parrilla(x, y):
    la = mat('ladrillo-parrilla', 0xa5553a, .9, bump=('ruido', 16, .5, .01)); ho = mat('hollin', 0x1a1512, .9)
    caja('base-pa', la, x, y, .45, 1.5, .8, .9, .03); caja('boca', ho, x, y - .41, .5, 1.0, .03, .45, .01); caja('chimenea', la, x + .35, y + .15, 1.65, .55, .45, 1.5, .03)
    for i in range(9): caja('hierro-pa', mat('hierro', 0x15181c, .35, .7), x - .5 + i * .12, y - .1, .93, .03, .55, .03, .006)


def toldo(x, y, ancho):
    """El toldo rayado contra el paredón, sobre la merienda."""
    for i in range(int(ancho / .35)):
        o = caja('lona', mat(f'lona{i % 2}', 0xf2e3c2 if i % 2 else 0xc8432f, .8), x - ancho / 2 + .175 + i * .35, y - .42, 2.22, .34, .9, .05, .012); o.rotation_euler = (.42, 0, 0)


def banderines(a, b, z=2.2, colgado=.22, hacia=0.0):
    """Una soga con triángulos de colores entre dos puntos."""
    a, b = Vector((*a, z)), Vector((*b, z)); n = max(2, int((b - a).length / .38)); medio = (a + b) / 2 - Vector((0, 0, colgado))
    punto = lambda t: a * (1 - t) ** 2 + medio * 2 * t * (1 - t) + b * t ** 2
    tubo('soga', [tuple(punto(t)) for t in np.linspace(0, 1, 9)], .012, mat('soga', 0x3a2a1c, .8))
    colores = (ROJO, AMARILLO, CELESTE, VERDE, NARANJA, 0xf4efe2)
    for i in range(n):
        p, q = punto((i + .15) / n), punto((i + .85) / n); m = (p + q) / 2 + Vector((hacia, 0, -.34))
        objeto('banderin', [tuple(p), tuple(q), tuple(m)], [(0, 1, 2)], mat(f'band{colores[i % 6]:x}', colores[i % 6], .8), suave=False)


def guirnalda_de_luces(a, b, z=2.5):
    a, b = Vector((*a, z)), Vector((*b, z)); medio = (a + b) / 2 - Vector((0, 0, .3)); punto = lambda t: a * (1 - t) ** 2 + medio * 2 * t * (1 - t) + b * t ** 2
    tubo('cable-g', [tuple(punto(t)) for t in np.linspace(0, 1, 9)], .01, mat('cable', 0x14181d, .6))
    lu = luz_propia('foquito', 0xffd27a, 5.0)
    for i in range(1, int((b - a).length / .55)): esfera('foquito', lu, tuple(punto(i * .55 / (b - a).length) - Vector((0, 0, .07))), .065)


def rayuela(x, y):
    """Pintada con tiza de colores."""
    for k, (dx, dy) in enumerate(((0, 0), (0, .5), (0, 1.0), (-.25, 1.5), (.25, 1.5), (0, 2.0), (-.25, 2.5), (.25, 2.5))):
        c = (ROJO, AMARILLO, CELESTE, VERDE)[k % 4]; m = mat(f'tiza{c:x}', c, .9)
        for ox, oy, w, h in ((0, .23, .48, .04), (0, -.23, .48, .04), (.23, 0, .04, .48), (-.23, 0, .04, .48)): caja('raya-t', m, x + dx + ox, y + dy + oy, .008, w, h, .006, 0)


def merienda_larga(x, y, largo=2.4):
    """La mesa de la merienda: mantel, facturas, termo, jarra y vasos."""
    caja('mantel', mat('mantel', 0xf4efe2, .8), x, y, .66, largo, .85, .06, .02)
    for i in range(int(largo / .2)): caja('cuadro-m', mat('cuadro-m', 0xc8432f, .8), x - largo / 2 + .1 + i * .2, y, .694, .09, .85, .004, 0)
    for a in (-1, 1):
        for c in (-1, 1): caja('pata-mm', mat('pata-e', 0x3a2a1c, .6), x + a * (largo / 2 - .12), y + c * .32, .32, .07, .07, .64, .01)
    merienda(x - largo * .22, y, .69, 3); merienda(x + largo * .2, y, .69, 5)
    cil('jarra', mat('jarra', 0xf28c28, .2, coat=.6), (x + largo * .02, y - .1, .84), .11, .3, bisel=.02)
    for i in range(7): cil('vaso', mat('vaso', 0xe9f4f8, .1, coat=.8), (x - largo * .42 + i * largo * .13, y - .3, .75), .045, .12)


def red_de_entrecasa(x, y):
    """Recién abierta: la segunda «mesa» son dos mesas de cocina juntas, con un palo de escoba de red."""
    ma = nodo_madera('cocina', CLARO, 'x'); pa = mat('pata-e', 0x3a2a1c, .6)
    for s in (-1, 1):
        caja('mesa-co', ma, x + s * .62, y, .72, 1.18, .82, .06, .015)
        for a in (-1, 1):
            for c in (-1, 1): caja('pata-co', pa, x + s * .62 + a * .5, y + c * .32, .35, .07, .07, .7, .01)
    tubo('palo', [(x, y - .55, .86), (x, y + .55, .86)], .022, mat('palo-e', 0xe0a43c, .5))
    for s in (-1, 1): cil('taco', mat('taco', 0x2b6fb0, .4), (x, y + s * .36, .80), .07, .1)


# ---------- la gente ----------
def chico(x, y, giro, i, manos='paleta', **mas):
    remera, vivo = REMERAS[i % len(REMERAS)]
    pedido = dict(remera=remera, vivo=vivo, edad='chico', sexo='f' if i % 2 else 'm', short=('1b2f52', '3b4652', '7a1f3d')[i % 3], manos=manos); pedido.update(mas)
    return gente.parado(x, y, giro, semilla=300 + i, **pedido)


def sentado(x, y, giro, i, **mas):
    remera, vivo = REMERAS[(i + 4) % len(REMERAS)]
    pedido = dict(remera=remera, vivo=vivo, edad='chico', sexo='f' if i % 2 else 'm'); pedido.update(mas)
    return gente.sentado_en(x, y, giro, semilla=400 + i, **pedido)


def profe(x, y, giro):
    gente.parado(x, y, giro, semilla=12, edad='adulto', sexo='f', manos='silbato', largo=True, remera='0f4c57', vivo='f2c230', short='1b2f52')


def adulto(x, y, giro, i, sexo='f', **mas):
    remera, vivo = REMERAS[(i + 2) % len(REMERAS)]
    pedido = dict(remera=remera, vivo=vivo, edad='adulto', sexo=sexo, manos='libres', largo=True); pedido.update(mas)
    return gente.parado(x, y, giro, semilla=500 + i, **pedido)


def jugando(x, y, i):
    """Dos chicos en las puntas de una mesa."""
    chico(x - 1.78, y + .14, DERECHA, i); chico(x + 1.78, y - .14, IZQUIERDA, i + 1)


def fila(x, y, paso, i, cuantos, giro):
    """Los que esperan su turno, uno atrás del otro."""
    for k in range(cuantos): chico(x + paso[0] * k, y + paso[1] * k, giro, i + k, 'paleta' if k == 0 else 'libres')


# ---------- las dos etapas ----------
def recien_abierta(v):
    (x0, x1), (y0, y1) = v['x'], v['y']; vertical = v['razon'] < 1; (mx, my), (cx, cy) = v['mesas'][0], v['mesas'][1]
    piso(v, False); paredon(v, False); casa(v, False); frente(v, False); cartel_de_entrada(v, 'Escuelita de Dana', False)
    mesa(mx, my, gastada=True, paletas=False)
    if vertical: ex, ey = cx, cy - .4
    else: ex, ey = cx + .2, cy
    red_de_entrecasa(ex, ey)
    jugando(mx, my, 0); profe(mx - (2.3 if vertical else 1.2), my + (1.9 if vertical else 2.0), DERECHA if vertical else ADELANTE)
    balde_de_pelotas(mx - (1.9 if vertical else .2), my + (1.6 if vertical else 1.9))
    chico(ex - 1.7, ey + .1, DERECHA, 2); chico(ex + 1.7, ey - .1, IZQUIERDA, 3)
    bx, by = (x1 - 1.3, my + 2.0) if vertical else (x1 - 2.2, 1.2)
    banco(bx, by, 2.0, 0, True); sentado(bx - .4, by, ADELANTE, 4, asiento=.46); maceta(bx + 1.0, by + .1, .7)
    arbol(x1 - 1.35, y1 - 1.25, 1.0 if vertical else 1.15)
    caja_de_carton(x0 + .7, y1 - 1.9, 0, .9, .7, .55, 1.4); caja_de_carton(x0 + .55, y1 - 1.1, 0, .6, .6, .45, -.3); caja_de_carton(x0 + .7, y1 - 1.9, .56, .6, .5, .4, 1.7)
    silla(x0 + .7, y1 - 3.0, .5, 0x8a7a66); silla(x0 + 1.4, y1 - 3.4, -.4, 0x8a7a66)
    soga_con_ropa((x0 + .25, y0 + 4.2), (x0 + (3.3 if vertical else 5.0), y0 + 4.2))
    maceta(x1 - .6, y0 + .7, .8); maceta(x1 - 1.25, y0 + .55, .55); perro(x1 - 2.0 if vertical else 2.5, y0 + 1.4, -.4); balde_de_pelotas(x0 + 1.0, y0 + 2.0, lleno=False)
    bicicleta(2.9 if vertical else 3.6, y0 - .75, 0)
    for i in range(16):
        rs = np.random.RandomState(40 + i); lado = rs.randint(3)
        x, y = (x0 + rs.uniform(.1, .35), rs.uniform(y0 + .3, y1)) if lado == 0 else (x1 - rs.uniform(.1, .35), rs.uniform(y0 + .3, y1)) if lado == 1 else (rs.uniform(x0, x1), y1 - rs.uniform(.1, .35))
        yuyos(x, y, i)
    pelotas_sueltas(mx, my - .2, 14, 2.6, 1.6, 5)


def cancha_pintada(v):
    """Con el barrio adentro, pintaron la cancha en el piso."""
    xs = [m[0] for m in v['mesas']]; ys = [m[1] for m in v['mesas']]; vertical = v['razon'] < 1
    ax, ay = (max(xs) - min(xs)) + (8.4 if vertical else 5.4), (max(ys) - min(ys)) + (2.9 if vertical else 4.2); cx, cy = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2
    caja('borde-cancha', mat('borde-cancha', 0xf4efe2, .6), cx, cy, .004, ax + .24, ay + .24, .006, 0)
    caja('cancha', mat('cancha-azul', 0x2f6f9e, .55, coat=.15, bump=('ruido', 14, .12, .005)), cx, cy, .008, ax, ay, .006, 0)


def ronda(x, y, i):
    """Los más chicos, en ronda alrededor de los conos."""
    for k, (dx, dy) in enumerate(((0, .9), (.85, .3), (.55, -.75), (-.55, -.75), (-.85, .3))):
        chico(x + dx * 1.2, y + dy * 1.15, math.atan2(-dx, dy), i + k, 'paleta'); cono_de_marcar(x + dx * .45, y + dy * .45, (AMARILLO, NARANJA)[k % 2])


def merienda_servida(x, y, i):
    merienda_larga(x, y, 2.6)
    for k, dx in enumerate((-.8, 0, .8)): chico(x + dx, y - .85, ATRAS, i + k, 'libres')
    adulto(x - 1.6, y + .1, DERECHA, 1)


def los_del_banco(x, y, i):
    banco(x, y, 2.8, 0)
    for k, dx in enumerate((-.9, 0, .9)): sentado(x + dx, y, ADELANTE, i + k, asiento=.46)


def llena(v):
    (x0, x1), (y0, y1) = v['x'], v['y']; vertical = v['razon'] < 1
    piso(v, True); cancha_pintada(v); paredon(v, True); casa(v, True); frente(v, True); cartel_de_entrada(v, 'Escuelita de Dana', True)
    dibujo_del_mural('t-mural.png')
    if vertical: cartel('mural', 't-mural.png', 1.05, y1 - .14, 1.62, 4.7, 1.01)
    else: cartel('mural', 't-mural.png', .6, y1 - .14, 1.65, 9.6, 2.06)
    mesas = v['mesas']
    for k, (x, y) in enumerate(mesas): mesa(x, y, paletas=False); jugando(x, y, 2 * k)
    i = 6
    if vertical:
        for k, (x, y) in enumerate(mesas):   # la fila de cada mesa, a lo ancho para que ninguno tape al otro
            lado = -1 if k % 2 else 1; fila(x + lado * 2.65, y + .1, (lado * .78, 0), i, 3, IZQUIERDA if lado > 0 else DERECHA); i += 3
            chico(x - lado * 3.45, y - 1.0, ATRAS if lado > 0 else ADELANTE, i, 'libres'); i += 1
        profe(-2.6, 1.85, DERECHA); balde_de_pelotas(-1.95, 1.9)
        merienda_servida(-2.1, y1 - 2.0, i); i += 3
        los_del_banco(2.55, y1 - 2.0, i); i += 3
        arbol(x1 - .5, y1 - .95, .58)
        ronda(-2.4, -6.45, i); i += 5
        rayuela(2.6, -8.0); chico(2.6, -5.9, ADELANTE, i, 'libres'); chico(3.6, -7.7, IZQUIERDA, i + 1, 'libres'); chico(1.6, -7.1, DERECHA, i + 2, 'libres'); i += 3
        maceta(x0 + .45, -8.25); maceta(x1 - .45, -8.25); maceta(x1 - .45, -5.2, .85)
    else:
        for k, (x, y) in enumerate(mesas): fila(x - 1.0, y + 1.6, (.95, 0), i, 3, ADELANTE); i += 3
        profe(-2.7, -2.3, ADELANTE); balde_de_pelotas(-2.15, -2.05)
        merienda_servida(-7.6, y1 - 2.1, i); i += 3
        los_del_banco(7.0, y1 - 2.1, i); i += 3
        arbol(x1 - .9, y1 - 1.1, .85)
        ronda(-8.4, -2.9, i); i += 5
        rayuela(8.6, -3.9); chico(8.6, -.95, ADELANTE, i, 'libres'); chico(9.6, -3.4, IZQUIERDA, i + 1, 'libres'); chico(7.6, -2.9, DERECHA, i + 2, 'libres'); i += 3
        maceta(x0 + .5, y0 + .45); maceta(x1 - .5, y0 + .45); maceta(-2.6, y0 + .4, .85); maceta(2.6, y0 + .4, .85)
    # los padres en la vereda y los que llegan
    chico(.25, y0 - 1.0, ATRAS, i, 'libres'); adulto(-.55, y0 - 1.1, ATRAS, 3); chico(1.5, y0 - 1.35, ATRAS, i + 1, 'libres')
    adulto(2.35, y0 - 1.15, ATRAS, 4, 'm'); adulto(3.2, y0 - 1.3, -2.6, 5); adulto(3.95 if vertical else 4.2, y0 - 1.05, 2.7, 6, edad='mayor')
    # lo de la fiesta
    for s, x in ((1, x0), (-1, x1)):
        banderines((x, y1 - .1), (x, y0 + 8.6), 1.95, hacia=s * .3); banderines((x, y0 + 8.6), (x, y0 + .2), 1.95, hacia=s * .3)
        guirnalda_de_luces((x + s * .12, y1 - .2), (x + s * .12, y0 + 8.6), 2.25); guirnalda_de_luces((x + s * .12, y0 + 8.6), (x + s * .12, y0 + .3), 2.25)
    banderines((x0, y1 - .18), (0, y1 - .18), 2.66, .15); banderines((0, y1 - .18), (x1, y1 - .18), 2.66, .15)
    balde_de_pelotas(x1 - .6, mesas[0][1] + 2.0)
    pelotas_sueltas(mesas[0][0], mesas[0][1], 26, 3.4 if vertical else 7.0, 3.0, 7)


def dibujar(vista, etapa, ancho, muestras):
    v = VISTAS[vista]; alto = round(ancho / v['razon']); s = bpy.context.scene; s.render.resolution_x, s.render.resolution_y = ancho, alto
    gente.preparar()
    (recien_abierta if etapa == 'abierta' else llena)(v)
    S.camara_que_lo_encuadra(v, v['frente'], lejos=2.8); S.encender(v, True)
    for o in list(s.objects):
        if o.name.startswith('bola') and o.location.z < -40: o.hide_render = True
    sacar(f'patio-{vista}-{etapa}.png', ancho, alto, muestras)


if __name__ == '__main__':
    vista, etapa, ancho, muestras = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); limpiar(); dibujar(vista, etapa, ancho, muestras)
