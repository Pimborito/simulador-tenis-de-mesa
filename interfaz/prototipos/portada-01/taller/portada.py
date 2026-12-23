# Las fotos de la pantalla principal: tres mesas (comedor, club y torneo) con la misma cámara y los mismos lugares.
# La mesa es el plano z=0, la red cruza en y=0 y `-y` es hacia el que mira. Los carnets los pone la página: acá se guarda dónde cae cada uno.
# Uso (con PYTHONPATH en los talleres de placard-01 y lata-01): python3 portada.py comedor|club|torneo pc|celular <ancho> <muestras> [club club club]
# Sin clubes, la mesa sola. Con 0 muestras no saca la foto: solo vuelve a calcular los lugares (`vida`, con la camiseta al lado; `blanco`, solo en el medio).
import importlib, json, sys
from taller import *
from bpy_extras.object_utils import world_to_camera_view as pantalla
from doblada import doblada
from paleta import paleta, pelota

# Cada lugar: la camiseta (centro, giro y tamaño), si va, y el carnet (centro, giro, ancho, alto y cuánto se levanta de atrás para leerse mejor).
# Paletas: la del rival y la tuya son las de cada mesa; la vieja del comedor aparece también en las otras dos.
VISTAS = dict(
    pc=dict(ancho=9.6, mitad=6.2, k=1, pilas=7, rival=(-1.7, 3.1, 2.0, 1.7), tuya=(1.72, -1.1, -1.35, 1.12), vieja=(1.5, 4.9, -1.2, 1.5), pelota=(-.72, -.95, .14), camara=((0, -8.8, 5.1), (0, .1, 0)), vertical=36.5, razon=16 / 9, foco=8,
        lugares=[dict(camiseta=(c - .69, -2.5, g, 1.03), carnet=(c + .69, -2.55, r, 1.28, 1.66, .36)) for c, g, r in ((-2.76, .03, .03), (0, -.03, -.02), (2.74, -.03, -.04))]),
    celular=dict(ancho=3.9, mitad=4.3, k=.406, pilas=3, rival=(-1.35, 2.0, -1.75, 1.05), tuya=None, vieja=(.55, 3.5, -1.3, .85), pelota=None, camara=((0, -8.1, 7.8), (0, -.35, 0)), vertical=45.5, razon=1290 / 2400, foco=11,
        lugares=[dict(carnet=(0, y, r, w, w * .336, .12)) for y, r, w in ((-1.2, .008, 3.05), (-2.42, -.01, 2.83), (-3.55, .008, 2.62))]))
DE_CADA_MESA = dict(comedor='vieja', club='normal', torneo='nueva')


def acostada(estado, x, y, giro, esc):
    """Una paleta sobre la mesa: `vieja` (goma opaca y mango oscuro), `normal` (la del placard) o `nueva` (goma brillante y mango azul)."""
    g = paleta(vacio('pal', (x, y, .047 * esc), (-pi / 2, 0, giro), esc))
    for m in {m for o in g.children_recursive if o.type == 'MESH' for m in o.data.materials}:
        n = m.node_tree.nodes; b = [q for q in n if q.type == 'BSDF_PRINCIPLED'][0]; im = [q for q in n if q.type == 'TEX_IMAGE']; clase = m.name.split('.')[0]
        if estado == 'normal' or not im: continue
        h = n.new('ShaderNodeHueSaturation'); m.node_tree.links.new(im[0].outputs[0], h.inputs['Color']); m.node_tree.links.new(h.outputs[0], b.inputs['Base Color'])
        if estado == 'vieja': h.inputs['Value'].default_value, h.inputs['Saturation'].default_value = (.5, 1.05) if clase == 'goma' else (.6, .8); b.inputs['Coat Weight'].default_value = 0; b.inputs['Roughness'].default_value = .6
        elif clase == 'goma': h.inputs['Value'].default_value = 1.15; b.inputs['Coat Weight'].default_value = .9; b.inputs['Coat Roughness'].default_value = .08
        elif clase.startswith('mango'): h.inputs['Hue'].default_value = .08; h.inputs['Value'].default_value = .8


def tomar(mesa, vista, ancho, muestras, clubes):
    limpiar(); e = VISTAS[vista]; importlib.import_module(mesa).armar(dict(e, vista=vista)); estado = DE_CADA_MESA[mesa]
    for cual in ('rival', 'tuya'):
        if e[cual]: acostada(estado, *e[cual])
    if mesa != 'comedor': acostada('vieja', *e['vieja'])
    if e['pelota']: pelota(e['pelota'], .14, rot=(.4, .3, .5))
    elif mesa == 'comedor': pelota((1.15, 1.75, .11), .11, rot=(.4, .3, .5))
    for l, club in zip(e['lugares'], clubes):
        if 'camiseta' in l: doblada(club, *l['camiseta'])
    cam = camara(*e['camara'], 40); cam.data.sensor_fit = 'VERTICAL'; cam.data.angle_y = math.radians(e['vertical']); cam.data.dof.use_dof = True; cam.data.dof.focus_distance = e['foco']; cam.data.dof.aperture_fstop = .5 if mesa == 'comedor' else .22
    s = bpy.context.scene; w, h = ancho, round(ancho / e['razon']); s.render.film_transparent = False; s.render.use_simplify = True; s.render.simplify_subdivision_render = 1; s.render.resolution_x, s.render.resolution_y = w, h; bpy.context.view_layer.update()
    P = lambda *q: (lambda k: (round(k.x, 5), round(1 - k.y, 5)))(pantalla(s, cam, Vector(q))); esq = dict(vida=[], blanco=[])
    for l in e['lugares']:
        x, y, g, an, al, alza = l['carnet']; a, b = an / 2, al / 2
        for clave, cx, t in (('vida', x, alza), ('blanco', (x + l.get('camiseta', (x,))[0]) / 2, .03)): esq[clave].append([P(cx + i * math.cos(g) - j * math.cos(t) * math.sin(g), y + i * math.sin(g) + j * math.cos(t) * math.cos(g), .015 + (j + b) * math.sin(t)) for i, j in ((-a, b), (a, b), (-a, -b), (a, -b))])
    json.dump(esq, open(f'z-portada-{vista}.json', 'w')); muestras and sacar(f'r-{mesa}-{vista}' + ('-camisetas' if clubes else '') + '.png', w, h, muestras)


if __name__ == '__main__':
    mesa, vista, ancho, muestras, *clubes = sys.argv[1:]; tomar(mesa, vista, int(ancho), int(muestras), clubes)
