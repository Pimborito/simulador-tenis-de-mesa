"""La figurita del campamento: una carpa de plastilina con el borde de calcomanía, como las de la lámina de Semana 13.
Uso: python3 campamento.py <archivo.webp> [muestras]"""
import math, sys, tempfile
import bpy
from PIL import Image, ImageFilter

NARANJA, OSCURO, CREMA, ROJO, PETROLEO = (.78, .15, .015), (.03, .035, .05), (.86, .66, .38), (.60, .02, .02), (.015, .20, .18)
LADO, BORDE = 288, 8

def plastilina(color):
    m = bpy.data.materials.new('p'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = .52
    ruido, golpe = n.new('ShaderNodeTexNoise'), n.new('ShaderNodeBump'); ruido.inputs['Scale'].default_value = 5; golpe.inputs['Strength'].default_value = .16; golpe.inputs['Distance'].default_value = .12
    l.new(ruido.outputs['Fac'], golpe.inputs['Height']); l.new(golpe.outputs['Normal'], b.inputs['Normal']); return m

def solido(perfil, y0, y1, color, redondeo):
    """Un perfil (x, z) estirado de adelante para atrás, con los bordes redondos."""
    n = len(perfil); v = [(x, y, z) for y in (y0, y1) for x, z in perfil]
    caras = [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    malla = bpy.data.meshes.new('m'); malla.from_pydata(v, [], caras); malla.update(); o = bpy.data.objects.new('o', malla); bpy.context.collection.objects.link(o); o.data.materials.append(plastilina(color))
    b = o.modifiers.new('b', 'BEVEL'); b.width = redondeo; b.segments = 8; b.limit_method = 'ANGLE'
    for p in malla.polygons: p.use_smooth = True
    return o

def tubo(puntos, radio, color):
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = radio; c.bevel_resolution = 6; c.use_fill_caps = True; s = c.splines.new('NURBS'); s.points.add(len(puntos) - 1); s.use_endpoint_u = True; s.order_u = 3
    for p, q in zip(s.points, puntos): p.co = (*q, 1)
    o = bpy.data.objects.new('t', c); bpy.context.collection.objects.link(o); c.materials.append(plastilina(color)); return o

def bola(p, radio, color):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radio, location=p, segments=40, ring_count=24); o = bpy.context.object; bpy.ops.object.shade_smooth(); o.data.materials.append(plastilina(color))

def luz(p, lado, fuerza, color):
    d = bpy.data.lights.new('l', 'AREA'); d.size = lado; d.energy = fuerza; d.color = color; o = bpy.data.objects.new('l', d); bpy.context.collection.objects.link(o); o.location = p
    o.rotation_euler = (-o.location).to_track_quat('-Z', 'Y').to_euler()

def carpa():
    solido([(-1.12, -.8), (1.12, -.8), (0, .82)], -.75, .95, NARANJA, .16)
    solido([(-1.24, -.96), (1.24, -.96), (1.24, -.78), (-1.24, -.78)], -.9, 1.1, PETROLEO, .08)
    solido([(-.56, -.79), (.56, -.79), (0, .38)], -.80, -.66, OSCURO, .03)
    for s in (-1, 1): # las dos puertas, enrolladas a los costados
        tubo([(0, -.84, .43), (s * .27, -.87, -.13), (s * .60, -.88, -.76)], .105, CREMA); bola((s * .335, -.985, -.24), .07, ROJO)
    tubo([(0, -.62, .7), (0, -.62, 1.0), (0, -.62, 1.36)], .045, CREMA); solido([(.03, 1.36), (.03, .98), (.56, 1.17)], -.66, -.58, ROJO, .035)

if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); e = bpy.context.scene; e.render.engine = 'CYCLES'; e.cycles.samples = int(sys.argv[2]) if len(sys.argv) > 2 else 96; e.cycles.use_denoising = True
    e.render.film_transparent = True; e.render.resolution_x = e.render.resolution_y = 640; e.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w'); e.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, .95, .88, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .42
    carpa(); luz((-3.2, -4, 4.4), 2.6, 300, (1, .94, .85)); luz((4, -3, 1.6), 2.4, 90, (.9, .95, 1)); luz((1, 3.5, 3.5), 2, 180, (1, .88, .7))
    c = bpy.data.cameras.new('c'); c.lens = 60; o = bpy.data.objects.new('c', c); e.collection.objects.link(o); o.location = (-2.9, -6.6, 2.1); d = bpy.data.objects.new('mira', None); e.collection.objects.link(d); d.location = (0, .05, .12); r = o.constraints.new('TRACK_TO'); r.target = d; r.track_axis = 'TRACK_NEGATIVE_Z'; r.up_axis = 'UP_Y'; e.camera = o
    with tempfile.TemporaryDirectory() as carpeta:
        e.render.filepath = f'{carpeta}/c.png'; bpy.ops.render.render(write_still=True); im = Image.open(f'{carpeta}/c.png').convert('RGBA'); im.load()
    im = im.crop(im.getchannel('A').point(lambda a: 255 if a > 12 else 0).getbbox()); k = (LADO - 4 * BORDE) / max(im.size); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    hoja = Image.new('RGBA', (LADO, LADO)); hoja.paste(im, ((LADO - im.width) // 2, (LADO - im.height) // 2))
    borde = hoja.getchannel('A').filter(ImageFilter.MaxFilter(2 * BORDE + 1)).filter(ImageFilter.GaussianBlur(2.2)).point(lambda a: max(0, min(255, (a - 90) * 4)))
    salida = Image.new('RGBA', (LADO, LADO), (255, 240, 214, 0)); salida.putalpha(borde); salida.alpha_composite(hoja); salida.save(sys.argv[1], quality=90, method=6)
