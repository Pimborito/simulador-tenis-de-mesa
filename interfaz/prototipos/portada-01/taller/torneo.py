# La mesa grande: la de un gran torneo, azul e impecable, con vallas de colores y la tribuna llena. La gente son manchas de color, sin caras; nada lleva marcas ni nombres.
import cairocffi as C
from taller import *
from paleta import guardar_s, pelota, rgb
from reglamentaria import red, tablero

ROPA = (0x8f3440, 0xa8843f, 0x9fa3b0, 0x2c6d86, 0x2c4590, 0x54377e, 0x2d6e5c, 0x9c6238, 0x1b2a4a, 0x8a4a72); PIEL = (0xb99a86, 0xa07c66, 0x7a5444, 0x553a33)


def tribuna(y, x1, z0, filas, k):
    """Filas de gente sentada, cada una más alta y más atrás."""
    rs = np.random.RandomState(5); me = {}
    for clase, colores, r in (('cuerpo', ROPA, .42), ('cabeza', PIEL, .24)):
        for c in colores: bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=r * k, location=(0, -500, 0)); o = bpy.context.object; o.data.materials.append(mat(f'{clase}{c:x}', c, .9)); me[clase, c] = o.data
    grada = mat('grada', 0x1d3354, .8)
    for i in range(filas):
        yy, z = y + i * .95 * k, z0 + i * .72 * k; caja('grada', grada, 0, yy + .3 * k, z - .5 * k, 2 * x1, .95 * k, .5 * k, 0)
        for x in np.arange(-x1, x1, .84 * k):
            if rs.rand() < .07: continue
            x += rs.uniform(-.1, .1) * k; dz = rs.uniform(-.05, .12) * k
            for clase, colores, alto in (('cuerpo', ROPA, 0), ('cabeza', PIEL, .56)): o = bpy.data.objects.new(clase, me[clase, colores[rs.randint(len(colores))]]); o.location = (x, yy, z + dz + alto * k); o.scale = (1, .8, 1.15); bpy.context.scene.collection.objects.link(o)


def vallas(y, x1, z, alto, k):
    c = [mat(f'valla{i}', q, .55) for i, q in enumerate((0x1b4fa3, 0xd8402f, 0xf0ede2, 0x12828c))]; w = 3.4 * k; n = math.ceil(x1 / w)
    for i in range(-n, n + 1): caja('valla', c[i % len(c)], i * w, y, z + alto / 2, w - .08 * k, .12 * k, alto, .02 * k); caja('franja', c[(i + 2) % len(c)], i * w, y - .07 * k, z + alto * .2, w - .08 * k, .03 * k, alto * .14, 0)


def marcador(x, y, z, esc, giro):
    """El tanteador de paletas: dos números grandes y los sets."""
    s = C.ImageSurface(C.FORMAT_RGB24, 1200, 620); c = C.Context(s); c.set_source_rgb(*rgb('#14181f')); c.paint(); c.select_font_face('DejaVu Sans', C.FONT_SLANT_NORMAL, C.FONT_WEIGHT_BOLD)
    for x0, w, t, f, tam in ((40, 400, '10', '#d8402f', 300), (760, 400, '9', '#1b4fa3', 300), (460, 125, '3', '#f0ede2', 150), (615, 125, '3', '#f0ede2', 150)):
        c.set_source_rgb(*rgb(f)); h = 540 if w > 200 else 250; c.rectangle(x0, 40, w, h); c.fill(); c.set_font_size(tam); q = c.text_extents(t); c.set_source_rgb(*rgb('#ffffff' if w > 200 else '#14181f')); c.move_to(x0 + w / 2 - q[2] / 2 - q[0], 40 + h / 2 - q[3] / 2 - q[1]); c.show_text(t)
    guardar_s(s, 't-marcador.png'); g = vacio('marcador', (x, y, z), (-.22, 0, giro), esc); n = mat('marcador-n', 0x14181f, .4); caja('cuerpo', n, 0, .06, .55, 2.1, .1, 1.1, .03, padre=g); v, f, uv = rejilla([[(a, 0, b) for b in (.02, 1.08)] for a in (-1.03, 1.03)]); objeto('cara', v, f, mat('cara', img=os.path.abspath('t-marcador.png'), rug=.5), uv, padre=g)


def armar(e):
    W, M, k = e['ancho'], e['mitad'], e['k']; cel = e['vista'] == 'celular'; tablero(W, M, k, 0x1450a8); red(W, k, (0x14171c, .4, .3))
    piso = -4.8 * k; caja('piso', mat('piso', 0x9c2a38, .75), 0, 10, piso - .05, 80, 80, .1, 0)
    if cel: vallas(M + 2.1, 9, piso, 1.0, .5); tribuna(M + 2.9, 7, -1.5, 15, .5)
    else: vallas(M + 4.2, 19, piso, 2.3, .9); tribuna(M + 5.6, 17, -2.9, 9, .85)
    caja('fondo', mat('fondo', 0x16294a, .9), 0, M + 16, 4, 80, .2, 40, 0)
    marcador(*((1.2, 1.15, 0, .55, -.15) if cel else (3.5, 1.7, 0, 1.0, -.2))); pelota((-.3, 1.1, .11) if cel else (.9, 2.6, .14), .11 if cel else .14, rot=(.4, .3, .5))
    mundo(.55, 0xf6f8ff, 0x9aa4b8); [area((x, y, 11), (x * .5, y * .5, 0), 4, 620, 0xffffff) for x in (-6, 6) for y in (-5, 6)]; area((0, M - 1, 9), (0, M + 9, 0), 8, 620 if not cel else 260, 0xffffff)
