"""La cámara, la luz y las fotos. Todas las piezas salen con el mismo encuadre: al apilarlas, encajan."""
from formas import *
import cabeza as _cabeza, cuerpo as _cuerpo, pelos

ANCHO, ALTO, UNIDADES, CENTRO_DE_FOTO, GIRO, INCLINACION = 1000, 1500, 3.62, (0, 0, 1.66), -15, 5
LUCES = [((-3.5, -4, 5.8), 1.3, (1, .80, .62), 540, 3.1), ((3.8, -3.5, 3.3), 1.3, (.70, .88, 1), 255, 3.7), ((-.7, 2.5, 4.1), 1.5, (1, .605, .316), 635, 2.6), ((2, 2, 2.2), 1, (.425, .85, 1), 159, 2)]
CLASES = dict(piel=(1, 0, 0), oreja=(1, 0, 0), pelo=(1, 0, 0), casquete=(1, 0, 0), remera=(0, 1, 0), ceja=(0, 1, 0), vivo=(0, 0, 1))  # qué pinta la página en cada pieza


def preparar():
    e = ESCENA; e.world = bpy.data.worlds.new('Tarde'); e.world.use_nodes = True; f = e.world.node_tree.nodes['Background']; f.inputs[0].default_value = (.63, .75, 1, 1); f.inputs[1].default_value = .33
    e.render.engine = 'CYCLES'; c = e.cycles; c.max_bounces = 5; c.sample_clamp_indirect = 3; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
    e.render.film_transparent = True; e.render.image_settings.file_format = 'PNG'; e.render.image_settings.color_mode = 'RGBA'; revelado()


def revelado(crudo=False):
    v = ESCENA.view_settings; v.look = 'None'; v.view_transform = 'Raw' if crudo else 'AgX'; v.exposure = 0 if crudo else -.05
    if not crudo: v.look = 'AgX - Medium High Contrast'
    ESCENA.cycles.max_bounces = 0 if crudo else 5


def camara_y_luces():
    apunta = lambda desde, hacia: (V(hacia) - V(desde)).to_track_quat('-Z', 'Y'); g, a = rad(GIRO), rad(INCLINACION); d = bpy.data.cameras.new('Cámara'); d.type = 'ORTHO'; d.ortho_scale = UNIDADES; d.clip_end = 150
    lugar = V(CENTRO_DE_FOTO) + 11 * V((sin(g) * cos(a), -cos(g) * cos(a), sin(a))); ESCENA.camera = objeto('Cámara', d, lugar, apunta(lugar, CENTRO_DE_FOTO))
    for desde, alto, tinte, fuerza, r in LUCES: d = bpy.data.lights.new('Luz', 'AREA'); d.energy, d.color, d.shape, d.size = fuerza, tinte, 'DISK', r; objeto('Luz', d, desde, apunta(desde, (0, 0, alto)))


def persona(cuerpo='normal', cara='media', gesto='neutral', sexo='m', pelo=None, anteojos=False, edad='joven', con_barba=None, largo=False, manos='paleta'):
    """Modela la persona y devuelve sus partes: cuerpo, cabeza, barba, pelo y anteojos, cada una con sus objetos."""
    limpiar(); partes = {}; vistos = set()
    def anotar(nombre): nuevos = [o for o in ESCENA.objects if o.type == 'MESH' and o not in vistos]; vistos.update(nuevos); partes[nombre] = nuevos
    lugar, giro = _cuerpo.cuerpo(cuerpo, edad, largo, manos); anotar('cuerpo'); c, filas = _cabeza.cabeza(lugar, giro, cara, gesto, sexo, edad); anotar('cabeza')
    with dentro_de(c):
        if con_barba: _cabeza.barba(filas, con_barba); anotar('barba')
        if pelo: pelos.pelo(pelo); anotar('pelo')
        if anteojos: pelos.anteojos(); anotar('anteojos')
    camara_y_luces(); return partes


def encuadrar(objetos):
    """Se revela solo el recuadro donde está la pieza: el resto de la foto queda vacío y tarda menos."""
    bpy.context.view_layer.update(); m = ESCENA.camera.matrix_world.inverted(); P = [m @ (o.matrix_world @ V(c)) for o in objetos for c in o.bound_box]; r = ESCENA.render; ancho = UNIDADES * ANCHO / ALTO
    r.use_border = True; r.use_crop_to_border = False; borde = lambda x, total: min(1, max(0, x / total + .5))
    r.border_min_x, r.border_max_x = borde(min(p.x for p in P) - .03, ancho), borde(max(p.x for p in P) + .03, ancho); r.border_min_y, r.border_max_y = borde(min(p.y for p in P) - .03, UNIDADES), borde(max(p.y for p in P) + .03, UNIDADES)


def foto(ruta, muestras=40, escala=1):
    r = ESCENA.render; r.resolution_x, r.resolution_y = int(ANCHO * escala), int(ALTO * escala); r.resolution_percentage = 100; r.filepath = str(ruta); ESCENA.cycles.samples = muestras; bpy.ops.render.render(write_still=True)


def pieza(ruta, ver, tapan=(), dan_sombra=(), muestras=40, escala=1, clases=True):
    """La foto de `ver` sola. `tapan`: lo que está adelante la recorta. `dan_sombra`: no se ve, pero le hace sombra. Con `clases`, además `<ruta>-clases.png`: qué parte pinta la página."""
    ver, tapan, dan_sombra = set(ver), set(tapan), set(dan_sombra)
    for o in ESCENA.objects:
        if o.type == 'MESH': o.visible_camera = o in ver or o in tapan; o.is_holdout = o in tapan; o.hide_render = not (o in ver or o in tapan or o in dan_sombra)
    encuadrar(ver); foto(f'{ruta}.png', muestras, escala)
    if not clases: return
    planos, antes = {}, []
    for o in ver:
        for s in o.material_slots:
            m = s.material
            if m.name not in planos:
                q = planos[m.name] = m.copy(); t = q.node_tree; p = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); e = t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = CLASES.get(m.name.split()[0], (0, 0, 0)) + (1,)
                for l in list(p.outputs[0].links): t.links.new(e.outputs[0], l.to_socket)
            antes.append((s, s.link, m)); s.link = 'OBJECT'; s.material = planos[m.name]
    revelado(crudo=True); foto(f'{ruta}-clases.png', 12, escala); revelado()
    for s, l, m in antes: s.link = l; s.material = m
    for q in planos.values(): bpy.data.materials.remove(q)


def silueta(ruta, ver, tapan):
    """Solo la forma de lo que se ve de `ver` con `tapan` adelante: vale la transparencia."""
    blanco = bpy.data.materials.get('blanco') or bpy.data.materials.new('blanco'); blanco.use_nodes = True; t = blanco.node_tree; t.nodes.clear(); e = t.nodes.new('ShaderNodeEmission'); t.links.new(e.outputs[0], t.nodes.new('ShaderNodeOutputMaterial').inputs[0])
    for o in ESCENA.objects:
        if o.type == 'MESH': o.visible_camera = o in ver or o in tapan; o.is_holdout = o in tapan; o.hide_render = not o.visible_camera
    for o in ver:
        if o.name.startswith('Casquete'): continue   # ya es transparente donde no hay pelo
        for s in o.material_slots: s.link = 'OBJECT'; s.material = blanco
    encuadrar(ver); revelado(crudo=True); foto(f'{ruta}.png', 12); revelado()


preparar()
