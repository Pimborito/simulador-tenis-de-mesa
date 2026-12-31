"""El salón del club propio visto desde arriba, como una maqueta: el piso, las tres paredes, las mesas y, contra el fondo y a los costados, el lugar fijo de cada mejora.

    python3 salon.py <pc|celular> <inicial|mejorado> <ancho> <muestras>     → salon-<vista>-<estado>.png (transparente alrededor)

Se corre desde una carpeta armada con `bash preparar.sh <carpeta>`. Coordenadas de Blender: x a la derecha, y hacia el fondo, z hacia arriba.
"""
import sys, os, math
import numpy as np
from PIL import Image, ImageDraw
from taller import *
from escena import nodo_madera
from paleta import pelota

CLARO, MEDIO = (0x80512f, 0xb27c4e, 0xcd9d6e), (0x5c361f, 0x85552f, 0xa0714a)
BORDO, MOSTAZA, PETROLEO, CREMA = 0x7a1f3d, 0xe0a43c, 0x2b5a6b, 0xf3e7cd
ALTO = 3.0

# Cada vista es el mismo salón acomodado para su forma: dónde van las paredes, las mesas y el lugar de cada mejora.
VISTAS = {
    'pc': dict(
        x=(-13.2, 13.2), y=(-7.2, 7.4), razon=16 / 9, altura=50, fov=17,
        mesas=dict(columnas=(-6.4, -2.3, 1.8, 5.9), filas=(1.75, -.75, -3.25, -5.75)),
        vestuario=(-13.2, -8.4, 3.9, 7.4), video=(-8.4, -3.3, 3.9, 7.4), cantina=(-3.3, 2.7, 3.9, 7.4), visitantes=(2.7, 8.2, 3.9, 7.4), kine=(8.2, 13.2, 3.9, 7.4),
        gimnasio=(-13.2, -8.9, -7.2, 2.7), lanzabolas=(8.7, 13.2, -7.2, 2.7),
    ),
    'celular': dict(
        x=(-6.0, 6.0), y=(-14.0, 12.4), razon=393 / 760, altura=57, fov=16,
        mesas=dict(columnas=(-4.38, -1.46, 1.46, 4.38), filas=(3.1, -.55, -4.2, -7.85), vertical=True),
        vestuario=(-6.0, -1.8, 9.0, 12.4), cantina=(-1.8, 6.0, 9.0, 12.4), video=(-6.0, -1.8, 5.5, 9.0), visitantes=(-1.8, 2.3, 5.5, 9.0), kine=(2.3, 6.0, 5.5, 9.0),
        gimnasio=(-6.0, 0, -14.0, -10.2), lanzabolas=(0, 6.0, -14.0, -10.2),
    ),
}


# ---------- dibujos de los pisos ----------
def piso_de_baldosas(n='t-granito.png'):
    """El mosaico granítico de los clubes: cada baldosa mide 40 cm."""
    N, q = 2048, 128; rs = np.random.RandomState(3); im = Image.new('RGB', (N, N), '#8f8673'); d = ImageDraw.Draw(im)
    for i in range(N // q):
        for j in range(N // q):
            f = rs.uniform(.93, 1.04); d.rectangle((i * q + 2, j * q + 2, i * q + q - 3, j * q + q - 3), fill=tuple(int(min(255, c * f)) for c in (205, 191, 162)))
    colores = ('#b8a88a', '#8f7f69', '#efe4ca', '#a7674a', '#6f6a62')
    for _ in range(26000):
        x, y, r = rs.rand() * N, rs.rand() * N, rs.uniform(1.2, 3.4); d.ellipse((x - r, y - r * .7, x + r, y + r * .7), fill=colores[rs.randint(5)])
    for _ in range(70):  # el desgaste de años: manchas más oscuras
        x, y, r = rs.rand() * N, rs.rand() * N, rs.uniform(20, 90); capa = Image.new('L', (N, N), 0); ImageDraw.Draw(capa).ellipse((x - r, y - r, x + r, y + r), fill=int(rs.uniform(18, 40))); im.paste((96, 82, 62), (0, 0), capa)
    im.save(n)


def piso_deportivo(n='t-deportivo.png', color=(169, 68, 52)):
    """El piso de goma de competencia: parejo, con el grano apenas."""
    rs = np.random.RandomState(5); base = np.ones((1024, 1024, 3)) * np.array(color); grano = rs.normal(0, 5, (1024, 1024, 1))
    Image.fromarray(np.clip(base + grano, 0, 255).astype(np.uint8)).save(n)


def plano(nombre, m, x0, x1, y0, y1, z=0, escala=1.0):
    """Un rectángulo horizontal con la textura repetida: `escala`, cuántos metros cubre la imagen."""
    v = [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)]; uv = [(x / escala, y / escala) for x, y, _ in v]
    return objeto(nombre, v, [(0, 1, 2, 3)], m, uv, suave=False)


def luz_propia(nombre, color, fuerza):
    m = mat(nombre, 0x101010, .4); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = lin(color); b.inputs['Emission Strength'].default_value = fuerza; return m


# ---------- las paredes ----------
def paredes(v, nuevo):
    (x0, x1), (y0, y1) = v['x'], v['y']; e = .24
    cr = mat('revoque', CREMA if nuevo else 0xd8ccb0, .92, bump=('ruido', 9, .25, .01)); zo = mat('zocalo', PETROLEO if nuevo else 0x5d7479, .5, coat=.2, bump=('ruido', 9, .2, .008)); gu = mat('guarda', MOSTAZA if nuevo else 0xb59a66, .6)
    caja('base', mat('canto', 0x3a2a22, .8), (x0 + x1) / 2, (y0 + y1) / 2, -.22, x1 - x0 + 2 * e, y1 - y0 + 2 * e, .4, .04)
    caja('pared', cr, (x0 + x1) / 2, y1 + e / 2, ALTO / 2, x1 - x0 + 2 * e, e, ALTO, .02)
    caja('z', zo, (x0 + x1) / 2, y1 - .012, .6, x1 - x0, .024, 1.2, .004); caja('g', gu, (x0 + x1) / 2, y1 - .02, 1.24, x1 - x0, .032, .08, .004)
    for s, x in ((-1, x0), (1, x1)):
        caja('pared', cr, x + s * e / 2, (y0 + y1) / 2, ALTO / 2, e, y1 - y0, ALTO, .02)
        caja('z', zo, x - s * .012, (y0 + y1) / 2, .6, .024, y1 - y0, 1.2, .004); caja('g', gu, x - s * .02, (y0 + y1) / 2, 1.24, .032, y1 - y0, .08, .004)
    if not nuevo:  # el revoque que se cayó y deja ver el ladrillo, y alguna rajadura
        rs = np.random.RandomState(11); ra = mat('rajadura', 0x6a5b48, .9); ju = mat('mezcla', 0x8f8069, .95)
        ladrillos = [mat(f'ladrillo-v{c:x}', c, .9) for c in (0xa5553a, 0x94482f, 0xb0664a)]
        for x, z, filas in ((x0 + (x1 - x0) * .52, 2.82, (3, 5, 4, 2)), (x1 - 1.9, 1.95, (2, 3, 4)), (x0 + 1.3, 2.05, (3, 2))):
            for j, n in enumerate(filas):
                corrido = (j % 2) * .12 + rs.uniform(-.06, .06)
                for i in range(n):
                    lx, lz = x + (i - n / 2) * .25 + corrido, z - j * .13
                    caja('junta-l', ju, lx, y1 - .004, lz, .27, .008, .15, 0); caja('ladrillo-p', ladrillos[rs.randint(3)], lx, y1 - .012, lz, .22, .008, .10, .006)
        for x in (x0 + (x1 - x0) * .38, x0 + (x1 - x0) * .87):
            px, pz = x, 2.96
            for k in range(6):
                nx, nz = px + rs.uniform(.05, .2) * (1 if k % 2 else -1) + .05, pz - rs.uniform(.2, .34)
                o = caja('raja', ra, (px + nx) / 2, y1 - .016, (pz + nz) / 2, .024 - k * .003, .004, math.hypot(nx - px, nz - pz), 0); o.rotation_euler = (0, math.atan2(nx - px, nz - pz), 0); px, pz = nx, nz


def ventanas_altas(v, x, y, ancho):
    vidrio = luz_propia('vidrio-alto', 0xdff1ff, 1.4); marco = mat('marco-v', 0x9aa8ab, .4, .4)
    caja('m', marco, x, y - .03, 2.25, ancho + .12, .05, .82, .012); caja('v', vidrio, x, y - .06, 2.25, ancho, .02, .70, 0); caja('p', marco, x, y - .075, 2.25, .05, .02, .70, .004)


def tabique(x0, x1, y0, y1, alto=1.05):
    """Las paredes bajas entre un ambiente y otro: se ve adentro desde arriba."""
    m = mat('tabique', 0xe9dcbd, .85); t = nodo_madera('tope', MEDIO, 'y' if x1 - x0 < y1 - y0 else 'x')
    caja('t', m, (x0 + x1) / 2, (y0 + y1) / 2, alto / 2, max(.14, x1 - x0), max(.14, y1 - y0), alto, .012)
    caja('tt', t, (x0 + x1) / 2, (y0 + y1) / 2, alto + .03, max(.2, x1 - x0), max(.2, y1 - y0), .06, .012)


# ---------- las mesas ----------
_balon = []


def bola(x, y, z, r=.075):
    """Las pelotas son copias de una sola, así el archivo no crece."""
    if not _balon:
        pelota((0, 0, -50), 1.0); _balon.append(bpy.context.object)
    o = bpy.data.objects.new('bola', _balon[0].data); o.location = (x, y, z); o.scale = (r,) * 3; o.rotation_euler = (x * 3, y * 2, x + y); bpy.context.scene.collection.objects.link(o)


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


# ---------- muebles chicos ----------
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


# ---------- las mejoras ----------
def vestuario(x0, x1, y0, y1):
    plano('azulejo', mat('azulejo', 0xbfd8d6, .25, coat=.4), x0, x1, y0, y1, .012)
    for x in np.arange(x0, x1, .45): caja('junta', mat('junta', 0x8fb0b0, .8), x, (y0 + y1) / 2, .016, .012, y1 - y0, .004, 0)
    for y in np.arange(y0, y1, .45): caja('junta', mat('junta', 0x8fb0b0, .8), (x0 + x1) / 2, y, .016, x1 - x0, .012, .004, 0)
    lo = mat('locker', PETROLEO, .4, .3, coat=.3); la = mat('laton-l', MOSTAZA, .3, 1); ancho = .46; n = int((x1 - x0 - 1.6) / ancho)
    for i in range(n):
        x = x0 + .2 + ancho * (i + .5); caja('l', lo, x, y1 - .33, .95, ancho - .035, .50, 1.9, .02); caja('manija', la, x + .13, y1 - .60, 1.02, .03, .03, .14, .006)
        for k in range(3): caja('rejilla', mat('rej', 0x14323d, .6), x, y1 - .585, 1.66 - k * .07, .24, .012, .022, 0)
    d = x1 - .75   # la ducha
    caja('plato', mat('plato', 0xf4f6f4, .2, coat=.5), d, y1 - .75, .05, 1.15, 1.25, .10, .03); tubo('cano', [(d, y1 - .03, .2), (d, y1 - .05, 2.15), (d, y1 - .38, 2.22)], .022, mat('cromo', 0xc9ced3, .2, 1)); cil('flor', mat('cromo', 0xc9ced3, .2, 1), (d, y1 - .42, 2.19), .09, .05)
    caja('mampara', mat('mampara', 0xbfe6ee, .05, Alpha=.3), d - .62, y1 - .75, .9, .04, 1.25, 1.7, .006)
    banco((x0 + x1) / 2 - .5, y0 + 1.25, min(2.4, x1 - x0 - 2.0))
    for x, c in (((x0 + x1) / 2 - 1.1, 0xf4efe2), ((x0 + x1) / 2 + .1, MOSTAZA)): caja('toalla', mat(f'toalla{c:x}', c, .95, sheen=.5), x, y0 + 1.25, .52, .34, .42, .07, .03)
    cil('bolso', mat('bolso', BORDO, .7), ((x0 + x1) / 2 + .55, y0 + .6, .19), .19, .72, 'x', bisel=.08)


def cantina(x0, x1, y0, y1):
    plano('damero', mat('damero-c', 0xf1e6ca, .5), x0, x1, y0, y1, .012); q = .5
    for i in range(int((x1 - x0) / q)):
        for j in range(int((y1 - y0) / q)):
            if (i + j) % 2: plano('cuadro', mat('damero-o', 0x9a4a2e, .5), x0 + i * q, x0 + (i + 1) * q, y0 + j * q, y0 + (j + 1) * q, .016)
    cx = (x0 + x1) / 2; an = x1 - x0 - 1.6; fr = nodo_madera('mostrador', MEDIO, 'z', .4, .3)
    caja('frente', fr, cx - .4, y0 + 1.35, .52, an, .55, 1.04, .02); caja('tapa', mat('marmol', 0xf1eee6, .2, coat=.5), cx - .4, y0 + 1.33, 1.08, an + .16, .72, .08, .02)
    for i in range(int(an / .32)): caja('liston', nodo_madera('liston', CLARO, 'z'), cx - .4 - an / 2 + .16 + i * .32, y0 + 1.06, .52, .22, .03, .86, .008)
    for i in range(3):
        x = cx - .4 - an / 3 + i * an / 3; cil('asiento', mat('cuerina', 0xb3362c, .35, coat=.4), (x, y0 + .55, .78), .20, .09, bisel=.03); cil('caño', mat('cromo', 0xc9ced3, .2, 1), (x, y0 + .55, .39), .032, .76); cil('pie', mat('cromo', 0xc9ced3, .2, 1), (x, y0 + .55, .02), .19, .03)
    hx = x1 - .55   # la heladera de bebidas
    caja('heladera', mat('heladera', 0xf3f5f4, .25, coat=.5), hx, y1 - .42, 1.0, .80, .68, 2.0, .05); caja('puerta', mat('vidrio-h', 0x123038, .08, coat=1), hx, y1 - .77, .98, .66, .02, 1.66, .01)
    rs = np.random.RandomState(8); bebidas = [mat(f'beb{c:x}', c, .25, coat=.5) for c in (0xd8382e, MOSTAZA, 0x2f8a5b, 0x2b6fb0, 0xf4efe2)]
    for k in range(4):
        caja('estante-h', mat('cromo', 0xc9ced3, .2, 1), hx, y1 - .79, .34 + k * .40, .62, .02, .025, .004)
        for i in range(5): cil('lata', bebidas[rs.randint(5)], (hx - .24 + i * .12, y1 - .80, .47 + k * .40), .045, .22)
    ma = nodo_madera('estante-c', CLARO, 'x')
    for z in (1.45, 1.95):
        caja('estante', ma, cx - .7, y1 - .17, z, an - .9, .28, .05, .01)
        for i in range(int((an - 1.0) / .24)): cil('botella', bebidas[rs.randint(5)], (cx - .7 - (an - .9) / 2 + .2 + i * .24, y1 - .17, z + .16), .065, .26, bisel=.025)
    caja('cafetera', mat('cafetera', 0xc9ced3, .18, 1), cx - .4 - an / 2 + .45, y0 + 1.33, 1.34, .55, .40, .44, .05)
    for i in range(3): cil('vaso', mat('vaso', 0xf6f4ee, .3), (cx - .2 + i * .16, y0 + 1.15, 1.18), .045, .10, r2=.055)


def video(x0, x1, y0, y1, contra_pared=True):
    caja('alfombra', mat('alfombra-v', 0x2e3f6e, 1, sheen=.6, bump=('ruido', 120, .7, .01)), (x0 + x1) / 2, (y0 + y1) / 2, .012, x1 - x0 - .2, y1 - y0 - .2, .02, .006)
    cx = (x0 + x1) / 2; an = min(2.9, x1 - x0 - 1.0)
    z, al, fy = (1.82, 1.48, y1 - .06) if contra_pared else (1.02, 1.0, y1 - .55)
    negro = mat('negro', 0x10151b, .3, .2)
    caja('marco', negro, cx, fy, z, an + .14, .07, al + .14, .02); caja('pantalla', luz_propia('pantalla', 0x1f6d55, 1.0), cx, fy - .045, z, an, .02, al, 0)
    if not contra_pared:
        for s2 in (-1, 1): caja('pie-tv', negro, cx + s2 * an * .32, fy, .26, .07, .07, .52, .01); caja('base-tv', negro, cx + s2 * an * .32, fy, .03, .12, .60, .06, .02)
    bl = luz_propia('jugada', 0xf4f7f2, 1.6); k = al / 1.48
    caja('l', bl, cx, fy - .06, z, an * .78, .006, .016, 0); caja('l', bl, cx, fy - .06, z, .02, .006, al * .74, 0)
    for dx, dz in ((-.34, .30), (.26, -.28), (.36, .34)): cil('punto', luz_propia('punto', MOSTAZA, 2.0), (cx + dx * an, fy - .065, z + dz * k), .075, .01, 'y')
    tubo('flecha', [(cx - .30 * an, fy - .07, z + .26 * k), (cx, fy - .07, z + .48 * k), (cx + .24 * an, fy - .07, z - .24 * k)], .016, bl)
    for j, y in enumerate((y0 + 1.45, y0 + .65)):
        for i in range(3): silla(cx - .8 + i * .8 + j * .18, y, 0, PETROLEO if j else BORDO)


def sofa(x, y, ancho, color=0xb85c33):
    cu = mat(f'sofa{color:x}', color, .65, sheen=.4, bump=('ruido', 70, .25, .004))
    caja('base', cu, x, y, .26, ancho, .82, .30, .08, 6); caja('respaldo', cu, x, y + .36, .66, ancho, .22, .62, .09, 6)
    for s in (-1, 1): caja('brazo', cu, x + s * (ancho / 2 - .10), y, .52, .22, .84, .34, .09, 6)
    n = 3 if ancho > 1.9 else 2
    for i in range(n): caja('almohadon', cu, x - ancho / 2 + .22 + (ancho - .44) / n * (i + .5), y - .06, .46, (ancho - .44) / n - .03, .60, .14, .06, 6)


def visitantes(x0, x1, y0, y1):
    plano('tablas-v', nodo_madera('piso-v', CLARO, 'x'), x0, x1, y0, y1, .012)
    cx = (x0 + x1) / 2
    caja('alfombrin', mat('alfombrin', 0x35685c, 1, sheen=.5, bump=('ruido', 120, .8, .01)), cx, y0 + 1.5, .02, min(3.0, x1 - x0 - 1.0), 1.9, .02, .006)
    sofa(cx, y1 - .65, min(2.6, x1 - x0 - 1.2)); caja('mesita', nodo_madera('mesita', MEDIO, 'x'), cx, y0 + 1.45, .40, 1.0, .55, .07, .02)
    for s in (-1, 1): caja('p', mat('pata-m', 0x23282d, .4, .6), cx + s * .42, y0 + 1.45, .19, .05, .44, .38, .01)
    maceta(x1 - .5, y1 - .5); maceta(x0 + .45, y0 + .55, .75)


def en_obra(x0, x1, y0, y1):
    """Lo que se ve mientras se construye: el contrapiso, el andamio, las bolsas, la escalera, los conos y la cinta."""
    plano('contrapiso', mat('contrapiso', 0x8f8a80, .95, bump=('ruido', 6, .6, .03)), x0, x1, y0, y1, .012)
    ca = mat('andamio', 0xd9a21f, .35, .8); ma = nodo_madera('tablon', CLARO, 'x'); cx = (x0 + x1) / 2; a, b = x0 + .45, min(x1 - .45, x0 + 2.7)
    for x in (a, b):
        for y in (y1 - .9, y1 - .2): cil('parante', ca, (x, y, .85), .035, 1.7, seg=12)
        for z in (.35, .9, 1.45): cil('trav', ca, (x, y1 - .55, z), .025, .7, 'y', seg=12)
    for z in (.92, 1.5):
        for k in (-.78, -.55, -.32): caja('tablon', ma, (a + b) / 2, y1 + k, z, b - a + .25, .20, .05, .01)
    tubo('diag', [(a, y1 - .9, .2), (b, y1 - .9, 1.35)], .02, ca)
    caja('balde-p', mat('balde-p', 0xf4f6f4, .35), a + .5, y1 - .55, 1.10, .28, .28, .30, .05); cil('pintura', mat('pintura-o', PETROLEO, .2, coat=.6), (a + .5, y1 - .55, 1.26), .12, .02)
    bo = mat('bolsa', 0xcfc3a8, .9, bump=('ruido', 16, .5, .02))
    for i, (dx, dz) in enumerate(((0, .1), (.58, .1), (.28, .28))): caja('bolsa', bo, x1 - 1.35 + dx, y0 + 1.35, dz, .55, .36, .18, .08, 6).rotation_euler = (0, 0, i * .14 - .1)
    for k in range(6):
        cil('ladrillo', mat('ladrillo', 0xb5503a, .85), (x0 + .7 + (k % 3) * .34 + (k // 3) * .17, y0 + 1.6, .07 + (k // 3) * .11), .01, .01); caja('lad', mat('ladrillo', 0xb5503a, .85), x0 + .7 + (k % 3) * .34 + (k // 3) * .17, y0 + 1.6, .07 + (k // 3) * .11, .30, .15, .10, .008)
    es = mat('escalera', 0xc9ced3, .25, .9); ex, ey = x1 - .75, y1 - .75
    for s2 in (-1, 1):
        for lado in (-1, 1): tubo('larguero', [(ex + s2 * .24, ey + lado * .42, .02), (ex + s2 * .18, ey, 1.75)], .028, es)
    for k in range(5):
        t = (k + .6) / 6; cil('peldaño', es, (ex, ey - .42 * (1 - t), .02 + 1.73 * t), .024, .46 - .10 * t, 'x', seg=12)
    caja('tapa-esc', es, ex, ey, 1.76, .44, .22, .04, .01)
    na = mat('cono', 0xf26a1b, .5); bl = mat('cono-b', 0xf6f4ee, .5); n = max(3, int((x1 - x0) / 1.4))
    xs = [x0 + .35 + (x1 - x0 - .7) * i / (n - 1) for i in range(n)]
    for x in xs:
        caja('pie-c', na, x, y0 + .22, .03, .36, .36, .06, .012); cil('cono', na, (x, y0 + .22, .32), .14, .54, r2=.03); cil('franja', bl, (x, y0 + .22, .36), .106, .10, r2=.085)
    am, ne = mat('cinta-a', 0xf4c51b, .5), mat('cinta-n', 0x1b1d20, .6); paso = .28
    for i in range(int((xs[-1] - xs[0]) / paso)): caja('cinta-obra', am if i % 2 else ne, xs[0] + paso * (i + .5), y0 + .22, .60, paso, .02, .10, 0)


def camilla(x, y, giro=0):
    g = vacio('camilla', (x, y, 0), (0, 0, giro)); cu = mat('cuerina-k', 0x2f9d8f, .4, coat=.4); me = mat('pata-k', 0xc9ced3, .25, .9)
    caja('colchon', cu, -.18, 0, .74, 1.55, .70, .13, .05, 6, padre=g); o = caja('cabezal', cu, .80, 0, .82, .52, .70, .11, .05, 6, padre=g); o.rotation_euler = (0, -.32, 0)
    for a in (-.82, .52):
        for b in (-.27, .27): caja('p', me, a, b, .34, .06, .06, .68, .012, padre=g)
    caja('toalla', mat('toalla-k', 0xf6f4ee, .95, sheen=.5), -.55, 0, .83, .36, .72, .05, .02, padre=g)


def kinesiologia(x0, x1, y0, y1):
    plano('vinilo', mat('vinilo', 0xdfe9e4, .25, coat=.4), x0, x1, y0, y1, .012)
    cx = (x0 + x1) / 2; camilla(cx - .35, y0 + 1.55)
    caja('armario', mat('armario-k', 0xf4f6f4, .3, coat=.4), x1 - .6, y1 - .3, .9, .8, .45, 1.8, .03)
    ve = mat('cruz', 0x1f9e5a, .4); caja('cruz', ve, x1 - .6, y1 - .535, 1.35, .36, .02, .12, .006); caja('cruz', ve, x1 - .6, y1 - .535, 1.35, .12, .02, .36, .006)
    cil('pelotaso', mat('gom', MOSTAZA, .35, coat=.4), (x0 + .65, y1 - .65, .36), .001, .001); bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=.38, location=(x0 + .65, y1 - .65, .39)); bpy.ops.object.shade_smooth(); bpy.context.object.data.materials.append(mat('gom', MOSTAZA, .35, coat=.4))
    for i, c in enumerate((0xd8382e, 0x2b6fb0, 0x2f8a5b)): cil('rodillo', mat(f'rod{c:x}', c, .6), (x0 + .5 + i * .26, y0 + .45, .11), .11, .5, 'y', bisel=.03)


def mancuerna(x, y, z, k=1.0, giro=0):
    g = vacio('mancuerna', (x, y, z), (0, 0, giro), k); me = mat('hierro', 0x15181c, .35, .7); cr = mat('cromo', 0xc9ced3, .2, 1)
    cil('barra', cr, (0, 0, 0), .025, .34, 'x', padre=g)
    for s in (-1, 1): cil('disco', me, (s * .15, 0, 0), .10, .09, 'x', bisel=.02, padre=g)


def gimnasio(x0, x1, y0, y1):
    caja('goma', mat('goma-g', 0x2c3138, .9, bump=('ruido', 40, .5, .006)), (x0 + x1) / 2, (y0 + y1) / 2, .014, x1 - x0, y1 - y0, .024, .004)
    cx = (x0 + x1) / 2; ancho, hondo = x1 - x0, y1 - y0; me = mat('estructura', 0x23282d, .35, .6); ro = mat('rojo-g', 0xb3261e, .35, coat=.4); hi = mat('hierro', 0x15181c, .35, .7); cr = mat('cromo', 0xc9ced3, .2, 1)
    largo = hondo > ancho   # el gimnasio al costado en la PC, adelante en el celular
    ry = y1 - .45
    for z in (.42, .88):   # el mancuernero
        caja('estante', me, cx, ry, z, min(2.6, ancho - .8), .42, .05, .008)
        n = int(min(2.6, ancho - .8) / .42)
        for i in range(n): mancuerna(cx - min(2.6, ancho - .8) / 2 + .24 + i * .42, ry, z + .12, .85 + (i % 3) * .12, math.pi / 2)
    for s in (-1, 1): caja('p', me, cx + s * (min(2.6, ancho - .8) / 2 - .03), ry, .46, .06, .40, .92, .008)
    bx, by = (cx - .2, y0 + hondo * .52) if largo else (x0 + 1.4, y0 + 1.35)   # el banco de fuerza con su barra
    caja('banco', ro, bx, by, .46, .42, 1.35, .12, .05, 6)
    for k in (-.5, .5): caja('p', me, bx, by + k, .2, .40, .08, .40, .012)
    for s in (-1, 1): caja('soporte', me, bx + s * .45, by + .55, .55, .08, .08, 1.10, .012)
    cil('barra', cr, (bx, by + .55, 1.14), .025, 1.9, 'x')
    for s in (-1, 1):
        for k, r in ((0, .25), (.09, .20)): cil('disco', hi, (bx + s * (.70 + k), by + .55, 1.14), r, .075, 'x', bisel=.018)
    ex, ey = (cx + .1, y0 + 1.3) if largo else (x1 - 1.4, y0 + 1.4)   # la bicicleta fija
    cil('rueda', ro, (ex, ey + .42, .38), .30, .14, 'x', bisel=.04); cil('eje', cr, (ex, ey + .42, .38), .07, .20, 'x')
    for pts in (((ex, ey - .5, .04), (ex, ey - .12, .72)), ((ex, ey + .42, .38), (ex, ey - .12, .55)), ((ex, ey + .42, .38), (ex, ey + .55, 1.02))): tubo('cuadro', list(pts), .045, me)
    caja('asiento', hi, ex, ey - .15, .78, .24, .34, .07, .03); tubo('manubrio', [(ex - .26, ey + .55, 1.05), (ex, ey + .50, 1.00), (ex + .26, ey + .55, 1.05)], .028, me); caja('base-b', me, ex, ey - .48, .04, .62, .10, .07, .02); caja('base-b', me, ex, ey + .7, .04, .62, .10, .07, .02)
    mx, my = (cx, y1 - 2.0) if largo else (cx + .2, y0 + .9)
    caja('colchoneta', mat('colchoneta', 0x2b6fb0, .7), mx, my, .045, 1.5 if not largo else .9, .75 if not largo else 1.5, .05, .02)
    for i, c in enumerate((0xb3261e, MOSTAZA, 0x2f8a5b)):
        donde = (x1 - .45, y0 + 1.9 + i * .5, .2) if largo else (x1 - 1.9 + i * .48, y1 - 1.2, .2)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=.19, location=donde); bpy.ops.object.shade_smooth(); bpy.context.object.data.materials.append(mat(f'medicinal{c:x}', c, .6, bump=('ruido', 50, .4, .004)))


def lanzabolas(x0, x1, y0, y1):
    """Un lugar de entrenamiento aparte: la mesa con la máquina en la punta, su red que junta las pelotas y el piso lleno."""
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; ancho, hondo = x1 - x0, y1 - y0; vertical = hondo > ancho
    goma = mat('goma-l', 0x34566e, .85, bump=('ruido', 30, .3, .004)); caja('zona', goma, cx, cy, .012, ancho - .25, hondo - .25, .02, .004)
    g = vacio('lb', (cx, cy - (.3 if vertical else 0), 0), (0, 0, math.pi / 2 if vertical else 0))
    antes = set(bpy.context.scene.objects); mesa(0, 0, torneo=True)
    ro = mat('robot', 0xd8382e, .3, .2, coat=.5); ne = mat('herraje', 0x1d242b, .45, .3); re = mat('red-r', 0xe6eef2, .8, Alpha=.55)
    caja('cuerpo', ro, 1.62, 0, .98, .34, .50, .42, .09, 6); cil('boca', ne, (1.42, 0, 1.08), .075, .16, 'x', bisel=.02); cil('tambor', mat('tambor', 0xf4f6f4, .15, Alpha=.5), (1.68, 0, 1.32), .17, .30, r2=.24)
    caja('soporte', ne, 1.68, 0, .42, .09, .09, .86, .012); caja('pata-r', ne, 1.68, 0, .03, .60, .70, .06, .02)
    rs = np.random.RandomState(4)
    for _ in range(22): bola(0, 0, 0, .001); o = bpy.context.scene.collection.objects[-1]; o.location = (1.68 + rs.uniform(-.14, .14), rs.uniform(-.14, .14), 1.30 + rs.uniform(-.08, .15)); o.scale = (.048,) * 3
    for y in (-1.05, 1.05):   # la red que junta, alrededor de la máquina
        cil('parante', ne, (1.3, y, .8), .025, 1.6); cil('parante', ne, (2.05, y * .8, .8), .025, 1.6)
        caja('red-l', re, 1.67, y * .9, 1.15, .76, .012, .8, 0).rotation_euler = (0, 0, -math.copysign(.27, y))
    caja('red-f', re, 2.07, 0, 1.15, .012, 1.7, .8, 0)
    for o in [o for o in bpy.context.scene.objects if o not in antes and o.parent is None and o is not g]: o.parent = g
    for _ in range(60): bola(rs.uniform(x0 + .3, x1 - .3), rs.uniform(y0 + .3, y1 - .3), .06, .06)
    balde_de_pelotas(x1 - .55, y1 - .55) if vertical else balde_de_pelotas(x0 + .5, y0 + .5)


# ---------- el salón entero ----------
def salon_inicial(v):
    """Recién empezado: cuatro mesas viejas, el mosaico y el resto del local sin armar."""
    (x0, x1), (y0, y1) = v['x'], v['y']; piso_de_baldosas(); paredes(v, False)
    plano('piso', mat('granito', img='t-granito.png', rug=.45, coat=.2), x0, x1, y0, y1, 0, 6.4)
    celular = v['mesas'].get('vertical', False); xs, ys = v['mesas']['columnas'], v['mesas']['filas']
    lugares = [(x, y) for y in ys[1:3] for x in xs[1:3]]
    for i, (x, y) in enumerate(lugares): mesa(x, y, gastada=True, vertical=celular, paletas=i in (0, 3))
    medio = (ys[1] + ys[2]) / 2
    vallas(xs[1] - (1.0 if celular else 1.7), xs[2] + (1.0 if celular else 1.7), medio, color=0x5a6b80)
    balde_de_pelotas(xs[1] - 2.2 if not celular else 0, ys[1] - .2 if not celular else ys[2] - 2.0)
    rs = np.random.RandomState(9)
    for _ in range(26): x, y = lugares[rs.randint(4)]; bola(x + rs.uniform(-2.0, 2.0), y + rs.uniform(-1.6, 1.6), .06, .06)
    # la secretaría improvisada: una mesa de fonda, dos sillas y la cuaderneta de las cuotas
    ex, ey = (x0 + 1.5, y0 + 4.2) if not celular else (x0 + 1.5, ys[-1] - 1.6)
    caja('tabla-e', nodo_madera('escritorio', MEDIO, 'x'), ex, ey, .76, 1.4, .8, .06, .015)
    for a in (-1, 1):
        for c in (-1, 1): caja('pata-e', mat('pata-e', 0x3a2a1c, .6), ex + a * .62, ey + c * .32, .37, .07, .07, .74, .01)
    caja('cuaderno', mat('cuaderno', 0x2b4a7a, .6), ex - .2, ey, .80, .42, .3, .03, .006); cil('termo', mat('termo', 0xb3362c, .35, coat=.4), (ex + .42, ey + .12, .97), .09, .36, bisel=.02); cil('mate', mat('mate', 0x4a2a17, .5), (ex + .2, ey - .14, .84), .08, .11, r2=.09)
    silla(ex, ey - .75, 0, 0x8a7a66); silla(ex + 1.1, ey + .1, math.pi / 2, 0x8a7a66)
    banco(x1 - .55, y0 + 5.0 if not celular else ys[1], 2.6, math.pi / 2, True)
    cil('bolso', mat('bolso', 0x2b4a7a, .7), (x1 - .7, (y0 + 7.0 if not celular else ys[2]), .2), .2, .75, 'y', bisel=.08)
    # el fondo: lo que se fue juntando donde algún día va a haber otra cosa
    bx, by = x0 + 2.0, y1 - 1.0
    for dx, dy, z, w, h, g in ((0, 0, 0, .9, .6, .1), (1.05, .1, 0, .75, .55, -.2), (.1, .05, .6, .7, .45, .3), (2.0, -.05, 0, .6, .45, .5), (-1.0, -.1, 0, .8, .75, -.1), (.5, -.9, 0, .6, .4, .9)): caja_de_carton(bx + dx, by + dy, z, w, w * .75, h, g)
    he = x0 + (x1 - x0) * .66
    caja('heladera-v', mat('heladera-v', 0xd9d2bd, .35), he, y1 - .45, .85, .75, .65, 1.7, .08, 6); caja('manija-v', mat('cromo', 0xc9ced3, .2, 1), he + .25, y1 - .80, 1.0, .04, .03, .5, .008)
    for i in range(5):   # los separadores que sobran, apoyados contra la pared
        caja('apilada', mat('tela-v', 0x5a6b80, .9), x1 - 3.0, y1 - .16 - i * .09, .45, 1.4, .03, .62, 0)
        for s2 in (-1, 1): caja('cano-v', mat('cano', 0x1b2026, .4, .5), x1 - 3.0 + s2 * .72, y1 - .16 - i * .09, .42, .045, .045, .84, .008)
    silla(x1 - .9, y1 - 1.6, .3, 0x8a7a66); silla(x1 - 1.0, y1 - .8, -.2, 0x8a7a66)
    tubo('escobillon', [(x0 + .14, y1 - 3.0, .06), (x0 + .5, y1 - 2.95, 1.45)], .025, nodo_madera('palo', CLARO, 'z')); caja('cepillo', mat('cerda', 0xb08a3e, .9), x0 + .14, y1 - 3.0, .07, .16, .55, .14, .03)
    ventanas_altas(v, x0 + (x1 - x0) * .24, y1, 1.6); ventanas_altas(v, x0 + (x1 - x0) * .78 if not celular else x0 + (x1 - x0) * .74, y1, 1.6)


def salon_mejorado(v):
    """El mismo local con 16 mesas (8 de torneo), piso y luces nuevos, siete mejoras puestas y una en obra."""
    (x0, x1), (y0, y1) = v['x'], v['y']; piso_deportivo(); paredes(v, True)
    plano('piso', mat('goma', img='t-deportivo.png', rug=.42, coat=.25), x0, x1, y0, y1, 0, 3.0)
    M = v['mesas']; vertical = M.get('vertical', False); xs, ys = M['columnas'], M['filas']
    for j, y in enumerate(ys):
        for i, x in enumerate(xs): mesa(x, y, torneo=j < 2, vertical=vertical, paletas=(i + j) % 3 == 0)
    rs = np.random.RandomState(7)
    for _ in range(30): bola(rs.uniform(xs[0] - 1, xs[-1] + 1), rs.uniform(ys[-1] - 1, ys[0] + 1), .06, .055)
    for j in range(len(ys) - 1):   # los separadores entre filas de mesas
        medio = (ys[j] + ys[j + 1]) / 2
        vallas(xs[0] - (1.1 if vertical else 1.8), xs[-1] + (1.1 if vertical else 1.8), medio)
    atras = min(v[k][2] for k in ('vestuario', 'video', 'cantina', 'visitantes', 'kine'))
    for nombre, hacer in (('vestuario', vestuario), ('video', video), ('cantina', cantina), ('visitantes', en_obra), ('kine', kinesiologia)):
        a, b, c, d = v[nombre]; hacer(a + .08, b - .08, c, d - .06, *([d > y1 - .5] if hacer is video else []))
        if a > x0: tabique(a - .07, a + .07, c, d)
        if d < y1 - .5: tabique(a, b, d - .07, d + .07)   # el ambiente de adelante deja la puerta para el de atrás
    gimnasio(*v['gimnasio']); lanzabolas(*v['lanzabolas'])
    ventanas_altas(v, x0 + 2.0 if vertical else x1 - 3.0, y1, 1.3)
    # copas y bandera del club en la pared del fondo
    cx = (v['cantina'][0] + v['cantina'][1]) / 2
    caja('vara', nodo_madera('vara', MEDIO, 'x'), cx - .7, y1 - .05, 2.92, 2.3, .06, .06, .02); caja('bandera', mat('bandera', BORDO, .85, sheen=.4), cx - .7, y1 - .045, 2.58, 2.1, .02, .60, 0); caja('franja', mat('franja-b', MOSTAZA, .8), cx - .7, y1 - .06, 2.58, 2.1, .012, .12, 0)
    ex = x1 - .2
    caja('estante-copas', nodo_madera('estante-k', CLARO, 'y'), ex, (ys[0] + ys[1]) / 2 if not vertical else 1.0, 1.75, .36, 2.6, .06, .012)
    for i, (h, c) in enumerate(((.42, 0xc9ced3), (.55, 0xe0ad3a), (.40, 0xb8733c), (.60, 0xe0ad3a), (.42, 0xc9ced3))): copa(ex, ((ys[0] + ys[1]) / 2 if not vertical else 1.0) - 1.0 + i * .5, 1.78, h, c)
    for x, y in ((x0 + .5, y0 + .5), (x1 - .5, y0 + .5)) if not vertical else ((x0 + .5, -9.9), (x1 - .5, -9.9)): maceta(x, y)


def luces(v, nuevo):
    (x0, x1), (y0, y1) = v['x'], v['y']; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; lado = max(x1 - x0, y1 - y0)
    if nuevo:
        mundo(.55, 0xf4f7ff, 0xa89a88)
        for x in (x0 * .55, x1 * .55):
            for y in (y0 * .55, y1 * .55): area((x, y, 8), (x, y, 0), lado * .2, 620, 0xfff6ea)
        area((cx - 8, y0 - 8, 14), (cx, cy, 0), 8, 1500, 0xfff0dc)
    else:
        mundo(.45, 0xe4e6ea, 0x8a7a66)
        area((cx - 9, y0 - 6, 13), (cx, cy, 0), 5, 2300, 0xffe6c4)
        area((cx + 4, cy - 1, 7), (cx, cy - 1, 0), lado * .2, 260, 0xffefd8)


def camara_que_lo_encuadra(v):
    """La cámara mira desde adelante y arriba; la lente y el corrimiento se ajustan para que el salón entre justo."""
    (x0, x1), (y0, y1) = v['x'], v['y']; el = math.radians(v['altura']); centro = Vector(((x0 + x1) / 2, (y0 + y1) / 2, .5)); d = max(x1 - x0, y1 - y0) * 2.6
    ojo = centro + Vector((0, -math.cos(el), math.sin(el))) * d; o = camara(tuple(ojo), tuple(centro), 20); bpy.context.view_layer.update()
    inv = o.matrix_world.inverted(); tx, ty = [], []
    for x in (x0 - .26, x1 + .26):
        for y, z in ((y0 - .26, -.42), (y0 - .26, .1), (y1 + .26, -.42), (y1 + .26, ALTO), (y0, ALTO * (1 if v['razon'] > 1 else .9))):
            q = inv @ Vector((x, y, z)); tx.append(q.x / -q.z); ty.append(q.y / -q.z)
    mx, my = (max(tx) + min(tx)) / 2, (max(ty) + min(ty)) / 2; an, al = max(tx) - min(tx), max(ty) - min(ty); r = v['razon']
    c = o.data; c.sensor_fit = 'HORIZONTAL'; medio = max(an, al * r) / 2 * 1.015; c.angle_x = 2 * math.atan(medio)
    mayor = 1 if r >= 1 else 1 / r   # el corrimiento se mide sobre el lado largo de la imagen
    c.shift_x = mx / (2 * medio) / mayor; c.shift_y = my / (2 * medio) / mayor; c.clip_end = 500; return o


if __name__ == '__main__':
    vista, estado, ancho, muestras = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); v = VISTAS[vista]; nuevo = estado == 'mejorado'
    s = limpiar(); (salon_mejorado if nuevo else salon_inicial)(v); luces(v, nuevo); camara_que_lo_encuadra(v)
    for o in list(bpy.context.scene.objects):
        if o.name.startswith('bola') and o.location.z < -40: o.hide_render = True
    sacar(f'salon-{vista}-{estado}.png', ancho, round(ancho / v['razon']), muestras)
