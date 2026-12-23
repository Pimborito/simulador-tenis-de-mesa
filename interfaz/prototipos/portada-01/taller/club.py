# La mesa del club: verde y gastada, con red de verdad, y atrás el salón: separadores y, en PC, el balde de pelotitas, otra mesa, la cartelera y los trofeos.
from taller import *
from escena import nodo_madera, toalla
from paleta import pelota
from reglamentaria import red, tablero

def separadores(x0, x1, y, piso, alto, k):
    """Las vallas bajas de tela que dividen las canchas, en fila y de un solo color."""
    t = mat('tela-s', 0x7a1f3d, .9, sheen=.2); c = mat('cano-s', 0x1b2026, .4, .5); w = 3.6 * k; n = round((x1 - x0) / w)
    for i in range(n): x = x0 + w * (i + .5); caja('tela', t, x, y, piso + alto / 2, w - .16 * k, .05 * k, alto - .1 * k, 0); [caja('cano', c, x, y, piso + q, w - .1 * k, .1 * k, .1 * k, .02 * k) for q in (.1 * k, alto)]; caja('parante', c, x - w / 2, y, piso + alto / 2, .1 * k, .1 * k, alto, .02 * k)


def copa(x, y, z, h, color):
    m = mat(f'copa{color:x}', color, .22, 1); P = ((0, .16), (.04, .22), (.10, .22), (.14, .07), (.30, .05), (.36, .09), (.46, .2), (.66, .29), (1, .33), (1, .30), (.68, .25), (.48, .1), (.44, .0)); caja('peana', mat('peana', 0x2a160c, .4), x, y, z + .08 * h, .5 * h, .5 * h, .16 * h, .02 * h)
    v, f, uv = rejilla([[(x + r * h * math.cos(a), y + r * h * math.sin(a), z + .16 * h + q * h * .84) for q, r in P] for a in np.linspace(0, 2 * pi, 33)]); objeto('copa', v, f, m, uv)
    for s in (-1, 1): tubo('asa', [(x + s * r * h, y, z + q * h) for r, q in ((.27, .62), (.45, .7), (.46, .86), (.31, .92))], .028 * h, m)


def trofeos(x, y, z, w):
    caja('estante', nodo_madera('estante', (0x6b4022, 0x8d5a32, 0xa97347), 'x'), x, y - .5, z - .08, w, 1.0, .16, .02)
    for i, (h, c) in enumerate(((1.15, 0xc9ced3), (1.65, 0xe0ad3a), (.95, 0xb8733c), (1.4, 0xe0ad3a), (1.0, 0xc9ced3))): copa(x - w / 2 + w * (i + .5) / 5, y - .5, z, h, c)


def cartelera(x, y, z, w, h):
    caja('marco', nodo_madera('marco-c', (0x6b4022, 0x8d5a32, 0xa97347), 'x'), x, y, z, w, .12, h, .02); caja('corcho', mat('corcho', 0xb98a57, .95, bump=('ruido', 14, .4, .01)), x, y - .05, z, w - .24, .06, h - .24, 0); rs = np.random.RandomState(4)
    for i in range(8): a, b = rs.uniform(.38, .55), rs.uniform(.45, .7); caja('papel', mat(f'papel{i}', (0xf6f1e2, 0xf2d774, 0xf6f1e2, 0x9fd0d8, 0xf6f1e2, 0xf0b09a, 0xf6f1e2, 0xd7e3b0)[i], .9), x - w / 2 + .5 + (i % 4) * (w - 1.0) / 3, y - .09, z + (.24 if i < 4 else -.26) * h, a, .01, b, 0).rotation_euler = (0, rs.uniform(-.08, .08), 0)


def balde(x, y, z, r, piso):
    """El balde de pelotitas sobre su pie, como el de los ejercicios de multibola."""
    p = mat('balde', 0x2d6fb0, .4, coat=.3); v, f, uv = rejilla([[(x + q * r * math.cos(a), y + q * r * math.sin(a), z + h * r) for h, q in ((-1.1, .02), (-1.1, .74), (0, 1), (.06, 1.05), (.06, .97), (-1.0, .7))] for a in np.linspace(0, 2 * pi, 49)]); objeto('balde', v, f, p, uv); cil('pie', mat('pie-b', 0x23282d, .4, .5), (x, y, (z - 1.1 * r + piso) / 2), .09 * r, z - 1.1 * r - piso); bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=.19 * r, location=(x, y, z - .5)); o = bpy.context.object; bpy.ops.object.shade_smooth(); o.data.materials.append(mat('bola-b', 0xfbf8ef, .45)); rs = np.random.RandomState(2)
    for capa, (q, h) in enumerate(((.8, -.05), (.55, .1), (.3, .24), (0, .33))):
        n = max(1, int(2 * pi * q / .36))
        for i in range(n): a = i / n * 2 * pi + capa; c = bpy.data.objects.new('bola', o.data); c.location = (x + q * r * math.cos(a) + rs.uniform(-.03, .03) * r, y + q * r * math.sin(a), z + h * r + rs.uniform(-.03, .03) * r); bpy.context.scene.collection.objects.link(c)


def otra_mesa(x, y, k, giro):
    g = vacio('otra', (x, y, 0), (0, 0, giro), k); v = mat('verde-o', 0x1f6b4a, .6); b = mat('blanco-o', 0xf0f0e6, .7); o = mat('pata-o', 0x23282d, .5); W, M = 9.6, 8.2
    caja('t', v, 0, 0, -.1, W, 2 * M, .2, .02, padre=g); caja('l', b, 0, 0, .004, .08, 2 * M, .01, 0, padre=g); caja('red', mat('red-o', 0x2b3a3c, .9), 0, 0, .42, W + .8, .03, .84, 0, padre=g); caja('banda', b, 0, 0, .9, W + .8, .05, .13, 0, padre=g)
    for s in (-1, 1):
        caja('l', b, s * (W / 2 - .08), 0, .004, .14, 2 * M, .01, 0, padre=g); caja('l', b, 0, s * (M - .08), .004, W, .14, .01, 0, padre=g)
        for q in (-1, 1): caja('pata', o, s * W * .4, q * M * .7, -2.5, .25, .25, 4.6, .03, padre=g)


def armar(e):
    W, M, k = e['ancho'], e['mitad'], e['k']; cel = e['vista'] == 'celular'; tablero(W, M, k, 0x1d6446, 1); red(W, k, (0xaeb4b8, .32, 1), .09)
    f = M + (2.2 if cel else 9.5); piso = -4.8 * k; caja('piso', nodo_madera('piso', (0xa9773f, 0xc4925a, 0xd9ad78), 'y', .35, .35, 1 / k * .6), 0, f - 12, piso - .05, 60, 40, .1, 0)
    caja('pared', mat('pared', 0x1f4c66, .85), 0, f, 0, 60, .2, 30, 0)
    if not cel: caja('zocalo', mat('zocalo', 0xc8542f, .7), 0, f - .13, piso + 1.0 * k, 60, .1, 2.0 * k, 0); caja('filete', mat('filete', 0xf0e6cc, .7), 0, f - .16, piso + 2.1 * k, 60, .1, .22 * k, 0)
    # los separadores miden 70 cm, casi como la mesa
    if cel: separadores(-7.2, 7.2, M + 1.2, piso, 4.4 * k, .6)
    else: separadores(-6.9, 20.5, M + 2.6, piso, 4.4, 1.4); otra_mesa(-12, M + 2.6, .62, .08); cartelera(9.75, f - .2, -1.5, 3.0, 2.0); trofeos(13.4, f - .1, -2.35, 3.5); balde(6.45, 2.5, -.35, .72, piso)
    t = vacio('t', *(((1.3, .98, 0), (0, 0, .15), .85) if cel else ((3.35, 1.55, 0), (0, 0, .2), 1.5))); toalla(t, 0, 0xf0ead8, 0xc8542f)
    for x, y in (((.35, 2.3), (-.45, 1.1)) if cel else ((.8, 2.4), (-.5, 4.4), (-3.7, 2.3))): pelota((x, y, .11 if cel else .14), .11 if cel else .14, rot=(x, y, .5))
    mundo(.75, 0xf4f6ff, 0x9a9088); [area((x, y, 9), (x, y, 0), 5, 420, 0xf6f8ff) for x in (-5, 5) for y in (-4, 6)]; area((0, -9, 7), (0, 0, 0), 4, 330, 0xfff4e4); area((0, f - 5, 6), (0, f, 0), 6, 420, 0xf4f6ff)
