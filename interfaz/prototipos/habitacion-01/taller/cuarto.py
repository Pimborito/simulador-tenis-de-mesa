"""Las cosas de la habitación del jugador. Dónde va cada una y desde dónde se mira lo dice pieza.py.

Coordenadas: x a la derecha, y hacia arriba, z hacia el que mira; `p` las pasa a Blender. El suelo es y=0.
"""
import sys, json, math
import formas as F          # tiene que ir primero: arranca Blender de cero
import sentado as S
from taller import *
from escena import nodo_madera, bolso, botella, p
import escena, lata as Lt
from paleta import paleta, pelota, fuente, rgb, guardar_s
import cairocffi as C
from bpy_extras.object_utils import world_to_camera_view as pantalla

escena.CLUB = CLUB = 'tmr'
CLARO, MEDIO, NOGAL = (0xa8683a, 0xc98a52, 0xdca56c), (0x7d3f22, 0x9c5730, 0xb56c3f), (0x5a2c18, 0x78401f, 0x8f5229)
FICHA = {}
SENTADOS = []   # todo lo de la persona que está ahora en la cama
FICHA_CLUB = {}   # lo que cambia con el club
EXTRA = {}   # lo que se gana: las medallas, la copa y la bandera argentina
PARTES = {}   # las mallas del personaje: cuerpo (con el celular), cabeza, pelo y anteojos


def c3(m, x, y, z, w, h, d, r=.012, padre=None, seg=3): return caja('c', m, *p(x, y, z), w, d, h, r, seg, padre)
def grupo(n, x, y, z, giro=0, esc=1): g = vacio(n, p(x, y, z), (0, 0, giro), esc); return g
def dentro(g, antes):
    """Cuelga de `g` lo que se modeló desde `antes`, sin moverlo."""
    for o in [o for o in bpy.context.scene.objects if o not in antes and o.parent is None and o is not g]: o.parent = g


def preparar():
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 7; c.diffuse_bounces = 4; c.glossy_bounces = 3; c.sample_clamp_indirect = 5
    s.view_settings.view_transform = 'Khronos PBR Neutral'; s.render.film_transparent = True; s.render.image_settings.color_mode = 'RGBA'; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; s.render.use_simplify = True; s.render.simplify_subdivision_render = 1


# ---------- dibujos ----------
def lienzo(w, h, fondo): s = C.ImageSurface(C.FORMAT_RGB24, w, h); c = C.Context(s); c.set_source_rgb(*rgb(fondo)); c.paint(); return s, c
def parque(n='t-parque.png'):
    """Parqué en espiga: 1 metro son 520 px."""
    N = 3700; s, c = lienzo(N, N, '#6b3a1e'); rs = np.random.RandomState(4); a, l = 62, 310; c.translate(N / 2, N / 2); c.rotate(pi / 4); tonos = ('#c98a50', '#bd7c44', '#d39a60', '#b8743d', '#cf9257', '#c4844b')
    def tabla(x, y, w, h):
        t = rgb(tonos[rs.randint(6)]); c.rectangle(x + 1.6, y + 1.6, w - 3.2, h - 3.2); c.set_source_rgb(*t); c.fill_preserve(); c.save(); c.clip()
        for _ in range(11):
            u = rs.rand(); c.set_source_rgba(*rgb('#6d3a18' if rs.rand() < .7 else '#f0c48c'), rs.uniform(.08, .26)); c.set_line_width(rs.uniform(.8, 3)); d = rs.uniform(-6, 6)
            if w > h: c.move_to(x, y + u * h); c.curve_to(x + w * .3, y + u * h + d, x + w * .6, y + u * h - d, x + w, y + u * h + d)
            else: c.move_to(x + u * w, y); c.curve_to(x + u * w + d, y + h * .3, x + u * w - d, y + h * .6, x + u * w + d, y + h)
            c.stroke()
        c.restore()
    for i in range(-70, 70):
        for j in range(-12, 13): x, y = i * a + j * l, i * a - j * l; tabla(x, y, l, a); tabla(x, y + a, a, l) if True else None
    guardar_s(s, n)
def cielo(n='t-cielo.png'):
    """Lo que se ve por la ventana: casas bajas, tanques de agua y árboles."""
    w, h = 1500, 1100; s, c = lienzo(w, h, '#ffffff'); g = C.LinearGradient(0, 0, 0, h * .75); g.add_color_stop_rgb(0, *rgb('#7fc4e6')); g.add_color_stop_rgb(.6, *rgb('#cfe9ee')); g.add_color_stop_rgb(1, *rgb('#ffe9c2')); c.set_source(g); c.paint()
    for x, y, r in ((300, 240, 60), (370, 215, 80), (460, 245, 60), (1050, 330, 50), (1115, 305, 70), (1190, 335, 48)): c.set_source_rgba(1, 1, 1, .85); c.arc(x, y, r, 0, 7); c.fill()
    for x, a, y, col, te in ((-20, 330, 640, '#e8b98a', '#b5543a'), (330, 260, 560, '#f0dcb8', '#8c4a34'), (610, 340, 660, '#c9d6c4', '#b5543a'), (960, 250, 590, '#e9a57e', '#7d4030'), (1220, 320, 650, '#f3e3c3', '#b5543a')):
        c.set_source_rgb(*rgb(col)); c.rectangle(x, y, a, 600); c.fill(); c.set_source_rgb(*rgb(te)); c.rectangle(x - 14, y - 26, a + 28, 34); c.fill()
        for i in (0, 1): c.set_source_rgb(*rgb('#4d7d8c')); c.rectangle(x + 45 + i * (a - 160), y + 70, 66, 92); c.fill()
        c.set_source_rgb(*rgb('#dfe5e6')); c.rectangle(x + a * .6, y - 105, 74, 80); c.fill()
    for x, y, r in ((120, 890, 180), (420, 960, 200), (760, 900, 190), (1090, 960, 200), (1400, 890, 200)):
        for k, col in enumerate(('#3f7d4b', '#5b9b55', '#7db862')): c.set_source_rgb(*rgb(col)); c.arc(x - k * 25, y - k * 30, r * (1 - .22 * k), 0, 7); c.fill()
    guardar_s(s, n)
def bandera(n='t-bandera.png'):
    w, h = 1200, 760; s, c = lienzo(w, h, '#6fc1e6'); c.set_source_rgb(*rgb('#fffaf0')); c.rectangle(0, h / 3, w, h / 3); c.fill(); c.translate(w / 2, h / 2); c.set_source_rgb(*rgb('#f0a92c'))
    for i in range(16): c.save(); c.rotate(i / 16 * 2 * pi); c.move_to(-9, -50); c.line_to(0, -96); c.line_to(9, -50); c.fill(); c.restore()
    c.arc(0, 0, 52, 0, 7); c.fill(); guardar_s(s, n)
def alfombra(n='t-alfombra.png'):
    w, h = 2000, 1300; s, c = lienzo(w, h, '#a63f33')
    for m, g, col in ((40, 16, '#fbe6c4'), (78, 7, '#f0a94c'), (250, 10, '#fbe6c4')): c.set_source_rgb(*rgb(col)); c.set_line_width(g); c.rectangle(m, m, w - 2 * m, h - 2 * m); c.stroke()
    c.set_source_rgb(*rgb('#8a2d2a')); c.rectangle(262, 262, w - 524, h - 524); c.fill()
    def rombo(x, y, a, b, col): c.set_source_rgb(*rgb(col)); c.move_to(x - a, y); c.line_to(x, y - b); c.line_to(x + a, y); c.line_to(x, y + b); c.close_path(); c.fill()
    for i in range(13):
        for y in (164, h - 164): rombo(180 + i * (w - 360) / 12, y, 56, 56, '#f0a94c' if i % 2 else '#1f6a6c'); rombo(180 + i * (w - 360) / 12, y, 26, 26, '#fbe6c4')
    for i in range(1, 7):
        for x in (164, w - 164): rombo(x, 164 + i * (h - 328) / 7, 56, 56, '#f0a94c' if i % 2 else '#1f6a6c'); rombo(x, 164 + i * (h - 328) / 7, 26, 26, '#fbe6c4')
    for i, x in enumerate((520, 1000, 1480)): rombo(x, h / 2, 230, 230, '#1f6a6c'); rombo(x, h / 2, 170, 170, '#f0a94c'); rombo(x, h / 2, 110, 110, '#a63f33'); rombo(x, h / 2, 50, 50, '#fbe6c4')
    guardar_s(s, n)
def foto(n, k):
    """Una foto del corcho: la mesa de tenis de mesa, de lejos y sin nadie que se reconozca."""
    w, h = 420, 500; s, c = lienzo(w, h, '#fffaf0'); c.set_source_rgb(*rgb(('#2a5d8a', '#e0913f', '#2f7a63')[k])); c.rectangle(28, 28, w - 56, 340); c.fill(); c.set_source_rgb(*rgb(('#d9a45f', '#8c4a34', '#d9a45f')[k])); c.rectangle(28, 260, w - 56, 108); c.fill()
    if k == 1: c.set_source_rgb(*rgb('#f7c64a')); c.arc(w / 2, 170, 62, 0, 7); c.fill(); c.rectangle(w / 2 - 16, 225, 32, 60); c.fill(); c.rectangle(w / 2 - 60, 280, 120, 26); c.fill()
    else:
        c.set_source_rgb(*rgb('#0f4a66' if k else '#13614f')); c.move_to(110, 215); c.line_to(310, 215); c.line_to(370, 300); c.line_to(50, 300); c.fill(); c.set_source_rgb(1, 1, 1); c.set_line_width(5); c.move_to(80, 255); c.line_to(340, 255); c.stroke(); c.arc(250, 140, 12, 0, 7); c.fill()
    guardar_s(s, n)
def tapa_del_album(n='t-album.png'):
    w, h = 1300, 1700; s, c = lienzo(w, h, '#7a1235'); 
    for i in range(24): c.set_source_rgb(*rgb('#8f1a44' if i % 2 else '#7a1235')); c.move_to(w / 2, 1050); c.arc(w / 2, 1050, 1700, i / 24 * 2 * pi, (i + 1) / 24 * 2 * pi); c.fill()
    c.set_source_rgb(*rgb('#ffb83c')); c.set_line_width(20); c.rectangle(60, 60, w - 120, h - 120); c.stroke(); c.rectangle(130, 210, w - 260, 270); c.fill(); fuente(c, 'MI ÁLBUM', w / 2, 400, 178, '#7a1235')
    for x, y, a, col in ((400, 900, -.14, '#4095c6'), (900, 860, .12, '#1f7a6c'), (640, 1290, .03, '#e8862c')):
        c.save(); c.translate(x, y); c.rotate(a); c.set_source_rgb(*rgb('#fff6e2')); c.rectangle(-190, -240, 380, 480); c.fill(); c.set_source_rgb(*rgb(col)); c.rectangle(-160, -210, 320, 350); c.fill(); c.set_source_rgb(*rgb('#d9281f')); c.arc(0, -60, 92, 0, 7); c.fill(); c.set_source_rgb(*rgb('#e6b877')); c.rectangle(-20, 25, 40, 90); c.fill(); c.set_source_rgb(1, 1, 1); c.arc(100, -140, 26, 0, 7); c.fill(); c.restore()
    guardar_s(s, n)
def tapa_del_cuaderno(n='t-cuaderno.png'):
    w, h = 1100, 1450; s, c = lienzo(w, h, '#1c5b4a'); c.set_source_rgba(1, 1, 1, .05)
    for i in range(-10, 40): c.rectangle(i * 70, 0, 26, h); c.fill()
    c.set_source_rgb(*rgb('#fff4da')); c.rectangle(210, 330, w - 380, 400); c.fill(); c.set_source_rgb(*rgb('#7a1235')); c.set_line_width(12); c.rectangle(236, 356, w - 432, 348); c.stroke(); fuente(c, 'MI', 565, 510, 130, '#17262c'); fuente(c, 'SEMANA', 565, 645, 130, '#17262c')
    guardar_s(s, n)
def dibujos():
    parque(); cielo(); bandera(); alfombra(); [foto(f't-foto{k}.png', k) for k in range(3)]; tapa_del_album(); tapa_del_cuaderno()
def lamina(m, w, h, padre=None, onda=0, frente=True, n=24):
    """Una hoja con dibujo. De frente: en x y z de Blender, mirando a -y. Si no, acostada."""
    P = []
    for u in np.linspace(0, 1, n):
        P.append([((u - .5) * w, -onda * math.sin(u * 9 + v * 2) * (1 - v * .5), (v - .5) * h) if frente else ((u - .5) * w, (v - .5) * h, onda * math.sin(u * 7 + v * 3)) for v in np.linspace(0, 1, n)])
    v, f, uv = rejilla(P); return objeto('lamina', v, f, m, uv, padre=padre)

def colgada(m, w, h, padre):
    """La bandera del club: cuelga de la vara, con pliegues que se abren hacia abajo. La pinta la página, así que es gris."""
    P = [[((u - .5) * w, -.004 - (.004 + .020 * (1 - v)) * (1 + math.sin(u * 17 + .6 * math.sin(v * 3))), (v - .5) * h - .010 * (1 - v) * math.sin(u * 17 + 1)) for v in np.linspace(0, 1, 40)] for u in np.linspace(0, 1, 90)]
    v, f, uv = rejilla(P); return objeto('tela', v, f, m, uv, padre=padre)


# ---------- el cuarto ----------
def cama(x, z, an=1.36, la=2.36):
    g = vacio('cama'); antes = set(bpy.context.scene.objects); ro = nodo_madera('cama', MEDIO, 'x'); rv = nodo_madera('cama-v', MEDIO, 'z'); cl = nodo_madera('cama-c', CLARO, 'x'); ry = nodo_madera('cama-y', CLARO, 'y')
    zc, zp = z - la / 2, z + la / 2
    for sx in (-1, 1):
        c3(rv, x + sx * (an / 2 - .0), .66, zc + .05, .10, 1.32, .10, .03); c3(rv, x + sx * (an / 2 - .05), .10, zp - .08, .09, .20, .09, .02); c3(ry, x + sx * (an / 2 - .01), .22, z, .05, .17, la - .06, .02)
    for i in range(4): c3(cl, x, .52 + i * .2, zc + .05, an - .06, .185, .045, .025)
    c3(ro, x, 1.32, zc + .05, an + .10, .07, .12, .03); c3(cl, x, .22, zp - .02, an + .02, .17, .05, .02)
    sa = mat('sabana', 0xfff3dc, .95, sheen=.2); c3(sa, x, .36, z + .03, an - .05, .19, la - .14, .07, seg=6)
    # el acolchado: cae a los costados y a los pies, con pliegues
    az = mat('acolchado', 0x1d5470, .92, sheen=.45, bump=('malla', 60, .25, .004)); ce = mat('acolchado2', 0x7cc4c4, .92, sheen=.4, bump=('malla', 60, .25, .004)); ma = mat('acolchado3', 0xfff0d2, .92, sheen=.3)
    a2 = an / 2 + .035; z0, z1 = zc + .62, zp + .035; y0 = .475
    # todo sigue la misma forma: arriba, casi plano; al llegar al borde, dobla y cae con pliegues, y da la vuelta a los pies con las esquinas redondas
    R, lados = .07, z1 - z0 - .07; largo = 2 * lados + 2 * (a2 - R) + pi * R; arriba = lambda u, z: .021 + .007 * math.sin(u * 5 + z * 4) * (1 - u ** 4); pliegue = lambda l, b: .011 * math.sin(l * 15) * max(0, -b) / .3
    perfil = [(-.045 + .045 * math.sin(t), .021 - .046 * (1 - math.cos(t))) for t in np.linspace(0, pi / 2, 7)] + [(.004 * k, -.025 - .031 * k) for k in range(1, 10)]
    def franja(za, zb, e, m):
        """Una tela atravesada en la cama, de un costado al otro, `e` por encima del acolchado."""
        P = []; e_ = e + .013   # al costado, por fuera del grueso de la caída
        for z in np.linspace(za, zb, max(3, round((zb - za) / .02))): P.append([p(x - a2 - a - e_ - pliegue(z - z0, b), y0 + b, z) for a, b in perfil[:0:-1]] + [p(x + (a2 - .045) * u, y0 + arriba(u, z) + e, z) for u in np.linspace(-1, 1, 40)] + [p(x + a2 + a + e_ + pliegue(largo - z + z0, b), y0 + b, z) for a, b in perfil[1:]])
        v, f, uv = rejilla(P); mod(objeto('franja', v, f, m, uv), 'SOLIDIFY', thickness=max(.004, e * .8), offset=0)
    camino = [((-a2, z0 + l), (-1, 0), l) for l in np.linspace(0, lados, 60)] + [((-a2 + R - R * math.cos(t), z1 - R + R * math.sin(t)), (-math.cos(t), math.sin(t)), lados + R * t) for t in np.linspace(.1, pi / 2 - .1, 8)] + [((u, z1), (0, 1), lados + R * pi / 2 + u + a2 - R) for u in np.linspace(-a2 + R, a2 - R, 46)] + [((a2 - R + R * math.sin(t), z1 - R + R * math.cos(t)), (math.sin(t), math.cos(t)), largo - lados - R * (pi / 2 - t)) for t in np.linspace(.1, pi / 2 - .1, 8)] + [((a2, z0 + l), (1, 0), largo - l) for l in np.linspace(lados, 0, 60)]
    v, f, uv = rejilla([[p(x + cx + nx * (a + pliegue(l, b)), y0 + b, cz + nz * (a + pliegue(l, b))) for a, b in perfil] for (cx, cz), (nx, nz), l in camino]); mod(objeto('caída', v, f, az, uv), 'SOLIDIFY', thickness=.012, offset=-1)
    v, f, uv = rejilla([[p(x + (a2 - .044) * u, y0 + arriba(u, z), z) for u in np.linspace(-1, 1, 40)] for z in np.linspace(z0, z1 - .044, 60)]); objeto('tapa', v, f, az, uv)
    franja(z0 - .02, z0 + .30, .016, ce)
    for d in (.34, .40): franja(z0 + d, z0 + d + .03, .004, ma)
    for d in (.12, .18): franja(z1 - d - .03, z1 - d, .004, ma)
    def almohada(cx, cy, cz, w, h, d, giro, m):
        P = []
        for u in np.linspace(-1, 1, 40):
            P.append([]); 
            for t in np.linspace(0, 2 * pi, 40, endpoint=False): b = math.cos(t); q = (1 - abs(u) ** 5) ** .5 * (1 - abs(b) ** 5) ** .35; P[-1].append((u * w / 2 * (1 - .05 * abs(b)), b * d / 2 * (1 - .06 * abs(u)), math.copysign(abs(math.sin(t)) ** .8, math.sin(t)) * h / 2 * (1 - abs(u) ** 5) ** .5))
        v, f, uv = rejilla(P, cierra_v=True); o = objeto('almohada', v, f, m, uv); o.location = p(cx, cy, cz); o.rotation_euler = giro; mod(o, 'SUBSURF', levels=1, render_levels=1); return o
    almohada(x, .58, zc + .34, an * .82, .26, .52, (.32, 0, 0), sa); almohada(x - an * .16, .76, zc + .40, .56, .22, .50, (1.02, .1, .18), mat('almohadon', 0xf0a22e, .9, sheen=.5, bump=('malla', 70, .4, .005)))
    dentro(g, antes); return dict(g=g, techo=y0 + .035, x=x, pies=zp, cabecera=zc)


def escritorio(x, z, an, objetos):
    """@returns la altura de la tapa."""
    cl = nodo_madera('mesa', CLARO, 'x'); me = nodo_madera('mesa-v', MEDIO, 'z'); la = mat('laton', 0xe0a43c, .28, 1); Y = .86; d = .86
    c3(cl, x, Y - .04, z, an, .08, d, .025); c3(me, x, Y - .115, z, an - .10, .08, d - .10, .01)
    for s in (-1, 1): c3(me, x - an / 2 + .09, .37, z + s * (d / 2 - .10), .085, .74, .085, .015)
    xc = x + an / 2 - .36; c3(me, xc, .40, z, .58, .72, d - .12, .015)
    for i in range(3): c3(cl, xc, .17 + i * .235, z + d / 2 - .05, .52, .21, .035, .012); c3(la, xc, .185 + i * .235, z + d / 2 - .02, .15, .022, .03, .008)
    return Y


def silla(x, z, giro):
    g = grupo('silla', x, 0, z, giro); m = nodo_madera('silla', MEDIO, 'z'); t = mat('tapizado', 0x1a6f6c, .85, sheen=.5, bump=('malla', 90, .4, .004))
    for a in (-1, 1):
        for b in (-1, 1): tubo('pata', [(a * .23, b * .22, 0), (a * .18, b * .17, .48)], .028, m, padre=g)
        tubo('respaldo', [(a * .19, -.18, .46), (a * .205, -.225, .72), (a * .20, -.27, .97)], .024, m, padre=g)
    caja('asiento', t, 0, 0, .50, .54, .52, .11, .05, 6, padre=g); o = caja('esp', t, 0, -.25, .86, .52, .08, .25, .038, 6, padre=g); o.rotation_euler = (.16, 0, 0)


def laptop(x, y, z, giro, k=1):
    g = grupo('laptop', x, y, z, giro, k); al = mat('aluminio', 0xaeb6bd, .32, .85); ne = mat('teclas', 0x1a1d24, .5); bi = mat('bisel', 0x0d0f14, .25, coat=.6)
    caja('base', al, 0, 0, .018, .72, .48, .034, .014, 5, padre=g); caja('hueco', ne, 0, .06, .0355, .62, .235, .003, .001, padre=g)
    for i in range(5):
        for j in range(14): caja('t', bi, -.286 + j * .044, .158 - i * .046, .039, .038, .039, .007, .004, 2, padre=g)
    caja('pad', mat('pad', 0x98a1a9, .3, .7), 0, -.145, .0355, .21, .13, .003, .001, padre=g)
    t = vacio('tapa', (0, .235, .034), (-.24, 0, 0), padre=g); caja('tapa', al, 0, .012, .235, .72, .022, .47, .014, 5, padre=t); caja('bisel', bi, 0, -.001, .235, .70, .006, .45, .003, padre=t)
    m = bpy.data.materials.new('pantalla'); m.use_nodes = True; n = m.node_tree.nodes; b = n['Principled BSDF']; i = n.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(os.path.abspath('t-pantalla.png')); l = m.node_tree.links; l.new(i.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = .85; b.inputs['Base Color'].default_value = (0, 0, 0, 1); b.inputs['Roughness'].default_value = .2
    q = lamina(m, .655, .41, padre=t); q.location = (0, -.0055, .238); return g


def cuaderno(x, y, z, giro, k=1):
    g = grupo('cuaderno', x, y, z, giro, k); w, h = .38, .50; ta = mat('tapa-c', img='t-cuaderno.png', rug=.5, coat=.25); ve = mat('tapa-l', 0x1c5b4a, .5, coat=.2); ho = mat('hojas-c', 0xf6ead0, .9); al = mat('alambre-c', 0x3a3f45, .3, 1)
    caja('abajo', ve, 0, 0, .006, w, h, .010, .004, padre=g); caja('hojas', ho, .004, 0, .030, w - .018, h - .018, .040, .003, padre=g); caja('arriba', ve, 0, 0, .055, w, h, .010, .004, padre=g); q = lamina(ta, w - .006, h - .006, padre=g, frente=False, n=2); q.location = (0, 0, .0606)
    for i in range(17): yy = -h / 2 + .03 + i * (h - .06) / 16; tubo('aro', [(-w / 2 + .012 + .026 * math.cos(a), yy, .031 + .042 * math.sin(a)) for a in np.linspace(0, 2 * pi, 12, endpoint=False)], .0042, al, cierra=True, padre=g, n=4)
    l = vacio('lapiz', (.09, -.02, .078), (0, 0, -.95), padre=g); a = mat('lapiz', 0xf0a52a, .35, coat=.5); cil('l', a, (0, 0, 0), .0145, .30, 'x', seg=6, padre=l); cil('p', mat('madera-l', 0xeecb9b, .7), (-.17, 0, 0), .0145, .045, 'x', r2=.003, padre=l).rotation_euler = (0, -pi / 2, 0); cil('f', mat('ferula', 0xc9ced2, .25, 1), (.16, 0, 0), .0155, .03, 'x', padre=l); cil('g', mat('goma-l', 0xd8443a, .7), (.185, 0, 0), .0145, .028, 'x', bisel=.004, padre=l); return g


def album(x, y, z, giro, k=1):
    g = grupo('album', x, y, z, giro, k); w, h = .50, .64; b = mat('tapa-a', 0x7a1235, .45, coat=.35); ho = mat('hojas-a', 0xefe4cc, .9, bump=('onda', (1, 1, 160), .5, .003))
    caja('abajo', b, 0, 0, .008, w, h, .014, .005, padre=g); caja('hojas', ho, .008, 0, .038, w - .03, h - .03, .05, .003, padre=g); caja('lomo', b, -w / 2 + .008, 0, .038, .02, h, .07, .008, padre=g); caja('arriba', b, 0, 0, .069, w, h, .014, .005, padre=g); q = lamina(mat('tapa-ai', img='t-album.png', rug=.62, coat=.08), w - .012, h - .012, padre=g, frente=False, n=2); q.location = (0, 0, .0768)
    for i, (a, c, d) in enumerate(((.05, 0x4095c6, .3), (-.10, 0x1f7a6c, -.2))): o = caja('figu', mat('borde-f', 0xfff6e2, .5), w / 2 + .07 + .03 * i, -h / 2 + .12 + .13 * i, .004 + .003 * i, .11, .145, .003, .001, padre=g); o.rotation_euler = (0, 0, d); o = caja('figu', mat(f'figu{i}', c, .4), w / 2 + .07 + .03 * i, -h / 2 + .12 + .13 * i, .0065 + .003 * i, .088, .115, .002, .001, padre=g); o.rotation_euler = (0, 0, d)
    return g


def la_lata(x, y, z, radio, nivel, giro=0):
    """La lata de ahorros de verdad, abierta, con lo que tenga adentro, y la tapa apoyada al lado."""
    if not os.path.exists('t-lata.png'): Lt.texturas()
    g = grupo('lata', x, y, z, giro, radio); Lt.tarro(g); Lt.contenido(nivel, vacio('cont', padre=g), json.load(open(f'caida-{nivel}.json')) if nivel else None); return g


def comoda(x, z, an=1.04, al=.80, pr=.50):
    """La cómoda, contra la pared del fondo. @returns el grupo y la altura de la tapa."""
    g = grupo('comoda', x, 0, z); me = nodo_madera('comoda', NOGAL, 'z', .4, .3); mh = nodo_madera('comoda-h', NOGAL, 'x', .4, .3); cl = nodo_madera('comoda-c', MEDIO, 'x', .4, .3); la = mat('laton', 0xe0a43c, .28, 1); B = lambda m, x, y, z, w, h, d, r=.012: caja('c', m, x, y, z, w, d, h, r, 3, g)
    # en su lugar: x a lo ancho, -y hacia el frente, z hacia arriba
    B(me, 0, 0, al / 2 + .02, an, al - .16, pr); B(mh, 0, -.012, al - .03, an + .08, .06, pr + .07, .022); B(mh, 0, -.006, .10, an - .02, .05, pr - .01)
    for a in (-1, 1):
        for b in (-1, 1): B(me, a * (an / 2 - .06), b * (pr / 2 - .06), .05, .08, .10, .08, .015)
    alto = (al - .22) / 3
    for i in range(3):
        zc = .14 + alto * (i + .5)
        for ancho, xc in ([(an - .10, 0)] if i < 2 else [((an - .12) / 2, -(an - .08) / 4), ((an - .12) / 2, (an - .08) / 4)]):   # abajo, dos cajones enteros; arriba, dos chicos
            B(cl, xc, -pr / 2 - .012, zc, ancho, alto - .025, .035, .012)
            for q in ((-.24, .24) if ancho > .6 else (0,)): cil('perilla', la, (xc + q, -pr / 2 - .045, zc), .026, .03, 'y', bisel=.008, padre=g)
    return g, al


def portarretrato(x, y, z, giro, k=1):
    g = grupo('porta', x, y, z, giro, k); t = vacio('t', (0, 0, .15), (-.20, 0, 0), padre=g); caja('marco', nodo_madera('porta', CLARO, 'x', esc=3), 0, .012, 0, .25, .022, .30, .012, 4, padre=t); q = lamina(mat('porta-f', img='t-foto0.png', rug=.4, coat=.4), .19, .23, padre=t, n=2); q.location = (0, -.002, 0); return g


def planta(x, y, z, k=1, sem=1):
    g = grupo('planta', x, y, z, 0, k); ba = mat('maceta', 0xc8623c, .8, bump=('ruido', 30, .2, .004)); ti = mat('tierra', 0x33201a, 1); rs = np.random.RandomState(sem)
    cil('m', ba, (0, 0, .09), .085, .18, r2=.115, padre=g); cil('m2', ba, (0, 0, .19), .128, .045, bisel=.01, padre=g); cil('t', ti, (0, 0, .20), .112, .03, padre=g)
    ve = [mat(f'hoja{i}', c, .5, coat=.25, coatr=.3) for i, c in enumerate((0x2f7d55, 0x4f9b4c, 0x74ad48))]
    for i in range(17):
        a = i * 2.4 + rs.uniform(-.2, .2); L = rs.uniform(.17, .30); inc = rs.uniform(.25, 1.15); P = []
        for t in np.linspace(0, 1, 12):
            r = L * t * math.sin(inc * (.55 + .7 * t)); h = L * t * math.cos(inc * (.35 + .8 * t)); w = .040 * math.sin(pi * min(1, t * .93 + .07)) ** .8
            P.append([((r) * math.cos(a) - q * w * math.sin(a), r * math.sin(a) + q * w * math.cos(a), .21 + h + abs(q) * .010) for q in (-1, -.5, 0, .5, 1)])
        v, f, uv = rejilla(P); o = objeto('hoja', v, f, ve[rs.randint(3)], uv, padre=g); mod(o, 'SOLIDIFY', thickness=.005)


def velador(x, y, z, giro=0):
    g = grupo('velador', x, y, z, giro); m = mat('velador', 0x176864, .35, .2, coat=.6); la = mat('laton', 0xe0a43c, .28, 1); cil('base', m, (0, 0, .022), .125, .044, bisel=.012, padre=g); tubo('brazo', [(0, 0, .04), (-.05, 0, .16), (-.10, 0, .32)], .015, m, padre=g); tubo('brazo', [(-.10, 0, .32), (.02, 0, .43), (.13, 0, .51)], .015, m, padre=g); cil('art', la, (-.10, 0, .32), .032, .05, 'y', padre=g)
    h = vacio('pant', (.17, 0, .50), (0, -.42, 0), padre=g); A = np.linspace(0, 2 * pi, 49); v, f, uv = rejilla([[(r * math.cos(a), r * math.sin(a), zz) for r, zz in ((.03, .10), (.055, .085), (.075, .03), (.155, -.09))] for a in A]); o = objeto('pantalla', v, f, m, uv, padre=h); mod(o, 'SOLIDIFY', thickness=.008)
    b = mat('foco', 0xfff0c8, .4); b.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = lin(0xffdf9e); b.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 6; q = F.bpy; cil('foco', b, (0, 0, -.045), .045, .06, bisel=.02, padre=h)
    l = bpy.data.lights.new('foco', 'POINT'); l.energy = 9; l.color = lin(0xffc880)[:3]; l.shadow_soft_size = .06; o = bpy.data.objects.new('foco', l); o.location = (0, 0, -.12); o.parent = h; bpy.context.scene.collection.objects.link(o)


def libros(x, y, z, anchos, giro=0, sem=0):
    g = grupo('libros', x, y, z, giro); rs = np.random.RandomState(sem); a = 0; cols = (0xc23a30, 0x1f6a6c, 0xf0a52a, 0x274a78, 0xf3e3c3, 0x7a1235, 0x4d9a7c); do = mat('filete', 0xffe0a0, .4, .4)
    for i, w in enumerate(anchos):
        h = rs.uniform(.27, .36); c = cols[(i + sem) % 7]; m = mat(f'lib{c}', c, .6, coat=.2); caja('libro', m, a + w / 2, 0, h / 2, w - .004, .20, h, .008, padre=g)
        for q in (.05, .075, h - .05): caja('fil', do, a + w / 2, -.1005, q, w * .8, .002, .006, 0, padre=g)
        a += w


def corcho(x, y, z, an=.96, al=.60):
    g = grupo('corcho', x, y, z); m = nodo_madera('marco-c', MEDIO, 'x'); mv = nodo_madera('marco-cv', MEDIO, 'z'); caja('c', mat('corcho', 0xc58a55, .95, bump=('ruido', 90, .8, .006)), 0, 0, 0, an, .03, al, 0, padre=g)
    for s in (-1, 1): caja('m', m, 0, -.01, s * al / 2, an + .07, .05, .05, .012, padre=g); caja('m', mv, s * an / 2, -.008, 0, .046, .046, al - .04, .010, padre=g)
    for i, (dx, dz, a, q) in enumerate(((-.31, .04, .10, 't-foto0.png'), (-.07, -.05, -.06, None), (.13, .07, .05, 't-foto1.png'), (.34, -.03, -.08, 't-foto2.png'))):
        o = lamina(mat(f'f{i}', 0xf8d872, .8, img=q) if q else mat('nota', 0xf8d872, .8), .19 if q else .17, .226 if q else .17, padre=g, onda=.002); o.location = (dx, -.024, dz); o.rotation_euler = (0, a, 0); h = .10 if q else .07; F_ = mat(f'pin{i%3}', (0xd8382e, 0x1f7a9a, 0xf0a52a)[i % 3], .25, coat=.8)
        bm = cil('pin', F_, (dx + a * h, -.036, dz + h), .013, .02, 'y', bisel=.005, padre=g)
        if not q:
            for k in range(4): caja('r', mat('tinta', 0x3a4a68, .8), dx, -.0275, dz + .02 - k * .028, .11, .001, .005, 0, padre=g)


def medallas(x, y, z, cuantas=3):
    g = grupo('medallas', x, y, z); suyas = []; caja('perchero', nodo_madera('perch', MEDIO, 'x'), 0, 0, 0, .20 + .15 * cuantas, .05, .085, .018, padre=g)
    for i in range(cuantas):
        dx = (i - (cuantas - 1) / 2) * .16; c, ci = ((0xf0b23a, 0x2f86bd), (0xc9d0d6, 0xc6342c), (0xc07a3e, 0x1f7a6c))[i % 3]; h = .36 + .05 * (i % 2); t = mat(f'cinta{i}', ci, .75); me = mat(f'med{i}', c, .28, 1)
        cil('g', mat('laton', 0xe0a43c, .28, 1), (dx, -.04, 0), .014, .05, 'y', padre=g)
        for s in (-1, 1): v, f, uv = rejilla([[(dx + s * q + w, -.045 - .004 * (s > 0), -zz) for w in (-.013, .013)] for q, zz in ((.018, -.01), (.05, h * .45), (.004, h))]); o = objeto('cinta', v, f, t, uv, padre=g, suave=False); mod(o, 'SOLIDIFY', thickness=.004); suyas.append(o)
        suyas += [cil('m', me, (dx, -.05, -h - .055), .066, .020, 'y', bisel=.005, padre=g), cil('m', me, (dx, -.06, -h - .055), .045, .008, 'y', bisel=.002, padre=g)]
    return suyas


def adornos_de_pared(e):
    ma = nodo_madera('varilla', NOGAL, 'x'); D = e['D']
    x, y, an, al = e['bandera']; FICHA['bandera'] = g = grupo('bandera', x, y, -D / 2 + .045); FICHA_CLUB['bandera'] = b = colgada(mat('tela-c', 0xe7e7e7, .85, sheen=.3), an, al, g)
    cil('vara', ma, (0, 0, al / 2), .022, an + .16, 'x', padre=g); pu = mat('laton', 0xe0a43c, .28, 1); [cil('punta', pu, (s * (an / 2 + .095), 0, al / 2), .034, .05, 'x', bisel=.014, padre=g) for s in (-1, 1)]; tubo('cordon', [(-an / 2 - .03, 0, al / 2 + .02), (0, .02, al / 2 + .17), (an / 2 + .03, 0, al / 2 + .02)], .007, mat('hilo-b', 0xf0c070, .6), n=6, padre=g); cil('clavo', pu, (0, .0, al / 2 + .17), .018, .05, 'y', padre=g)
    x, y = e['argentina']; b = lamina(mat('tela-b', img='t-bandera.png', rug=.9, sheen=.3), .56, .36, onda=.008); b.location = p(x, y, -D / 2 + .03); EXTRA['argentina'] = [b, cil('v', ma, p(x, y + .187, -D / 2 + .035), .013, .64, 'x')]
    EXTRA['medallas'] = medallas(*e['medallas'], -D / 2 + .05); corcho(e['corcho'][0], e['corcho'][1], -D / 2 + .03)
    x, y, an = e['estante']; c3(nodo_madera('estante', CLARO, 'x'), x, y, -D / 2 + .16, an, .055, .32, .014)
    for s in (-1, 1): c3(nodo_madera('mens', MEDIO, 'z'), x + s * an * .38, y - .08, -D / 2 + .09, .04, .13, .16, .012)
    libros(x - an / 2 + .06, y + .028, -D / 2 + .15, (.055, .045, .07, .05, .06, .045), sem=2); planta(x + an / 2 - .17, y + .028, -D / 2 + .16, .72, 5)
    # una copa y un tubo de pelotas
    t = EXTRA['copa'] = grupo('copa', x + an * .04, y + .028, -D / 2 + .16); o = mat('oro', 0xf0b23a, .22, 1); caja('pie', nodo_madera('pie-c', NOGAL, 'x', esc=3), 0, 0, .03, .13, .13, .06, .01, padre=t); A = np.linspace(0, 2 * pi, 40); v, f, uv = rejilla([[(r * math.cos(a), r * math.sin(a), zz) for r, zz in ((.045, .06), (.016, .085), (.014, .12), (.05, .15), (.085, .21), (.09, .29), (.08, .29), (.06, .2), (.001, .17))] for a in A]); objeto('copa', v, f, o, uv, padre=t)
    for s in (-1, 1): tubo('asa', [(s * .085, 0, .27), (s * .135, 0, .265), (s * .13, 0, .21), (s * .07, 0, .185)], .008, o, padre=t)


COLORES_DE_MUESTRA = dict(remera='8a1a3c', vivo='ffb83c', pelo='4a2818', ceja='2e1a10', casquete='4a2818', piel='eaa878', oreja='c98256', short='1b2f52')
def persona(x, z, asiento, giro, quien=dict(cuerpo='normal', cara='media', gesto='sonriente', sexo='m', pelo='copete'), colores=COLORES_DE_MUESTRA, **pose):
    for o in SENTADOS: bpy.data.objects.remove(o, do_unlink=True)
    al_entrar = set(bpy.context.scene.objects); F._padre[0] = None; F.TINTES.update(colores); raiz, (tronco, lugar, g), partes = S.sentado(**quien, **pose); antes = set(bpy.context.scene.objects); k = .69
    ne = mat('tel', 0x15181f, .22, .3, coat=.8); bo = mat('tel-b', 0x9aa3ab, .25, 1); t = vacio('telefono', lugar, g.to_euler(), padre=tronco)
    caja('borde', bo, 0, 0, .0, .285, .044, .50, .030, 6, padre=t); caja('lomo', ne, 0, -.006, .0, .272, .044, .487, .028, 6, padre=t); caja('cam', bo, -.07, -.032, .165, .10, .014, .10, .02, 5, padre=t)
    pa = mat('tel-p', 0x0d1f24, .2, coat=.6); b = pa.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = lin(0x8fe3dc); b.inputs['Emission Strength'].default_value = .7; caja('pantalla', pa, 0, .0235, 0, .252, .004, .466, .002, 3, padre=t)
    for dx, dz in ((-.092, .187), (-.048, .143)): cil('l', ne, (dx, -.041, dz), .018, .012, 'y', padre=t)
    raiz.location = p(x, asiento - k * (S.CADERA - .150) * tronco.scale.z, z); raiz.scale = (k,) * 3; raiz.rotation_euler = (0, 0, giro); FICHA['celular'] = t; partes['cuerpo'] += [o for o in bpy.context.scene.objects if o not in antes and o.type == 'MESH']; PARTES.clear(); PARTES.update(partes); SENTADOS[:] = [o for o in bpy.context.scene.objects if o not in al_entrar]; return raiz


def familia(g): return [o for o in [g] + escena.hijos(g) if o.type in ('MESH', 'CURVE')]


def bordes(vista, w, h, cuales=None, muestras=20):
    s = bpy.context.scene; s.world.node_tree.nodes['Background'].inputs[1].default_value = 0; s.cycles.max_bounces = 0
    for l in [o for o in s.objects if o.type == 'LIGHT']: l.hide_render = True
    s.cycles.use_denoising = False; todos = [o for o in s.objects if o.type in ('MESH', 'CURVE')]
    for n, g in FICHA.items():
        if cuales and n not in cuales: continue
        mios = set(familia(g))
        for o in todos: o.is_holdout = o not in mios
        sacar(f'b-{vista}-{n}.png', w, h, muestras)

