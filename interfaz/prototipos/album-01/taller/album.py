# El álbum abierto visto justo desde arriba (con las hojas en blanco: lo impreso va por código), la mesa y el sobre de figuritas.
# Uso, en una carpeta con las piezas de placard-01/taller: python3 album.py mesa|album|sobre <ancho> <muestras>
import sys
from piezas import *
from escena import nodo_madera
from paleta import fuente

W, H = 12.9, 7.8      # tapa abierta
BORDE = .15           # cuánto asoma la tapa alrededor de las hojas

def luz():
    mundo(.55, 0xFFF4E6, 0x7A6454); area((-7, 5.5, 8), (0, 0, 0), 3, 1350, 0xFFF0DC); area((8, -5, 8), (0, 0, 0), 5, 420, 0xDCE9FF)
def desde_arriba(ancho, alto):
    c = camara((0, 0, 20), (0, 0, 0), 20); c.data.type = 'ORTHO'; c.data.ortho_scale = max(ancho, alto); c.rotation_euler = (0, 0, 0)

def album():
    t = mat('tapa', BORDO, .5, coat=.35, bump=('ruido', 26, .18, .004)); o = metal('oro', .3)
    for s in (-1, 1):
        caja('tapa', t, s * W / 4, 0, .03, W / 2 + .02, H, .06, .025, padre=None)
        for e in range(5):  # el canto de las hojas de abajo, que asoman apenas más que la de arriba
            fin = W / 2 - BORDE + .012 * (4 - e); caja('hojas', m_('hojas-a', 0xEFE4CC, .9), s * (.8 + fin) / 2, 0, .075 + e * .022, fin - .8, H - 2 * BORDE + .012 * (4 - e), .02, .003, 2)
        L = W / 2 - BORDE; P = []
        for u in np.linspace(0, 1, 90):
            x = L * u ** 1.5; z = .20 + .17 * math.exp(-((x - .85) / .62) ** 2) - .16 * math.exp(-(x / .30) ** 2) + .012 * math.sin(x * 1.1)
            P.append([(s * x, (H / 2 - BORDE) * v, z + .010 * (abs(v) ** 3) * (1 if u > .4 else 0)) for v in np.linspace(-1, 1, 12)])
        v, f, uv = rejilla(P); objeto('hoja', v, f if s > 0 else [q[::-1] for q in f], mat('papel', 0xFFFDF6, .42, coat=.12, coatr=.35), uv)
    for y in (-H * .27, H * .27): tubo('broche', [(.0, y - .22, .03), (.0, y - .20, .10), (0, y + .20, .10), (0, y + .22, .03)], .022, metal('plata'), suaviza=4)
def sombra(ancho, alto):
    p = caja('piso', mat('piso', 0xffffff, .9), 0, 0, -.05, ancho * 2, alto * 2, .1, 0); p.is_shadow_catcher = True

def mesa():
    m = nodo_madera('mesa', (0x4A2512, 0x71401F, 0x96602F), 'x', .42, .28, 1.0)
    for i in range(8): caja('tabla', m, 0, -4.6 + i * 1.32, -.05, 18, 1.314, .1, .008, 3)
    # lo que queda alrededor del álbum: respaldos de figuritas despegadas, la pelota y una birome
    rs = np.random.RandomState(8); pa = [mat(f'respaldo{i}', c, .6, coat=.2) for i, c in enumerate((0xF3E6C4, 0xE9D7A8, 0xF7F2E6))]
    for k, (x, y, a) in enumerate(((-7.35, -2.7, .5), (-7.05, -3.15, -.3), (-7.6, -3.3, 1.2), (7.45, 3.2, .35), (7.2, 3.5, -.5))):
        P = [[(.42 * u, .56 * v, .02 + .05 * max(0, u * v) ** 2) for v in np.linspace(-1, 1, 8)] for u in np.linspace(-1, 1, 8)]; v, f, uv = rejilla(P); o = objeto('respaldo', v, f, pa[rs.randint(3)], uv); o.location = (x, y, .01 + .07 * (k % 3)); o.rotation_euler = (0, 0, a); mod(o, 'SOLIDIFY', thickness=.006)
    pelota((-7.4, 2.9, .30), .30, rot=(.7, .4, .9))
    b, o = liso(BORDO, .25, .8), metal('oro'); g = vacio('birome', (7.42, -2.6, .10), (0, 0, 1.36)); cil('cuerpo', b, (0, 0, 0), .10, 2.1, 'x', padre=g); cil('punta', o, (-1.2, 0, 0), .10, .34, 'x', r2=.02, padre=g).rotation_euler = (0, -P_2, 0); cil('aro', o, (.2, 0, 0), .108, .10, 'x', padre=g); cil('boton', o, (1.14, 0, 0), .05, .18, 'x', padre=g); caja('clip', o, .72, 0, .12, .7, .06, .03, .012, padre=g)
P_2 = pi / 2

SW, SH = 3.0, 4.3
def impreso(n='t-sobre.png'):
    """El sobre: rayos, dos paletas cruzadas y la pelota. Sin palabras."""
    w, h = 1500, 2150; s = C.ImageSurface(C.FORMAT_RGB24, w, h); c = C.Context(s); c.set_source_rgb(*rgb('#7a1235')); c.paint(); x0, y0 = w / 2, h * .56
    for i in range(28):
        c.set_source_rgb(*rgb('#a01c46' if i % 2 else '#6a0d2c')); c.move_to(x0, y0); c.arc(x0, y0, 1900, i / 28 * 2 * pi, (i + 1) / 28 * 2 * pi); c.fill()
    for r, col in ((560, '#ffb83c'), (530, '#14615c'), (440, '#1b7a73')): c.set_source_rgb(*rgb(col)); c.arc(x0, y0, r, 0, 7); c.fill()
    for i in range(24): a = i / 24 * 2 * pi; c.set_source_rgb(*rgb('#ffcf6e')); c.arc(x0 + 485 * math.cos(a), y0 + 485 * math.sin(a), 13, 0, 7); c.fill()
    def pal(q, col):
        c.save(); c.translate(x0 + q * 110, y0 - 40); c.rotate(q * .62)
        for e, k, k2 in ((18, '#3a0a1c', '#3a0a1c'), (0, col, '#e6b877')):
            c.set_source_rgb(*rgb(k2)); c.rectangle(-38 - e, 150, 76 + 2 * e, 260 + e); c.fill(); c.set_source_rgb(*rgb(k)); c.arc(0, 0, 205 + e, 0, 7); c.fill()
        c.set_source_rgba(1, 1, 1, .18); c.arc(-60, -70, 90, 0, 7); c.fill(); c.restore()
    pal(-1, '#f0a830'); pal(1, '#d9281f'); c.set_source_rgb(*rgb('#3a0a1c')); c.arc(x0, y0 - 300, 92, 0, 7); c.fill(); c.set_source_rgb(1, 1, 1); c.arc(x0, y0 - 300, 76, 0, 7); c.fill()
    for y in (0, h - 150): c.set_source_rgb(*rgb('#ffb83c')); c.rectangle(0, y, w, 150); c.fill()
    guardar_s(s, n)
def sobre():
    impreso(); m = mat('film', img='t-sobre.png', rug=.22, metal=.45, coat=.7, coatr=.12); rs = np.random.RandomState(3); fases = rs.uniform(0, 6, 12); nu, nv = 150, 220
    P = []
    for u in np.linspace(-1, 1, nu):
        fila = []
        for v in np.linspace(-1, 1, nv):
            cierre = min(1, max(0, (1 - abs(v)) / .16 - .42)); panza = (1 - abs(u) ** 2.6) ** .55 * min(1, cierre * 1.0) ** .5
            pliegue = sum(math.sin(u * (9 + 5 * i) + fases[i] + v * (1.5 - .4 * i)) * .5 ** i for i in range(4)) * math.exp(-((1 - abs(v)) - .10) / .16) * .035 * min(1, cierre * 4)
            arruga = .012 * math.sin(u * 5 + v * 8 + 1) * math.sin(v * 5 - u * 3); prensa = .010 * math.sin(v * SH / 2 * 95) if cierre == 0 else 0
            z = .34 * panza + pliegue + arruga * panza + prensa; diente = .035 * (abs(((u * 13) % 1) - .5) * 2) if abs(v) > .985 else 0
            fila.append((SW / 2 * u * (1 - .015 * math.cos(v * pi / 2)), (SH / 2 - diente) * v, z))
        P.append(fila)
    v, f, uv = rejilla(P); objeto('sobre', v, f, m, uv)

if __name__ == '__main__':
    q, ancho, muestras = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); s = limpiar(); luz()
    if q == 'mesa': mesa(); a, b = 16, 9; s.render.film_transparent = False; s.render.use_simplify = True; s.render.simplify_subdivision_render = 1
    if q == 'album': album(); a, b = W + .9, H + .9; sombra(a, b)
    if q == 'sobre': sobre(); a, b = SW + .12, SH + .12; area((-1.5, 2.4, 6), (0, 0, 0), 1.2, 300, 0xFFFFFF)
    desde_arriba(a, b); sacar(f'a-{q}.png', ancho, round(ancho * b / a), muestras)
