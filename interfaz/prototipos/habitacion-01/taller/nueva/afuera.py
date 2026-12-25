"""Lo que se ve por la ventana: una cuadra de casas bajas del conurbano. Sale sin cielo, para que las nubes pasen por atrás.

    python3 afuera.py <ancho> <muestras>        → afuera.png (3:2,3; lo de abajo y los costados sobran)
"""
import sys
from taller import *
from escena import nodo_madera, p
rs = np.random.RandomState(7)


def c3(m, x, y, z, w, h, d, r=.02, padre=None): return caja('c', m, *p(x, y, z), w, d, h, r, 3, padre)
def revoque(c): return mat(f'rev{c}', c, .9, bump=('ruido', 7, .3, .02))
def ventana(x, y, z, w, h, persiana=.4):
    ma, vi, pe, re = mat('marco', 0xfaf0dc, .5), mat('vidrio', 0x3d6d80, .12, coat=.8), mat('persiana-v', 0x9a6a3e, .6), mat('reja', 0x2b3036, .4, .6)
    c3(vi, x, y, z + .02, w, h, .04, 0); c3(ma, x, y - h / 2 - .06, z + .12, w + .3, .10, .26)
    for s in (-1, 1): c3(ma, x + s * (w / 2 + .03), y, z + .05, .09, h + .1, .12); c3(ma, x, y + s * (h / 2 + .03), z + .05, w + .15, .09, .12)
    c3(ma, x, y, z + .05, .05, h, .07)
    n = int(h * persiana / .075)
    for i in range(n): c3(pe, x, y + h / 2 - .04 - i * .075, z + .075, w - .02, .066, .03, .01)
def casa(x, z, w, h, d, color, frente=0):
    """Una casa de techo plano, con su pretil y su tanque de agua."""
    m = revoque(color); c3(m, x, h / 2, z - d / 2, w, h, d, .03); te = nodo_madera(f'teja{x}', (0x8c3b26, 0xa94c31, 0xbf6040), 'x', .7, .05); bl = mat('cornisa', 0xf5e6cb, .8)
    c3(m, x, h + .20, z - .10, w, .42, .20, .03); c3(m, x - w / 2 + .1, h + .20, z - d / 2, .2, .42, d, .03); c3(m, x + w / 2 - .1, h + .20, z - d / 2, .2, .42, d, .03)
    if frente == 0:
        n = round(w / .24)   # alero de tejas
        for i in range(n):
            for f in range(3): o = cil('teja', te, p(x - w / 2 + w / n * (i + .5), h - .10 - f * .10, z + .14 + f * .17), .115, .36, 'y'); o.rotation_euler = (pi / 2 + .52, 0, 0)
    else: c3(bl, x, h + .44, z - .08, w + .12, .09, .32); c3(bl, x, h - .15, z + .05, w + .06, .10, .16)
def tanque(x, y, z, k=1):
    m = mat('tanque', 0xe9dcc0, .55, coat=.2); g = vacio('tanque', p(x, y, z), esc=k); caja('b', revoque(0xd8c5a4), 0, 0, .18, .95, .95, .36, .02, padre=g); cil('t', m, (0, 0, .82), .42, .86, bisel=.03, padre=g)
    for h in (.56, .82, 1.08): cil('a', m, (0, 0, h), .435, .05, bisel=.015, padre=g)
    cil('tapa', m, (0, 0, 1.30), .43, .16, r2=.20, padre=g); cil('t2', m, (0, 0, 1.41), .13, .07, bisel=.015, padre=g)
def copa(x, y, z, bolas, tonos, hojas=9500, tam=.10):
    """La copa de un árbol: miles de hojitas sobre varias bolas."""
    V_, F_, T_ = [], [], []; B = np.array(bolas, float); vol = B[:, 3] ** 2; cu = rs.choice(len(B), hojas, p=vol / vol.sum())
    d = rs.normal(size=(hojas, 3)); d /= np.linalg.norm(d, axis=1)[:, None]; d[:, 1] = np.abs(d[:, 1]) * np.where(rs.rand(hojas) < .62, 1, -1); r = B[cu, 3] * rs.uniform(.80, 1.04, hojas); q = B[cu, :3] + d * r[:, None]
    base = np.array([[0, 0], [.42, .5], [0, 1.15], [-.42, .5]])
    for i in range(hojas):
        n = d[i] + rs.normal(size=3) * .55; n /= np.linalg.norm(n); a = np.cross(n, rs.normal(size=3)); a /= np.linalg.norm(a); b = np.cross(n, a); s = tam * rs.uniform(.7, 1.25); k = len(V_)
        for u, v in base: w = q[i] + a * u * s + b * v * s + n * (abs(u) * s * .25); V_.append(p(x + w[0], y + w[1], z + w[2]))
        F_ += [(k, k + 1, k + 2), (k, k + 2, k + 3)]; T_ += [min(2, int(max(0, (d[i][1] * .5 + .5) * 2.2 + rs.uniform(-.7, .7))))] * 2
    o = objeto('hojas', V_, F_, None, suave=False)
    for j, c in enumerate(tonos): m = mat(f'h{c}{x}', c, .55, coat=.12, coatr=.4); m.node_tree.nodes['Principled BSDF'].inputs['Subsurface Weight'].default_value = .0; o.data.materials.append(m)
    o.data.polygons.foreach_set('material_index', T_); os_ = mat(f'adentro{x}', tonos[0], 1)
    for a, b, c, r_ in bolas: bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=r_ * .74, location=p(x + a, y + b, z + c)); bpy.context.object.data.materials.append(os_)
def arbol(x, z, alto, k, tonos, hojas=9500):
    tr = nodo_madera(f'tronco{x}', (0x4d3526, 0x6b4b34, 0x846245), 'z', .9, 0); tubo('tronco', [p(x, 0, z), p(x + .05, alto * .4, z), p(x - .04, alto * .75, z), p(x + .02, alto, z)], .16 * k, tr)
    copa(x, alto, z, [(0, .35 * k, 0, .95 * k), (-.78 * k, 0, .15, .72 * k), (.80 * k, .05 * k, .1, .76 * k), (.18 * k, .95 * k, -.1, .70 * k), (-.38 * k, .62 * k, .3, .62 * k), (.42 * k, -.12 * k, .5, .62 * k)], tonos, hojas)
def tendedero(x, y, z, w):
    c = mat('caño', 0xb9c0c4, .35, .8)
    for s in (-1, 1): cil('palo', c, p(x + s * w / 2, y + .55, z), .022, 1.1)
    for k in (0, .22): tubo('soga', [p(x - w / 2, y + 1.05, z - k), p(x, y + .98, z - k), p(x + w / 2, y + 1.05, z - k)], .008, mat('soga', 0xf2ead6, .8), n=4)
    for i, (dx, an, al, co) in enumerate(((-.36, .42, .50, 0x7a1235), (.08, .34, .62, 0xf4ead2), (.44, .40, .46, 0x2f86a6))):
        P = [[p(x + dx * w + an * (u - .5), y + 1.0 - al * v, z + .02 + .03 * math.sin(u * 7 + i) * v) for v in np.linspace(0, 1, 10)] for u in np.linspace(0, 1, 14)]; v, f, uv = rejilla(P); mod(objeto('ropa', v, f, mat(f'ropa{i}', co, .9, sheen=.3), uv), 'SOLIDIFY', thickness=.012)


def armar():
    ve = mat('vereda', 0xcbb999, .9, bump=('ruido', 5, .2, .01)); c3(ve, 0, -.05, 2, 26, .1, 9, 0); c3(mat('calle', 0x6f6a68, .95), 0, -.03, 5.2, 26, .1, 4, 0)
    casa(-4.6, 0, 3.5, 2.9, 5, 0xe9b98a); casa(-1.05, .15, 3.4, 4.35, 5, 0xf3e2c2, 1); casa(2.35, 0, 3.1, 2.75, 5, 0xdf9a78); casa(5.7, .1, 3.3, 3.9, 5, 0xbfd0bd, 1); casa(-8.2, .1, 3.4, 3.8, 5, 0xd9cdb8, 1)
    for x, y in ((-4.9, 1.55), (2.75, 1.5)): ventana(x, y, 0, 1.15, 1.15, .45)
    for x, y in ((-1.85, 3.25), (-.3, 3.25)): ventana(x, y, .15, .95, 1.25, .35 if x < -1 else .6)
    for x, y in ((5.0, 2.8), (6.5, 2.8)): ventana(x, y, .1, .9, 1.15, .5)
    ventana(-1.95, 1.35, .15, .95, 1.1, .7)
    pu = nodo_madera('puerta', (0x3d1d10, 0x5d2f1a, 0x7a4226), 'z', .4, .4)
    for x, z in ((-.35, .15), (1.55, 0), (-3.75, 0)): c3(pu, x, 1.05, z + .04, .85, 2.1, .10, .03)
    tanque(-5.4, 2.9, -2.2); tanque(-.2, 4.35, -2.4); tanque(3.2, 2.75, -2.0, .9); tendedero(5.6, 3.9, -.9, 2.2)
    fo = mat('antena', 0x8f979c, .4, .8); cil('palo', fo, p(-1.95, 5.3, -1.6), .02, 1.9)
    for i in range(4): cil('v', fo, p(-1.95, 6.2 - i * .16, -1.6), .009, .7 - i * .11, 'x')
    # el cerco y los árboles de la vereda, el jacarandá en flor
    ce = revoque(0xe6cfa6); c3(ce, -5.2, .45, 1.5, 3.4, .9, .16); c3(ce, 3.6, .45, 1.4, 2.4, .9, .16)
    ver = ((0x1f5b33, 0x3b8a41, 0x7fb84a), (0x27643a, 0x4b9447, 0x93c257)); arbol(-3.0, 2.0, 2.25, .92, ver[0]); arbol(.75, 2.2, 2.3, .98, (0x6a4c9c, 0x8d6cc4, 0xb79ae0), 10500); arbol(4.0, 1.9, 2.05, .95, ver[1]); arbol(7.4, 2.2, 2.4, 1.05, ver[0]); arbol(-6.9, 2.2, 2.4, 1.05, ver[1])
    cb = mat('cable', 0x2a2422, .7)
    for y in (4.95, 5.2): tubo('cable', [p(x, y - .35 * math.cos(x / 11 * pi / 2) + .25, 2.9) for x in np.linspace(-11, 11, 9)], .012, cb, n=4)


if __name__ == '__main__':
    w, m = int(sys.argv[1]), int(sys.argv[2]); limpiar(); armar(); s = bpy.context.scene; mundo(.85, 0xd9ecff, 0xd8b48c)
    l = bpy.data.lights.new('sol', 'SUN'); l.energy = 4.6; l.angle = .02; l.color = lin(0xffe2b4)[:3]; o = bpy.data.objects.new('sol', l); o.rotation_euler = Vector(p(.75, -1.0, -.95)).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o)
    camara(p(-.35, 6.4, 19), p(-.45, 4.55, 0), 34); sacar('afuera.png', w, round(w / 1.3), m)
