# Las camisetas dobladas de PC, transparentes y con su sombra, en los tres lugares: la misma imagen sirve para las tres mesas.
# Uso: python3 camisetas.py <ancho de la foto de PC> <muestras> <club>… Deja k-<club>-<lugar>.png y z-camisetas.json con el recuadro de cada lugar.
import json, sys
from PIL import Image
from taller import *
from bpy_extras.object_utils import world_to_camera_view as pantalla
from doblada import doblada
from portada import VISTAS, camara_de

BORDE = .012  # aire alrededor, para que entre la sombra


def tomar(club, w, muestras, tela=None, mapa=False):
    """Con `mapa`, en vez de la foto sale el color de la tela tal cual, sin luz ni sombra (ver camisetas_para_armar.py)."""
    limpiar(); e = VISTAS['pc']; h = round(w / e['razon']); s = bpy.context.scene; s.render.use_simplify = True; s.render.simplify_subdivision_render = 1; s.render.resolution_x, s.render.resolution_y = w, h; cam = camara_de(e, .4)
    G = [doblada(club, *l['camiseta'], tela=tela) for l in e['lugares']]; p = caja('mesa', mat('mesa', 0x808080), 0, 0, -.05, 40, 40, .1, 0); p.is_shadow_catcher = True
    mundo(.75, 0xf8f4ee, 0x9a9088); [area((x, y, 9), (x, y, 0), 5, 420, 0xfff6ea) for x in (-5, 5) for y in (-4, 6)]; area((0, -9, 7), (0, 0, 0), 4, 330, 0xfff4e4); bpy.context.view_layer.update(); R = []
    for g in G:
        q = [pantalla(s, cam, o.matrix_world @ Vector(c)) for o in g.children_recursive for c in o.bound_box]; R.append([min(a.x for a in q) - BORDE, 1 - max(a.y for a in q) - BORDE * 1.6, max(a.x for a in q) + BORDE, 1 - min(a.y for a in q) + BORDE * 1.6])
    R = [[math.floor(a * w) / w, math.floor(b * h) / h, math.ceil(c * w) / w, math.ceil(d * h) / h] for a, b, c, d in R]; P = lambda v: (lambda k: [round(k.x, 5), round(1 - k.y, 5)])(pantalla(s, cam, v)); json.dump(dict(recuadros=R, escudos=[[P(g.matrix_world @ Vector(g['escudo'][i:i + 3])) for i in (0, 3, 6, 9)] for g in G]), open('z-camisetas.json', 'w'))
    if mapa:
        from patrones import solo_color
        s.view_settings.view_transform = 'Raw'; s.cycles.use_denoising = False; p.hide_render = True
        for m in bpy.data.materials:
            solo_color(m)
            if m.name.startswith('dentro'): next(n for n in m.node_tree.nodes if n.type == 'EMISSION').inputs[0].default_value = (1, 0, 0, 1)
    y0, y1 = min(r[1] for r in R), max(r[3] for r in R); s.render.use_border = True; s.render.use_crop_to_border = False; s.render.border_min_x, s.render.border_max_x, s.render.border_min_y, s.render.border_max_y = 0, 1, 1 - y1, 1 - y0
    sacar(f'r-camisetas-{club}.png', w, h, muestras); im = Image.open(f'r-camisetas-{club}.png')
    for i, r in enumerate(R): im.crop([round(v * (w, h)[k % 2]) for k, v in enumerate(r)]).save(f'k-{club}-{i + 1}.png')


if __name__ == '__main__':
    for club in sys.argv[3:]: tomar(club, int(sys.argv[1]), int(sys.argv[2]))
