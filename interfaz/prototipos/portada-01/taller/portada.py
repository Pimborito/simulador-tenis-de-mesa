# Las fotos de la pantalla principal: tres mesas (comedor, club y torneo) con la misma cámara y los mismos lugares.
# La mesa es el plano z=0, la red cruza en y=0 y `-y` es hacia el que mira. Los carnets los pone la página: acá se guarda dónde cae cada uno.
# Uso (con PYTHONPATH en `comun/taller` y el taller de lata-01): python3 portada.py comedor|club|torneo pc|celular <ancho> <muestras> [movida|silueta]
# `movida` es la tribuna del torneo en otro momento; `silueta`, lo del club que tapa a las pelotas perdidas.
# Las camisetas van aparte (camisetas.py). Con 0 muestras no saca la foto: solo vuelve a calcular los lugares (`vida`, con la camiseta al lado; `blanco`, solo en el medio).
import importlib, json, sys
from taller import *
from bpy_extras.object_utils import world_to_camera_view as pantalla
from paleta import pelota
from paletas import acostada

# Cada lugar: la camiseta (centro, giro y tamaño), si va, y el carnet (centro, giro, ancho, alto y cuánto se levanta de atrás para leerse mejor).
# `rival` y `tuya` son las dos paletas; cómo son depende de la mesa.
VISTAS = dict(
    pc=dict(ancho=9.6, mitad=6.2, k=1, pilas=7, rival=(-1.7, 3.1, 2.0, 1.7), tuya=(1.72, -1.1, -1.35, 1.12), pelota=(-.72, -.95, .14), franja=.24, camara=((0, -8.8, 5.1), (0, .1, 0)), vertical=36.5, razon=16 / 9, foco=8,
        lugares=[dict(camiseta=(c - .69, -2.5, g, 1.03), carnet=(c + .69, -2.55, r, 1.28, 1.66, .36)) for c, g, r in ((-2.76, .03, .03), (0, -.03, -.02), (2.74, -.03, -.04))]),
    celular=dict(ancho=3.9, mitad=4.3, k=.406, pilas=3, rival=(-1.35, 2.0, -1.75, 1.05), tuya=None, pelota=(1.15, 1.75, .11), franja=.24, camara=((0, -8.1, 7.8), (0, -.35, 0)), vertical=45.5, razon=1290 / 2400, foco=11,
        lugares=[dict(carnet=(0, y, r, w, w * .336, .12)) for y, r, w in ((-1.2, .008, 3.05), (-2.42, -.01, 2.83), (-3.55, .008, 2.62))]))
DE_CADA_MESA = dict(comedor='vieja', club='normal', torneo='nueva')


def camara_de(e, foco):
    cam = camara(*e['camara'], 40); cam.data.sensor_fit = 'VERTICAL'; cam.data.angle_y = math.radians(e['vertical']); cam.data.dof.use_dof = True; cam.data.dof.focus_distance = e['foco']; cam.data.dof.aperture_fstop = foco; return cam


def matriz(cam, razon):
    """Doce números que llevan un punto de la mesa a la foto: la página calcula (a, b, c) = matriz · (x, y, z, 1) y el punto cae en (a / c, b / c), de 0 a 1."""
    V = np.array(cam.matrix_world.inverted()); ty = math.tan(cam.data.angle_y / 2); w = -V[2]; return [round(float(q), 6) for q in (*(.5 * w + V[0] / (2 * ty * razon)), *(.5 * w - V[1] / (2 * ty)), *w)]


def silueta(mesa, vista, ancho, muestras):
    """Solo lo que está delante de las pelotas perdidas, transparente alrededor: la página lo usa para taparlas."""
    limpiar(); e = dict(VISTAS[vista], vista=vista); m = importlib.import_module(mesa); m.adelante(e); mundo(1); camara_de(e, .22); sacar(f'r-{mesa}-{vista}-silueta.png', ancho, round(ancho / e['razon']), muestras)


def tomar(mesa, vista, ancho, muestras, momento=0):
    """`momento` 1, solo en el torneo: la franja de arriba con la tribuna movida."""
    limpiar(); e = VISTAS[vista]; puntos = importlib.import_module(mesa).armar(dict(e, vista=vista, momento=momento)) or {}; estado = DE_CADA_MESA[mesa]
    for cual in ('rival', 'tuya'):
        if e[cual]: acostada(estado, *e[cual])
    if mesa != 'comedor' and vista == 'pc': pelota(e['pelota'], e['pelota'][2], rot=(.4, .3, .5))  # la del comedor rueda: la dibuja la página
    cam = camara_de(e, .5 if mesa == 'comedor' else .22)
    s = bpy.context.scene; w, h = ancho, round(ancho / e['razon']); s.render.film_transparent = False; s.render.use_simplify = True; s.render.simplify_subdivision_render = 1; s.render.resolution_x, s.render.resolution_y = w, h; bpy.context.view_layer.update()
    P = lambda *q: (lambda k: (round(k.x, 5), round(1 - k.y, 5)))(pantalla(s, cam, Vector(q))); esq = dict(vida=[], blanco=[])
    for l in e['lugares']:
        x, y, g, an, al, alza = l['carnet']; a, b = an / 2, al / 2
        for clave, cx, t in (('vida', x, alza), ('blanco', (x + l.get('camiseta', (x,))[0]) / 2, .03)): esq[clave].append([P(cx + i * math.cos(g) - j * math.cos(t) * math.sin(g), y + i * math.sin(g) + j * math.cos(t) * math.cos(g), .015 + (j + b) * math.sin(t)) for i, j in ((-a, b), (a, b), (-a, -b), (a, -b))])
    json.dump(dict(esq, camara=matriz(cam, e['razon']), pelota=e['pelota']), open(f'z-portada-{vista}.json', 'w')); json.dump({n: [P(*q) for q in p] for n, p in puntos.items()}, open(f'z-puntos-{mesa}-{vista}.json', 'w'))
    if momento: s.render.use_border = s.render.use_crop_to_border = True; s.render.border_min_x, s.render.border_max_x, s.render.border_min_y, s.render.border_max_y = 0, 1, 1 - e['franja'], 1
    muestras and sacar(f'r-{mesa}-{vista}' + ('-movida' if momento else '') + '.png', w, h, muestras)


if __name__ == '__main__':
    mesa, vista, ancho, muestras, *que = sys.argv[1:]; silueta(mesa, vista, int(ancho), int(muestras)) if que == ['silueta'] else tomar(mesa, vista, int(ancho), int(muestras), len(que))
