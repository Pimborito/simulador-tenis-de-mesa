"""La obra del local: los pisos, las paredes, las ventanas y los tabiques."""
from PIL import Image, ImageDraw
import math
import numpy as np
from taller import *
from escena import nodo_madera
from base import *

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
