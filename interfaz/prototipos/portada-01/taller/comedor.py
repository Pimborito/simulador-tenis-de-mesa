# La mesa del comedor de la pantalla principal: red de libros, paleta, pelotas y, en cada lugar, la camiseta doblada del club de esa vida.
# La mesa es el plano z=0 y `-y` es hacia el que mira. Los carnets los pone la página: acá se guarda dónde cae cada uno.
# Uso (con PYTHONPATH en los talleres de placard-01 y lata-01): python3 comedor.py pc|celular <ancho> <muestras> [club club club | -]
# Con 0 muestras no saca la foto: solo vuelve a calcular dónde caen los carnets, con camiseta al lado (`vida`) o solos en el medio del lugar (`blanco`).
from taller import *
import json, random, sys
from bpy_extras.object_utils import world_to_camera_view as pantalla
from escena import nodo_madera, OSCURO
from paleta import paleta, pelota
from clubes import CLUBES

NOGAL = (0x4b2a16, 0x6b3f22, 0x86552f)
ESC = 2.9  # del molde de la camiseta (medio ancho .2) a la mesa


def doblada(club, x, y, giro, esc=1):
    """La camiseta doblada en rectángulo, con el pecho y el escudo a la vista: la tela del club sobre un almohadón bajo, el cuello y una vuelta de tela abajo."""
    g = vacio('doblada', (x, y, 0), (0, 0, giro), esc); d = CLUBES.get(club, {}); remate = d.get('remate', 0xE9A43A)
    tela = mat('tela-' + club, img=f't-{club}-frente.png', rug=.78, sheen=.25, bump=('uvmalla', (330, 308, 1), .35, .0006))
    W, y1, y0 = .2, .0, -.41
    def capa(h, alto, crece, corre, sem):
        rs = np.random.RandomState(sem); f1, f2 = rs.uniform(0, 6, 2); n = 90; P, UV = [], []
        for i in np.linspace(-1, 1, n):
            fila = []
            for j in np.linspace(-1, 1, n):
                a, b = (math.copysign(1 - (1 - abs(t)) ** 1.6, t) for t in (i, j)); r = max(abs(a), abs(b)); borde = max(0, 1 - r ** 16) ** .5
                px = a * W * (1 + crece); py = (y0 + y1) / 2 + b * (y1 - y0) / 2 * (1 + crece) - corre; k = min(1, 3 * (1 - r))
                arruga = .020 * k * (math.sin(px * 26 + 5 * math.sin(py * 9 + f1)) * .5 + math.sin(py * 21 + px * 13 + f2) * .5)
                esq = 1 - .035 * (abs(a) * abs(b)) ** 6
                fila.append((px * ESC * esq, (py - (y0 + y1) / 2) * ESC * esq, h + alto * borde + arruga)); UV.append(((px + .44) / .88, (py + .8) / .82))
            P.append(fila)
        v, f, _ = rejilla(P); objeto('capa', v, f, tela, np.array(UV), padre=g)
    capa(0, .07, .025, .012, 3); capa(.06, .085, 0, 0, 5)
    # el cuello: por dentro se ve la espalda en sombra; el ribete da toda la vuelta
    zc = .158; q = lambda a, b, z=zc: (a * ESC, (b - (y0 + y1) / 2) * ESC, z)
    frente = [(-.088, -.004), (-.078, -.045), (-.052, -.082), (0, -.118), (.052, -.082), (.078, -.045), (.088, -.004)]; atras = [(.05, .012), (0, .016), (-.05, .012)]
    dentro = mat('dentro-' + club, d.get('oscuro', '#4d0d22'), .9, sheen=.2); vuelta = frente + atras
    objeto('dentro', [q(0, -.03, zc - .001)] + [q(a, b, zc) for a, b in vuelta], [(0, 1 + (i + 1) % len(vuelta), 1 + i) for i in range(len(vuelta))], dentro, padre=g)
    rib = mat('ribete-' + club, remate, .8, sheen=.3); tubo('ribete', [q(a, b, zc + .006) for a, b in frente], .021, rib, padre=g); tubo('ribete', [q(a, b, zc + .004) for a, b in [frente[-1]] + atras + [frente[0]]], .024, rib, padre=g)
    return g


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


def red(y, desde, hasta, pilas, altura):
    rs = random.Random(11); w = (hasta - desde) / pilas; k = 0; tope = []
    for i in range(pilas):
        z = 0
        for _ in range(altura):
            al = rs.uniform(.15, .23); libro(desde + w * (i + .5) + rs.uniform(-.03, .03), y + rs.uniform(-.05, .05), z, w * rs.uniform(.86, .97), rs.uniform(.82, .98), al, rs.uniform(-.045, .045), k); z += al; k += 1 + (rs.random() < .3)
        tope.append((desde + w * (i + .5), z))
    return tope


def comedor(ancho, y0, y1, fondo):
    m = nodo_madera('mesa', NOGAL, 'x', .42, .3, .95); n = round((y1 - y0) / .92); w = (y1 - y0) / n
    for i in range(n): caja('tabla', m, 0, y0 + w * (i + .5), -.09, ancho, w - .008, .18, .02)
    piso = nodo_madera('piso', (0x6d4527, 0x8f6038, 0xa97a4c), 'y', .5, .2); caja('piso', piso, 0, fondo - 6, -4.6, 40, 24, .1, 0)
    # la pared, con zócalo de color, la ventana con la tarde afuera y un cuadro
    caja('pared', mat('pared', 0xe2c79c, .95, bump=('ruido', 30, .15, .01)), 0, fondo, 3, 40, .2, 16, 0); caja('friso', mat('friso', 0x2f6b62, .7), 0, fondo - .12, -.7, 40, .1, 7.6, .02); caja('liston', mat('liston', 0xf0e0bd, .6), 0, fondo - .16, 3.14, 40, .16, .2, .03)
    bl = mat('marco', 0xf4ead3, .5)
    return bl


def luces(k=1):
    mundo(.5, 0xfff0d8, 0x8a6a50); area((-7, 5, 7), (0, 0, 0), 2.6, 1500 * k, 0xffd29a); area((3.5, -7, 8), (0, 0, 0), 5, 520 * k, 0xfff2e2); area((8, 2, 4), (0, 0, 0), 3, 160 * k, 0xcfe0ff)


def mesa_de_juego(ancho, mitad, pilas, altura, pared):
    """La mesa del comedor como una de tenis de mesa, vista desde una punta: la red de libros la cruza de borde a borde, con las dos mitades iguales, y una cinta de papel marca la línea del medio y los bordes."""
    comedor(ancho, -mitad, mitad, mitad + pared); red(0, -ancho / 2, ancho / 2, pilas, altura); c = mat('cinta', 0xf3ead2, .85, bump=('ruido', 14, .4, .004)); largo = 2 * mitad
    caja('cinta', c, 0, 0, .003, .07, largo - .1, .008, .002)
    for x in (-1, 1): caja('cinta', c, x * (ancho / 2 - .09), 0, .003, .09, largo - .1, .008, .002)
    for y in (-1, 1): caja('cinta', c, 0, y * (mitad - .09), .006, ancho - .09, .09, .008, .002)


def acostada(x, y, giro, esc):
    paleta(vacio('pal', (x, y, .047 * esc), (-pi / 2, 0, giro), esc))


# Cada lugar: la camiseta (centro, giro y tamaño), si va, y el carnet (centro, giro, ancho, alto y cuánto se levanta de atrás para leerse mejor).
def pc():
    mesa_de_juego(9.6, 6.2, 7, 4, 4.5); luces(1.1); area((0, 1, 7), (0, 5, 0), 5, 330, 0xffe2b8)
    acostada(-1.7, 3.4, 2.0, 1.7); acostada(1.42, -1.1, -1.35, 1.25); pelota((-.72, -.95, .14), .14, rot=(.4, .3, .5))
    L = [dict(camiseta=(c - .69, -2.5, g, 1.03), carnet=(c + .69, -2.55, r, 1.28, 1.66, .36)) for c, g, r in ((-2.76, .03, .03), (0, -.03, -.02), (2.74, -.03, -.04))]
    return L, dict(desde=(0, -8.8, 5.1), hacia=(0, .1, 0), vertical=36.5, razon=16 / 9, foco=8)
def celular():
    mesa_de_juego(3.9, 4.3, 3, 4, 4.5); luces(1.1); area((0, 1, 8), (0, 4, 0), 4, 300, 0xffe2b8); area((-3, -7, 9), (0, -3, 0), 4, 330, 0xffe9cf)
    acostada(-1.35, 2.0, -1.75, 1.05); pelota((1.15, 1.75, .11), .11, rot=(.4, .3, .5))
    L = [dict(carnet=(0, y, r, w, w * .336, .12)) for y, r, w in ((-1.2, .008, 3.05), (-2.42, -.01, 2.83), (-3.55, .008, 2.62))]
    return L, dict(desde=(0, -8.1, 7.8), hacia=(0, -.35, 0), vertical=45.5, razon=1290 / 2400, foco=11)


def tomar(cual, ancho, muestras, clubes, salida):
    limpiar(); L, c = globals()[cual](); w, h = ancho, round(ancho / c['razon']); cam = camara(c['desde'], c['hacia'], 40); cam.data.sensor_fit = 'VERTICAL'; cam.data.angle_y = math.radians(c['vertical']); cam.data.dof.use_dof = True; cam.data.dof.focus_distance = c['foco']; cam.data.dof.aperture_fstop = .5
    for l, club in zip(L, clubes):
        if club != '-' and 'camiseta' in l: doblada(club, *l['camiseta'])
    s = bpy.context.scene; s.render.film_transparent = False; s.render.use_simplify = True; s.render.simplify_subdivision_render = 1; s.render.resolution_x, s.render.resolution_y = w, h; bpy.context.view_layer.update()
    P = lambda *q: (lambda k: (round(k.x, 5), round(1 - k.y, 5)))(pantalla(s, cam, Vector(q))); esq = dict(vida=[], blanco=[])
    for l in L:
        x, y, g, an, al, alza = l['carnet']; a, b = an / 2, al / 2
        for clave, cx, alza in (('vida', x, alza), ('blanco', (x + l.get('camiseta', (x,))[0]) / 2, .03)): esq[clave].append([P(cx + i * math.cos(g) - j * math.cos(alza) * math.sin(g), y + i * math.sin(g) + j * math.cos(alza) * math.cos(g), .015 + (j + b) * math.sin(alza)) for i, j in ((-a, b), (a, b), (-a, -b), (a, -b))])
    json.dump(esq, open(f'z-comedor-{cual}.json', 'w')); muestras and sacar(salida, w, h, muestras)


if __name__ == '__main__':
    cual, ancho, muestras, *clubes = sys.argv[1:]; tomar(cual, int(ancho), int(muestras), clubes or ['-'] * 3, f'r-comedor-{cual}' + ('-vacia' if clubes in ([], ['-']) else '') + '.png')
