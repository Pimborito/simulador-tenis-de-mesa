"""Sacar una cosa sola de la escena, con lo demás dando luz y sombra: lo que comparten `partes.py` y `personas.py`."""
import time
from pathlib import Path
from cuarto import *

CLASES = dict(piel=(1, 0, 0), oreja=(1, 0, 0), pelo=(1, 0, 0), casquete=(1, 0, 0), remera=(0, 1, 0), ceja=(0, 1, 0), vivo=(0, 0, 1))   # qué pinta la página en cada parte
M = 22; W_ = H_ = 0; D_ = Path('partes'); s = bpy.context.scene; T0 = time.time()


def donde(carpeta, ancho, alto, muestras):
    """A qué carpeta van las fotos, de qué tamaño y con cuántas muestras."""
    global D_, W_, H_, M
    D_, W_, H_, M = Path(carpeta), ancho, alto, muestras; D_.mkdir(parents=True, exist_ok=True); s.render.resolution_x, s.render.resolution_y = W_, H_
falta = lambda n: not (D_ / f'{n}.png').exists()


def revelado(crudo):
    s.view_settings.view_transform = 'Raw' if crudo else 'Khronos PBR Neutral'; s.cycles.max_bounces = 0 if crudo else 7; s.cycles.use_denoising = not crudo
mallas = lambda: [o for o in s.objects if o.type in ('MESH', 'CURVE')]
muebles = lambda: ()   # lo que en una pieza queda delante de la persona y la recorta; lo pone quien lo tiene (la oficina, con su escritorio)
def ver(objetos, tapan=()):
    """Solo se ve `objetos`; `tapan` los recorta y el resto sigue dando luz y sombra."""
    a = set(objetos); b = set(tapan) | set(muebles()) - a
    for o in mallas(): o.visible_camera = o in a or o in b; o.is_holdout = o in b
def recuadro(objetos=None, aire=.008):
    r = s.render; r.use_border = objetos is not None; r.use_crop_to_border = False
    if objetos is None: return
    bpy.context.view_layer.update(); P = [pantalla(s, s.camera, o.matrix_world @ Vector(c)) for o in objetos for c in o.bound_box]; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = max(0, min(q.x for q in P) - aire), min(1, max(q.x for q in P) + aire), max(0, min(q.y for q in P) - aire), min(1, max(q.y for q in P) + aire)
def foto(n, muestras=None, escala=1): sacar(str(D_ / f'{n}.png'), round(W_ * escala), round(H_ * escala), muestras or M); print(f'{time.time() - T0:6.0f} s', n, flush=True)
def clases(n, objetos):
    """Qué color pinta la página en cada punto."""
    planos, antes = {}, []
    for o in objetos:
        for t in o.material_slots:
            m = t.material
            if m.name not in planos and not any(x.type == 'BSDF_PRINCIPLED' for x in m.node_tree.nodes): continue
            if m.name not in planos: q = planos[m.name] = m.copy(); a = q.node_tree; pr = next(x for x in a.nodes if x.type == 'BSDF_PRINCIPLED'); e = a.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = CLASES.get(m.name.split()[0], (0, 0, 0)) + (1,); [a.links.new(e.outputs[0], l.to_socket) for l in list(pr.outputs[0].links)]
            antes.append((t, t.link, m)); t.link = 'OBJECT'; t.material = planos[m.name]
    revelado(True); foto(n, 12); revelado(False)
    for t, l, m in antes: t.link = l; t.material = m
    for q in planos.values(): bpy.data.materials.remove(q)
def parte(n, objetos, tapan=()):
    if not falta(f'{n}-clases'): return
    ver(objetos, tapan); recuadro(objetos); foto(n); clases(f'{n}-clases', objetos)


def forma(n, objetos, tapan):
    """Solo la forma de lo que se ve de `objetos` con `tapan` adelante: vale la transparencia."""
    if not falta(n): return
    m = bpy.data.materials.get('blanco') or bpy.data.materials.new('blanco'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); e = t.nodes.new('ShaderNodeEmission'); t.links.new(e.outputs[0], t.nodes.new('ShaderNodeOutputMaterial').inputs[0])
    for o in objetos:
        if o.name.startswith('Casquete'): continue   # ya es transparente donde no hay pelo
        for q in o.material_slots: q.link = 'OBJECT'; q.material = m
    ver(objetos, tapan); recuadro(objetos); revelado(True); foto(n, 12); revelado(False)
