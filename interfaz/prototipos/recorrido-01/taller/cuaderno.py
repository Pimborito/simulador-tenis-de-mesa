"""El cuaderno abierto donde pasa la semana, visto derecho desde arriba, con las hojas en blanco para que la página escriba encima.
Usa las piezas de `placard-01/taller/` y `lata-01/taller/` (enlazar los .py en una misma carpeta).
Uso: python3 cuaderno.py pc 2560 48 y python3 cuaderno.py celular 1290 48. Deja r-cuaderno-<cual>.png y z-cuaderno-<cual>.json: dónde cae cada hoja, de 0 a 1 (izquierda, arriba, ancho, alto)."""
from taller import *
from lata import mesa, lam, pantalla
from paleta import paleta, pelota, guardar_s, rgb
import json, sys
TAPA, PAPEL = 0x0f5a56, '#fffaf0'
def hoja_img():
    w, h = 1400, 1900; s, c = lam(w, h, PAPEL); c.set_source_rgba(.30, .52, .62, .30); c.set_line_width(2)
    for x in range(0, w, 50): c.move_to(x, 0); c.line_to(x, h); c.stroke()
    for y in range(0, h, 50): c.move_to(0, y); c.line_to(w, y); c.stroke()
    guardar_s(s, 't-cuadriculada.png')
def materiales(): return dict(ta=mat('tapa-c', TAPA, .55, bump=('ruido', 60, .2, .002)), ho=mat('hoja-c', img='t-cuadriculada.png', rug=.92), h2=mat('hoja-d', 0xf1e6cc, .9), ca=mat('canto-c', 0xefe4ca, .9, bump=('onda', (1, 1, 60), .8, .004)), al=mat('espiral', 0xaab2b8, .2, 1), ag=mat('agujero', 0x3b2e26, 1))
def pila(g, m, x, W, L, lado):
    """Media libreta: tapa, hojas y la de arriba, que se levanta un poco. `lado`: hacia dónde está la espiral (-1 izquierda, 1 derecha, 0 arriba)."""
    caja('tapa', m['ta'], x, 0, .018, W + .13, L + .15, .024, .05, 5, padre=g); caja('hojas', m['ca'], x, 0, .062, W - .01, L - .01, .066, .012, 3, padre=g)
    for k, (ma, baja) in enumerate(((m['h2'], .012), (m['ho'], 0))):
        P = [[(x + W * (u - .5), L * (v - .5) - baja, .099 - k * -.003 + .012 * math.sin((u if lado else v) * pi) + .03 * max(0, (u if lado <= 0 else 1 - u) - .82) ** 2 * (1 - v) * 9) for v in np.linspace(0, 1, 18)] for u in np.linspace(0, 1, 18)]
        v, f, uv = rejilla(P); objeto('hoja', v, f, ma, uv, padre=g)
def aro(g, m, x, y, a_lo_ancho):
    """Un anillo de la espiral con sus dos agujeros."""
    p = (lambda t, z: (x + t, y + .012 * z, .1 + z)) if a_lo_ancho else (lambda t, z: (x + .012 * z, y + t, .1 + z))
    for s in (-1, 1): cil('ag', m['ag'], (*p(s * .098, 0)[:2], .1035), .026, .004, padre=g)
    for d in (-.012, .012):
        q = (lambda t, z: (x + t, y + d + .02 * z, .1 + z)) if a_lo_ancho else (lambda t, z: (x + d + .02 * z, y + t, .1 + z)); tubo('aro', [q(.1 * math.cos(a), .10 * math.sin(a)) for a in np.linspace(-.25, pi + .25, 16)], .0085, m['al'], padre=g)
def lapiz(g, l=1.9, r=.062):
    ma = mat('laca', 0xf0a21e, .28, coat=.7); cl = mat('madera-l', 0xe9c48f, .7); mi = mat('mina', 0x22262b, .5); fe = mat('virola', 0xc4c9cc, .25, 1); go = mat('borrador', 0xd4574e, .8)
    cil('cuerpo', ma, (0, 0, r), r, l, 'x', seg=6, padre=g); cil('punta', cl, (-l / 2 - .13, 0, r), r, .26, 'x', r2=.016, seg=24, padre=g).rotation_euler = (0, -pi / 2, 0); cil('mina', mi, (-l / 2 - .285, 0, r), .017, .06, 'x', r2=.004, padre=g).rotation_euler = (0, -pi / 2, 0)
    cil('virola', fe, (l / 2 + .07, 0, r), r * 1.05, .15, 'x', padre=g); cil('goma', go, (l / 2 + .22, 0, r), r * .98, .17, 'x', bisel=.02, padre=g)
def armar(cual):
    hoja_img(); limpiar(); pc = cual == 'pc'; m = materiales(); g = vacio('cuaderno')
    if pc:
        mesa(12, 9); W, L = 2.52, 3.42; [pila(g, m, s * (W / 2 + .075), W, L, -s) for s in (-1, 1)]; [aro(g, m, 0, -L / 2 + .12 + i * (L - .24) / 25, True) for i in range(26)]
        hojas = dict(izquierda=(-W - .075, L / 2, W, L), derecha=(.075, L / 2, W, L))
        r = paleta(); r.location = (3.36, .95, .1); r.rotation_euler = (-pi / 2, 0, pi - .45); r.scale = (.95,) * 3
        q = vacio('lapiz', (-3.17, -.55, 0), (0, 0, 1.44), .8); lapiz(q); pelota((3.28, -1.35, .17), .17, rot=(.5, .3, .9)); an, ra = 7.05, 16 / 9
    else:
        mesa(9, 12); W, L = 2.86, 5.06; pila(g, m, 0, W, L, 0); [aro(g, m, -W / 2 + .12 + i * (W - .24) / 21, L / 2 + .06, False) for i in range(22)]; g.location.y = -.13
        hojas = dict(unica=(-W / 2, L / 2 - .13, W, L)); q = vacio('lapiz', (-.35, 2.86, 0), (0, 0, .05), .72); lapiz(q); pelota((1.28, 2.83, .15), .15, rot=(.5, .3, .9)); an, ra = 3.3, 1290 / 2400
    mundo(.5, 0xfff2e2, 0x6a5444); area((-4.2, 3.4, 5.6), (0, 0, 0), 1.7, 430, 0xfff0dc); area((4.5, -2.5, 5), (0, 0, 0), 2.6, 130, 0xd8e8ff); area((0, 5.5, 2.4), (0, 0, 0), 2, 60, 0xffc890)
    d = 22; cam = camara((0, 0, d), (0, 0, 0), 10); cam.rotation_euler = (0, 0, 0); cam.data.sensor_fit = 'HORIZONTAL'; cam.data.angle_x = 2 * math.atan(an / 2 / d); return cam, ra, hojas
def tomar(cual, ancho, muestras):
    cam, ra, hojas = armar(cual); s = bpy.context.scene; h = round(ancho / ra); s.render.film_transparent = False; s.render.use_simplify = True; s.render.simplify_subdivision_render = 1; s.render.resolution_x = ancho; s.render.resolution_y = h; bpy.context.view_layer.update()
    P = lambda x, y: (lambda k: (k.x, 1 - k.y))(pantalla(s, cam, Vector((x, y, .11)))); Z = {}
    for n, (x, y, w, l) in hojas.items(): a, b = P(x, y); c, d = P(x + w, y - l); Z[n] = [round(v, 4) for v in (a, b, c - a, d - b)]
    json.dump(Z, open(f'z-cuaderno-{cual}.json', 'w')); print(Z); sacar(f'r-cuaderno-{cual}.png', ancho, h, muestras)
if __name__ == '__main__': tomar(sys.argv[1], int(sys.argv[2]), int(sys.argv[3]))
