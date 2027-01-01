"""Lo que va pegado en la heladera y no es de nadie en particular: los dibujos de los chicos y la ecografía. python3 dibujos.py <carpeta imagenes>"""
import math, sys
from pathlib import Path
import cairocffi as C
import numpy as np
from PIL import Image

S = Path(sys.argv[1]); S.mkdir(parents=True, exist_ok=True)
rgb = lambda h: tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
N = 480   # cada hoja, cuadrada


def hoja(semilla):
    s = C.ImageSurface(C.FORMAT_ARGB32, N, N); c = C.Context(s); c.set_source_rgb(*rgb('fdfaf0')); c.paint(); c.set_line_cap(C.LINE_CAP_ROUND); c.set_line_join(C.LINE_JOIN_ROUND); return s, c, np.random.RandomState(semilla)


def crayon(c, rs, puntos, color, ancho=9, cerrar=False):
    """Un trazo de crayón: varias pasadas finas, cada una un poco corrida."""
    if cerrar: puntos = [*puntos, puntos[0]]
    for _ in range(7):
        c.set_source_rgba(*rgb(color), .42); c.set_line_width(ancho * rs.uniform(.3, .75)); c.move_to(*(np.array(puntos[0]) + rs.normal(0, ancho * .22, 2)))
        for (x0, y0), (x1, y1) in zip(puntos, puntos[1:]):
            for k in range(1, 5): t = k / 4; c.line_to(x0 + (x1 - x0) * t + rs.normal(0, ancho * .2), y0 + (y1 - y0) * t + rs.normal(0, ancho * .2))
        c.stroke()


def rellenar(c, rs, x, y, w, h, color, paso=11):
    """Pintado con rayas, saliéndose un poco."""
    for k in np.arange(0, h, paso): crayon(c, rs, [(x + rs.uniform(-6, 6), y + k + rs.uniform(-4, 4)), (x + w + rs.uniform(-6, 6), y + k + rs.uniform(-9, 5))], color, 9)


def redondel(x, y, r, n=22): return [(x + r * math.cos(t), y + r * math.sin(t)) for t in np.linspace(0, 2 * math.pi, n)]


def monigote(c, rs, x, y, alto, color, pelo=None, pollera=False):
    r = alto * .17; cy = y - alto + r
    crayon(c, rs, redondel(x, cy, r), '4a3426', 6)
    crayon(c, rs, [(x - r * .4, cy - r * .15), (x - r * .36, cy - r * .1)], '2c2430', 9); crayon(c, rs, [(x + r * .36, cy - r * .15), (x + r * .4, cy - r * .1)], '2c2430', 9)
    crayon(c, rs, [(x - r * .45, cy + r * .3), (x, cy + r * .6), (x + r * .45, cy + r * .3)], 'c0392b', 5)
    if pelo:
        for a in np.linspace(math.pi * 1.05, math.pi * 1.95, 9): crayon(c, rs, [(x + r * math.cos(a), cy + r * math.sin(a)), (x + r * 1.35 * math.cos(a), cy + r * 1.35 * math.sin(a) + (r * .5 if pollera else 0))], pelo, 7)
    cuello, cadera = cy + r, y - alto * .3
    if pollera:
        for k in range(8): crayon(c, rs, [(x, cuello), (x - alto * .2 + alto * .057 * k, cadera)], color, 8)
    else: rellenar(c, rs, x - alto * .09, cuello + 4, alto * .18, cadera - cuello - 4, color, 9)
    for s in (-1, 1):
        crayon(c, rs, [(x, cuello + alto * .06), (x + s * alto * .24, cuello + alto * .2)], '4a3426', 6)
        crayon(c, rs, [(x + s * alto * .05, cadera), (x + s * alto * .11, y)], '4a3426', 6)


def sol(c, rs, x, y, r):
    for k in range(0, int(2 * r), 9): w = math.sqrt(max(0, r * r - (k - r) ** 2)); crayon(c, rs, [(x - w, y - r + k), (x + w, y - r + k)], 'f5b31e', 9)
    for a in np.linspace(0, 2 * math.pi, 10)[:-1]: crayon(c, rs, [(x + r * 1.3 * math.cos(a), y + r * 1.3 * math.sin(a)), (x + r * 1.95 * math.cos(a), y + r * 1.95 * math.sin(a))], 'f08c1a', 7)


def pasto(c, rs, y=418):
    for x in range(22, N - 20, 15): crayon(c, rs, [(x, y + rs.uniform(12, 24)), (x + rs.uniform(-8, 8), y - rs.uniform(0, 12))], '3f9a4a', 7)


def dibujo_casa(c, rs):
    sol(c, rs, 400, 82, 34)
    rellenar(c, rs, 44, 262, 140, 150, 'f2c14e'); crayon(c, rs, [(44, 262), (184, 262), (184, 414), (44, 414)], '8a4f28', 8, True)
    for k in range(9): y = 262 - k * 10; crayon(c, rs, [(26 + k * 9.6, y), (202 - k * 9.6, y)], 'c0392b', 11)
    rellenar(c, rs, 92, 340, 44, 72, '2d62b8', 9)
    monigote(c, rs, 244, 416, 190, '2d62b8', '4a2c18'); monigote(c, rs, 335, 416, 182, 'c0392b', 'e0a43c', True); monigote(c, rs, 414, 416, 118, '2f8f57', '8a4f28')
    pasto(c, rs)


def dibujo_mesa(c, rs):
    """Jugando: la mesa, la red, dos paletas y la pelota."""
    sol(c, rs, 74, 74, 30)
    rellenar(c, rs, 120, 300, 240, 24, '2d62b8', 7); crayon(c, rs, [(120, 298), (360, 298), (360, 326), (120, 326)], '1c3f7a', 7, True)
    for x in (146, 334): crayon(c, rs, [(x, 326), (x, 414)], '4a3426', 9)
    for x in (236, 244): crayon(c, rs, [(x, 298), (x, 262)], 'e8e0cc', 6)
    crayon(c, rs, [(240, 298), (240, 262)], '6b5c58', 5)
    monigote(c, rs, 70, 416, 210, 'c0392b', '4a2c18'); monigote(c, rs, 414, 416, 150, 'f08c1a', 'e0a43c')
    for x, y in ((126, 262), (368, 310)): crayon(c, rs, redondel(x, y, 18), 'b3261e', 8); rellenar(c, rs, x - 10, y - 9, 20, 20, 'd33a2c', 6)
    crayon(c, rs, redondel(264, 196, 11), 'f08c1a', 9); crayon(c, rs, [(160, 246), (210, 192), (250, 196)], 'b9b0a0', 4)
    pasto(c, rs)


def dibujo_arcoiris(c, rs):
    for k, col in enumerate(('c0392b', 'f08c1a', 'f5c51e', '3f9a4a', '2d62b8', '7d4fa3')):
        r = 220 - k * 22; crayon(c, rs, [(240 + r * math.cos(t), 268 - r * math.sin(t)) for t in np.linspace(0, math.pi, 26)], col, 16)
    monigote(c, rs, 130, 418, 178, '2f8f57', '4a2c18'); monigote(c, rs, 240, 418, 128, '7d4fa3', 'e0a43c', True); monigote(c, rs, 350, 418, 178, 'c0392b', '2c2430', True)
    t = np.linspace(0, 2 * math.pi, 40); cor = [(240 + 2.1 * 16 * math.sin(a) ** 3, 214 - 2.1 * (13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a))) for a in t]
    crayon(c, rs, cor, 'd33a6a', 9)
    pasto(c, rs)


def guardar(s, rs, nombre):
    a = np.frombuffer(s.get_data(), np.uint8).reshape(N, N, 4)[..., [2, 1, 0]].astype(np.float32)
    grano = rs.normal(0, 5, (N, N, 1)); a = np.clip(a + grano * (1 + (a.mean(-1, keepdims=True) < 235) * 2.2), 0, 255)   # el crayón agarra el grano del papel
    Image.fromarray(a.astype(np.uint8)).save(S / f'{nombre}.webp', quality=86, method=6)


for i, f in enumerate((dibujo_casa, dibujo_mesa, dibujo_arcoiris)):
    s, c, rs = hoja(11 + i); f(c, rs); guardar(s, rs, f'dibujo-{i}')


def ecografia():
    w, h = 520, 400; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); rs = np.random.RandomState(8)
    r = np.hypot(xx - 260, yy + 30); ang = np.arctan2(xx - 260, yy + 30); abanico = (r > 80) & (r < 400) & (np.abs(ang) < .68)
    def mancha(cx, cy, rx, ry, giro=0, borde=False):
        dx, dy = xx - cx, yy - cy; u = dx * math.cos(giro) + dy * math.sin(giro); v = -dx * math.sin(giro) + dy * math.cos(giro); d = np.hypot(u / rx, v / ry)
        return np.exp(-((d - 1) * 7) ** 2) if borde else np.clip(1.25 - d, 0, .25) * 4
    base = 46 + 22 * np.sin(r / 17 + ang * 3) + rs.normal(0, 14, (h, w))
    base = base * (1 - .82 * mancha(262, 214, 138, 98, -.15)) + 60 * mancha(270, 325, 190, 34)   # la bolsa, oscura, y el fondo claro
    base += 150 * mancha(208, 196, 47, 43, borde=True) + 74 * mancha(208, 196, 41, 37)            # la cabeza
    base += 118 * mancha(292, 232, 66, 38, .38) + 85 * mancha(338, 226, 30, 12, -.9) + 80 * mancha(318, 268, 38, 11, .25) + 70 * mancha(256, 244, 40, 9, .9)
    base += 55 * mancha(183, 207, 9, 8)
    grano = rs.gamma(9, 1 / 9, (h, w)); a = np.clip(base * grano, 0, 255)
    a = np.asarray(Image.fromarray(a.astype(np.uint8)).resize((w // 2, h // 2), Image.BILINEAR).resize((w, h), Image.BICUBIC)).astype(np.float32)
    sal = np.where(abanico, a * np.clip(1.15 - (r - 80) / 520, 0, 1), 6).astype(np.uint8)
    img = Image.fromarray(sal).convert('RGB'); s = C.ImageSurface(C.FORMAT_ARGB32, w, h); c = C.Context(s); c.set_source_rgb(.78, .8, .82)
    for k in range(9): c.rectangle(w - 34, 60 + k * 30, 12 if k % 4 == 0 else 7, 2); c.fill()
    for x, largo in ((22, 70), (22, 46)): c.rectangle(x, 20 + (10 if largo == 46 else 0), largo, 4); c.fill()
    m = np.frombuffer(s.get_data(), np.uint8).reshape(h, w, 4); img.paste(Image.fromarray(m[..., [2, 1, 0]].copy()), (0, 0), Image.fromarray(m[..., 3].copy())); img.save(S / 'ecografia.webp', quality=86, method=6)


ecografia(); print('LISTO')
