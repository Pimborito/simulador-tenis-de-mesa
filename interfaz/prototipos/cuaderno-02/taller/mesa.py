"""La mesa donde se apoya el cuaderno abierto, en PC, vista derecho desde arriba: planta y lápiz a la izquierda, paleta y pelota a la derecha. El medio queda libre: el cuaderno lo pone la página.
Usa las piezas de `placard-01/taller/`, `lata-01/taller/` y el lápiz de `recorrido-01/taller/cuaderno.py` (enlazar los .py en una misma carpeta).
Uso: python3 mesa.py 2560 48. Deja r-mesa-cuaderno.png."""
from taller import *
from lata import mesa
from paleta import paleta, pelota
from cuaderno import lapiz
import random, sys
ANCHO = 7.05  # lo que entra de lado a lado
def hoja(g, m, largo, ancho, giro, sube, z):
    """Una hoja carnosa: nace en el centro, sube y se abre hacia afuera."""
    P = []
    for u in np.linspace(0, 1, 15):
        a = ancho * (math.sin(pi * min(1, u * .93 + .05)) ** .75) * (1 - .25 * u); r = .03 + largo * u; h = z + sube * math.sin(u * 2.1) * largo
        P.append([(r * math.cos(giro) - t * a * math.sin(giro), r * math.sin(giro) + t * a * math.cos(giro), h + .32 * a * t * t + .02) for t in np.linspace(-1, 1, 9)])
    v, f, uv = rejilla(P); o = objeto('hoja-p', v, f, m, uv, padre=g); mod(o, 'SOLIDIFY', thickness=.012); return o
def planta(x, y, esc=1):
    azar = random.Random(4); g = vacio('planta', (x, y, 0), (0, 0, .3), esc); barro = mat('barro', 0xb4582f, .8, bump=('ruido', 40, .25, .003)); tierra = mat('tierra', 0x2a1a10, 1, bump=('ruido', 30, .9, .02))
    cil('maceta', barro, (0, 0, .2), .25, .4, r2=.31, padre=g); tubo('borde', [(.315 * math.cos(a), .315 * math.sin(a), .4) for a in np.linspace(0, 2 * pi, 49)[:-1]], .032, barro, cierra=True, padre=g); cil('tierra', tierra, (0, 0, .375), .29, .02, padre=g)
    verdes = [mat(f'verde-{i}', c, .42, coat=.25, sheen=.1) for i, c in enumerate((0x3f7a2c, 0x5c9a38, 0x86b84a))]
    for aro, (n, largo, ancho, sube) in enumerate(((8, .40, .085, .25), (7, .33, .08, .6), (5, .23, .065, 1.05), (3, .12, .045, 1.5))):
        for i in range(n): hoja(g, verdes[min(2, aro)], largo * azar.uniform(.92, 1.08), ancho, 2 * pi * (i + azar.uniform(-.12, .12)) / n + aro * .5, sube, .39 + aro * .02)
def armar():
    limpiar(); mesa(12, 9); planta(-3.02, 1.3, .95)
    # A escala entre sí: la paleta mide 25 cm, el lápiz 18 y la pelota 4.
    q = vacio('lapiz', (-3.1, -.75, 0), (0, 0, 1.47), .47); lapiz(q)
    r = paleta(); r.location = (3.08, 1.02, .1); r.rotation_euler = (-pi / 2, 0, pi - .2); r.scale = (1.55,) * 3; pelota((3.2, -.52, .125), .125, rot=(.5, .3, .9))
    mundo(.5, 0xfff2e2, 0x6a5444); area((-4.2, 3.4, 5.6), (0, 0, 0), 1.7, 430, 0xfff0dc); area((4.5, -2.5, 5), (0, 0, 0), 2.6, 130, 0xd8e8ff); area((0, 5.5, 2.4), (0, 0, 0), 2, 60, 0xffc890)
    d = 22; cam = camara((0, 0, d), (0, 0, 0), 10); cam.rotation_euler = (0, 0, 0); cam.data.sensor_fit = 'HORIZONTAL'; cam.data.angle_x = 2 * math.atan(ANCHO / 2 / d)
if __name__ == '__main__':
    armar(); s = bpy.context.scene; s.render.film_transparent = False; s.render.use_simplify = True; s.render.simplify_subdivision_render = 1
    sacar('r-mesa-cuaderno.png', int(sys.argv[1]), round(int(sys.argv[1]) * 9 / 16), int(sys.argv[2]))
