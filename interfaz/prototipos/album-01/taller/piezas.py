# Las piezas con las que se arma cada figurita: copas de torno, medallas, estrellas, laureles, globo, libros…
# Cada una entra más o menos en un cubo de -1 a 1; `-y` es hacia el que mira y `z` es arriba.
from taller import *
import json
import cairocffi as C
from paleta import paleta, pelota, guardar_s, rgb, vetas

COLOR = dict(oro=0xE9AE2E, plata=0xCFD6DD, bronce=0xB66A32)
CELESTE, BLANCO, BORDO, VERDE, AMBAR, NEGRO = 0x6CB4EE, 0xF7F5EE, 0x7A1235, 0x14615C, 0xF0A830, 0x17181D

def m_(clave, *a, **k):
    """Un material por clave: si ya está, se reusa."""
    return bpy.data.materials.get(clave) or mat(clave, *a, **k)
def metal(cual, rug=.2): return m_(f'metal-{cual}-{rug}', COLOR[cual], rug, 1)
def liso(color, rug=.4, coat=.5): return m_(f'liso-{color:x}-{rug}-{coat}', color, rug, coat=coat)
def tela(color): return m_(f'tela-{color:x}', color, .9, sheen=.4, bump=('ruido', 120, .3, .003))
def madera(nombre='t-figu-madera.png', base='#8a4a24'):
    if not os.path.exists(nombre): vetas(nombre, base, '#4d230d', '#c07a42', sem=5)
    return m_(nombre, img=nombre, rug=.35, coat=.5, coatr=.2)

def torno(perfil, m, padre=None, p=(0, 0, 0), n=96):
    """Gira un perfil de pares (radio, alto) alrededor del eje vertical."""
    A = np.linspace(0, 2 * pi, n + 1)
    v, f, uv = rejilla([[(r * math.cos(a), r * math.sin(a), z) for r, z in perfil] for a in A])
    o = objeto('torno', v, f, m, uv, padre=padre); o.location = p
    mod(o, 'WELD', merge_threshold=1e-4)
    return o
def curva(puntos, n=14):
    """Alisa un perfil: pasa una curva por los puntos."""
    from scipy.interpolate import splprep, splev
    P = np.array(puntos, float); t, _ = splprep(P.T, s=0, k=min(3, len(P) - 1)); q = np.array(splev(np.linspace(0, 1, n * len(P)), t)).T
    q[:, 0] = np.maximum(q[:, 0], .0005); return [tuple(x) for x in q]
def placa(contorno, grosor, m, padre=None, p=(0, 0, 0), rot=(0, 0, 0), bisel=.02):
    """Un contorno plano (x, z) con espesor, centrado en y."""
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, -grosor / 2, z)) for x, z in contorno])
    r = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)], vec=(0, grosor, 0)); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bisel: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if abs(e.verts[0].co.y - e.verts[1].co.y) < 1e-7], offset=bisel, segments=3, profile=.5, affect='EDGES')
    me = bpy.data.meshes.new('placa'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('placa', me); bpy.context.scene.collection.objects.link(o); me.materials.append(m); o.location = p; o.rotation_euler = rot; o.parent = padre
    return o
def estrella2d(r, dentro=.42, puntas=5, giro=0): return [((r if i % 2 == 0 else r * dentro) * math.sin(i * pi / puntas + giro), (r if i % 2 == 0 else r * dentro) * math.cos(i * pi / puntas + giro)) for i in range(2 * puntas)]
def estrella(r, m, padre=None, p=(0, 0, 0), alto=.16):
    """Estrella con lomo: cada punta es una arista."""
    B = estrella2d(r); v = [(0, -alto, 0), (0, alto, 0)] + [(x, 0, z) for x, z in B]; n = len(B)
    f = [t for i in range(n) for t in ((0, 2 + i, 2 + (i + 1) % n), (1, 2 + (i + 1) % n, 2 + i))]
    o = objeto('estrella', v, f, m, suave=False, padre=padre); o.location = p; mod(o, 'BEVEL', width=.012 * r / .5, segments=2); return o
def bola(p, r, m, padre=None, esc=(1, 1, 1), rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=r, location=p, rotation=rot); o = bpy.context.object; o.scale = esc; bpy.ops.object.shade_smooth(); o.data.materials.append(m); o.parent = padre; return o

def pedestal(padre, z=-1, r=.42, alto=.34, m=None, chapa='oro'):
    """Base de copa: dos escalones oscuros con una chapita. Devuelve dónde termina."""
    m = m or liso(0x1D1416, .25, 1)
    torno([(0.001, z), (r, z), (r, z + alto * .42), (r * .97, z + alto * .46), (r * .8, z + alto * .5), (r * .78, z + alto * .96), (r * .74, z + alto), (.001, z + alto)], m, padre)
    c = metal(chapa); a = math.radians(26); q = r * .81
    v, f, uv = rejilla([[(q * math.sin(t), -q * math.cos(t), zz) for zz in (z + alto * .6, z + alto * .88)] for t in np.linspace(-a, a, 14)]); objeto('chapa', v, f, c, uv, padre=padre)
    return z + alto
def asa(padre, m, s, puntos, r=.035): return tubo('asa', [(s * x, 0, z) for x, z in puntos], r, m, padre=padre, suaviza=14)
PIE_DEL_ASA = dict(clasica=[(.66, .55), (.52, .56), (.36, .46)], honda=[(.72, .60), (.60, .61), (.42, .57)], fina=[(.66, .55), (.48, .56), (.30, .52)])  # por dónde vuelve a la copa, según su forma
def copa(padre, cual, z0=-1, alto=2, ancho=.58, asas=True, base=True, forma='clasica'):
    m = metal(cual); z = pedestal(padre, z0, .40 * ancho / .58, .32 * alto / 2, chapa=cual) if base else z0; h = z0 + alto - z; X = lambda r, t: (r * ancho / .58, z + t * h)
    FORMAS = dict(
        clasica=[(.001, 0), (.24, 0), (.235, .025), (.10, .07), (.06, .16), (.085, .2), (.115, .225), (.085, .25), (.06, .28), (.10, .33), (.30, .42), (.46, .56), (.54, .74), (.56, .93), (.60, 1)],
        honda=[(.001, 0), (.26, 0), (.25, .03), (.09, .09), (.055, .26), (.10, .31), (.055, .36), (.08, .44), (.34, .5), (.52, .62), (.60, .8), (.66, .95), (.70, 1)],
        fina=[(.001, 0), (.22, 0), (.21, .02), (.07, .06), (.05, .18), (.09, .22), (.05, .26), (.09, .34), (.24, .44), (.33, .6), (.37, .8), (.42, 1)])
    P = curva([X(*q) for q in FORMAS[forma][1:]]); borde = P[-1]
    interior = [(borde[0] - .035, borde[1]), (borde[0] - .05, borde[1] - .03), *[(max(.001, r - .035), zz) for r, zz in P[::-1] if zz > z + h * .45], (.001, z + h * .46)]
    torno([(.001, z)] + P + interior, m, padre); tubo('labio', [((borde[0] - .016) * math.cos(a), (borde[0] - .016) * math.sin(a), borde[1]) for a in np.linspace(0, 2 * pi, 40, endpoint=False)], .024, m, cierra=True, padre=padre)
    if asas:
        k = ancho / .58
        for s in (-1, 1): asa(padre, m, s, [(.50 * k, z + h * .92), (.72 * k, z + h * 1.0), (.90 * k, z + h * .90), (.88 * k, z + h * .70), *[(r * k, z + h * t) for r, t in PIE_DEL_ASA[forma]]])
    return borde
def tapa_de_copa(padre, cual, borde, remate='pelota'):
    r, z = borde; m = metal(cual); torno(curva([(r * 1.02, z), (r * .98, z + .05), (r * .72, z + .13), (r * .3, z + .2), (r * .12, z + .25), (r * .1, z + .3), (.02, z + .31)]), m, padre)
    if remate == 'pelota': pelota((0, 0, z + .42), .13, padre, rot=(.3, .2, .4))
    else: estrella(.2, m, padre, (0, 0, z + .47), .06)
def medalla(padre, cual, cinta, p=(0, 0, -.38), r=.52, dibujo='estrella', largo=1.15, abre=.36, rot=(0, 0, 0)):
    """Medalla colgada de su cinta. `cinta` son los colores de las franjas, de un borde al otro."""
    g = vacio('medalla', p, rot, padre=padre); m = metal(cual, .24)
    o = torno([(.001, .045), (r * .74, .045), (r * .78, .04), (r * .80, .06), (r * .86, .062), (r * .88, .046), (r * .93, .046), (r * .95, .066), (r * .99, .06), (r, .03), (r, -.03), (r * .98, -.05), (.001, -.05)], m, g); o.rotation_euler = (pi / 2, 0, 0)
    for i in range(36): a = i / 36 * 2 * pi; bola((r * .905 * math.cos(a), -.05, r * .905 * math.sin(a)), r * .022, m, g)
    if dibujo == 'estrella': estrella(r * .56, m, g, (0, -.045, 0), .07)
    elif dibujo == 'paletas':
        paletas_cruzadas(g, m, r * .98, (0, -.045, -r * .06)); bola((0, -.05, r * .5), r * .09, m, g)
    elif dibujo == 'llama': placa([(x * r * .5, z * r * .6) for x, z in LLAMA], .07, m, g, (0, -.05, -r * .05), bisel=.012)
    tubo('argolla', [(.09 * math.cos(a), 0, r + .05 + .09 * math.sin(a)) for a in np.linspace(0, 2 * pi, 16, endpoint=False)], .018, m, cierra=True, padre=g)
    n = len(cinta); w = .30
    for s in (1, -1):
        for i, c in enumerate(cinta):
            u0, u1 = (i / n - .5) * w, ((i + 1) / n - .5) * w; P = []
            for t in np.linspace(0, 1, 20):
                x = s * abre * t ** .9; z = r + .1 + t * largo; q = .55 + .45 * min(1, t * 3); y = -.02 * s - .03 + .05 * math.sin(t * 3)
                P.append([(x + u * q * .95, y, z + u * -s * .28 * q) for u in (u0, u1)])
            v, f, uv = rejilla(P); q = objeto('cinta', v, f, tela(c), uv, padre=g); mod(q, 'SOLIDIFY', thickness=.012)
    return g
LLAMA = [(0, 1), (.18, .62), (.1, .4), (.36, .55), (.55, .1), (.5, -.35), (.28, -.7), (0, -.8), (-.3, -.68), (-.5, -.3), (-.46, .05), (-.25, .3), (-.2, .1), (-.08, .35), (-.12, .7)]
def silueta_paleta(padre, m, alto, p, giro, grosor=.03):
    k = alto; H = [(.30 * k * math.cos(a), .2 * k + .31 * k * math.sin(a)) for a in np.linspace(-1.35, pi + 1.35, 40)]; H += [(-.055 * k, -.14 * k), (-.065 * k, -.46 * k), (.065 * k, -.46 * k), (.055 * k, -.14 * k)]
    return placa(H, grosor, m, padre, p, (0, giro, 0), .008)
def paletas_cruzadas(padre, m, alto, p, grosor=.03):
    for s in (-1, 1): silueta_paleta(padre, m, alto, (p[0] + s * .17 * alto, p[1] - grosor * .7 * (s > 0), p[2]), s * .62, grosor)
def hoja_laurel(padre, m, p, giro, largo=.17):
    """Una hoja con nervio, acostada sobre el plano del frente."""
    P = [[(largo * u, -.012 - .03 * (1 - abs(v)) - .02 * math.sin(u * pi), v * largo * .24 * math.sin(pi * u ** .8)) for v in np.linspace(-1, 1, 7)] for u in np.linspace(0.001, .999, 12)]
    v, f, uv = rejilla(P); o = objeto('laurel', v, f, m, uv, padre=padre); o.location = p; o.rotation_euler = (0, -giro, 0); mod(o, 'SOLIDIFY', thickness=.012); return o
def laureles(padre, m, r, p=(0, 0, 0), desde=-1.25, hasta=1.12, n=11, largo=None):
    """Dos ramas que abrazan lo que está en el medio."""
    g = vacio('laureles', p, padre=padre); largo = largo or r * .30
    for s in (-1, 1):
        A = np.linspace(desde, hasta, 24); arco = lambda a, k=1: (s * r * k * math.cos(a), 0, r * k * math.sin(a)); tubo('rama', [arco(a) for a in A], .016 * r / .8, m, padre=g)
        for i, a in enumerate(np.linspace(desde + .12, hasta, n)):
            t = a + pi / 2
            for lado in (-.55, .55): d = t + lado * -1; hoja_laurel(g, m, arco(a), d if s > 0 else pi - d, largo * (1 - .25 * i / n))
        hoja_laurel(g, m, arco(hasta), hasta + pi / 2 if s > 0 else pi / 2 - hasta, largo * .8)
    return g
def corona(padre, cual, r=.72, alto=.8, p=(0, 0, -.5), puntas=8):
    g = vacio('corona', p, padre=padre); m = metal(cual); N = puntas * 24; aba = lambda z: 1 + .16 * z / alto
    P = []
    for i in range(N + 1):
        a = i / N * 2 * pi; t = abs(((i / N * puntas) % 1) - .5) * 2; top = alto * (.42 + .58 * (1 - t) ** 1.25)
        P.append([(r * aba(z) * math.cos(a - pi / 2 ), r * aba(z) * math.sin(a - pi / 2), z) for z in np.linspace(0, top, 10)])
    v, f, uv = rejilla(P); o = objeto('corona', v, f, m, uv, padre=g); mod(o, 'WELD', merge_threshold=1e-4); mod(o, 'SOLIDIFY', thickness=.045, offset=0); mod(o, 'BEVEL', width=.012, segments=2)
    for z in (0, .2): tubo('aro', [((r + .012) * aba(z) * math.cos(a), (r + .012) * aba(z) * math.sin(a), z) for a in np.linspace(0, 2 * pi, 40, endpoint=False)], .04, m, cierra=True, padre=g)
    for i in range(puntas):
        a = (i + .5) / puntas * 2 * pi - pi / 2; bola((r * 1.17 * math.cos(a), r * 1.17 * math.sin(a), alto + .04), .065, m, g)
        for k, c in ((0, 0xC4161C), (.5, 0x178A83)): b = a + k * 2 * pi / puntas; bola(((r + .03) * 1.02 * math.cos(b), (r + .03) * 1.02 * math.sin(b), .1), .055, m_(f'gema{c:x}', c, .05, coat=1), g, (1, 1, .8))
    bola((0, 0, .14), r * .98, tela(BORDO), g, (1, 1, .62)); return g
def globo(padre, r=.72, p=(0, 0, .15), mar=0x1C5F8E, tierra='#e9c46a', pie=None):
    """El mapa sale de Natural Earth (dominio público)."""
    f = f't-globo-{mar:x}.png'
    if not os.path.exists(f):
        T = json.load(open('land-110m.json')); e, t = T['transform']['scale'], T['transform']['translate']; W, H = 2048, 1024
        arcos = []
        for a in T['arcs']:
            x = y = 0; q = []
            for dx, dy in a: x += dx; y += dy; q.append(((x * e[0] + t[0] + 180) / 360 * W, (90 - y * e[1] - t[1]) / 180 * H))
            arcos.append(q)
        s = C.ImageSurface(C.FORMAT_RGB24, W, H); c = C.Context(s); c.set_source_rgb(*rgb(f'#{mar:06x}')); c.paint(); c.set_source_rgba(1, 1, 1, .16); c.set_line_width(2)
        for i in range(24): c.move_to(i * W / 24, 0); c.line_to(i * W / 24, H); c.stroke()
        for i in range(12): c.move_to(0, i * H / 12); c.line_to(W, i * H / 12); c.stroke()
        for geo in T['objects']['land']['geometries']:
            for pol in geo['arcs']:
                for anillo in pol:
                    pts = [q for i in anillo for q in (arcos[i] if i >= 0 else arcos[~i][::-1])]; c.move_to(*pts[0]); [c.line_to(*q) for q in pts[1:]]; c.close_path()
        c.set_source_rgb(*rgb(tierra)); c.fill_preserve(); c.set_source_rgba(.25, .15, .05, .55); c.set_line_width(2.5); c.stroke(); guardar_s(s, f)
    A = np.linspace(0, 2 * pi, 97); L = np.linspace(-pi / 2, pi / 2, 49); v, f_, uv = rejilla([[(r * math.cos(l) * math.cos(a), r * math.cos(l) * math.sin(a), r * math.sin(l)) for l in L] for a in A])
    o = objeto('globo', v, f_, m_(f'globo{mar:x}', img=f, rug=.3, coat=.8, coatr=.1), uv, padre=padre); o.matrix_basis = Matrix.Translation(p) @ Matrix.Rotation(math.radians(12), 4, 'Y') @ Matrix.Rotation(math.radians(-14), 4, 'X') @ Matrix.Rotation(math.radians(150), 4, 'Z')  # América de frente
    if pie:
        m = metal(pie); q = r * 1.13; inc = math.radians(12)
        tubo('arco', [(p[0] + q * math.sin(a + inc), 0, p[2] + q * math.cos(a + inc)) for a in np.linspace(.0, pi, 24)], .032, m, padre=padre)
        for a in (inc, pi + inc): bola((p[0] + q * math.sin(a), 0, p[2] + q * math.cos(a)), .055, m, padre)
        torno(curva([(.50, -1), (.50, -.96), (.42, -.92), (.16, -.86), (.07, -.76), (.06, p[2] - q + .01)]), m, padre); torno([(.001, -1), (.5, -1)], m, padre)
    return o
def libro(padre, p, w, d, h, color, giro=0, lomo='oro'):
    g = vacio('libro', p, (0, 0, giro), padre=padre); t = liso(color, .5, .3); caja('hojas', m_('hojas', 0xF1E8D3, .9, bump=('onda', (1, 1, 90), .8, .004)), 0, .01, h / 2, w - .05, d - .05, h - .07, .004, 2, padre=g)
    for z in (.016, h - .016): caja('tapa', t, 0, 0, z, w, d, .032, .01, padre=g)
    caja('lomo', t, 0, -d / 2 + .012, h / 2, w, .034, h, .012, padre=g)
    for x in (-w * .36, w * .36): caja('filete', metal(lomo), x, -d / 2 - .004, h / 2, .03, .012, h * .92, .003, padre=g)
    return g
def podio(padre, altos=(.55, .85, .38), color=0x14615C, w=.62):
    for i, h in enumerate(altos): x = (i - 1) * w; caja('podio', liso(color, .35, .6), x, 0, -1 + h / 2, w - .015, .6, h, .025, padre=padre); caja('piso', liso(0xF3E6C4, .5, .3), x, -.0, -1 + h, w - .015, .61, .035, .012, padre=padre)
    return [(-w, -1 + altos[0] + .02), (0, -1 + altos[1] + .02), (w, -1 + altos[2] + .02)]
def mini_paleta(padre, p, alto, rot=(0, 0, 0), goma=None, mango=None):
    g = vacio('mp', p, rot, alto, padre=padre); q = paleta(g); q.location = (0, 0, -.5)
    for o in q.children:
        for i, m in enumerate(o.data.materials):
            base = m.name.split('.')[0]
            if goma and base in ('goma', 'negra', 'pupos'): o.data.materials[i] = goma
            if mango and base in ('mango', 'mango2', 'mango3', 'hoja', 'lamina', 'lamina2', 'canto'): o.data.materials[i] = mango
    return g
