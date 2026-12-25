"""La habitación vista desde adentro: paredes y piso llegan a los bordes de la pantalla. Usa las piezas de cuarto.py.

    python3 pieza.py pc|celular <ancho> <muestras> [bordes]
"""
import cuarto as Q
from cuarto import *

VISTAS = dict(
    pc=dict(W=6.3, H=4.4, razon=16 / 9, ojo=(.25, 5.2, 10.4), mira=(0, .93, -1.55), ancho=6.5),
    celular=dict(W=3.6, H=5.6, razon=1290 / 2400, ojo=(.5, 9.5, 13.2), mira=(0, 1.42, -.95), ancho=3.70),
)
ATRAS = -2.0   # la pared del fondo


def caras(W, H, FR, ventana):
    """Piso y tres paredes con friso; la ventana va en la del fondo."""
    cr = mat('revoque', 0xf5e2c0, .92, bump=('ruido', 9, .25, .01)); fr = mat('friso', 0x1f6d6a, .55, coat=.15); mo = nodo_madera('moldura', MEDIO, 'x'); my = nodo_madera('moldura-y', MEDIO, 'y'); e = .12; F0 = .92; L = FR - ATRAS; zm = (FR + ATRAS) / 2
    v, f, uv = rejilla([[p(x, 0, z) for z in (FR, ATRAS)] for x in (-W / 2, W / 2)]); objeto('piso', v, f, mat('piso', img='t-parque.png', rug=.36, coat=.3, coatr=.25), np.c_[v[:, 0] / 7.1 + .5, (v[:, 1] + zm) / 7.1 + .5], suave=False)
    vx, vy, vw, vh = ventana; z = ATRAS - e / 2; a, b = vx - vw / 2, vx + vw / 2
    muro = lambda *q: c3(cr, *q, 0).data.shade_flat()
    muro((-W / 2 + a) / 2, H / 2, z, a + W / 2, H, e); muro((b + W / 2) / 2, H / 2, z, W / 2 - b, H, e); muro(vx, (vy - vh / 2) / 2, z, vw, vy - vh / 2, e); muro(vx, (vy + vh / 2 + H) / 2, z, vw, H - vy - vh / 2, e)
    for s in (-1, 1): muro(s * (W / 2 + e / 2), H / 2, zm, e, H, L)
    n = round(W / .21)
    for i in range(n): c3(fr, -W / 2 + W / n * (i + .5), F0 / 2, ATRAS + .015, W / n - .008, F0, .03, .008)
    n = round(L / .21)
    for s in (-1, 1):
        for i in range(n): c3(fr, s * (W / 2 - .015), F0 / 2, ATRAS + L / n * (i + .5), .03, F0, L / n - .008, .008)
    for y, h, d in ((.065, .13, .06), (F0 + .02, .06, .075)):
        c3(mo, 0, y, ATRAS + d / 2, W - .002, h, d - .003, .006)
        for s in (-1, 1): c3(my, s * (W / 2 - d / 2), y, zm, d, h, L, .012)
    # la ventana
    bl = nodo_madera('marco', CLARO, 'z'); bx = nodo_madera('marco-x', CLARO, 'x'); z = ATRAS
    for s in (-1, 1): c3(bl, vx + s * (vw / 2 + .02), vy, z - .02, .08, vh - .03, .122, .012); c3(bx, vx, vy + s * (vh / 2 + .02), z - .016, vw + .13, .08, .13, .014)
    c3(bl, vx, vy, z - .05, .05, vh, .05, .008); c3(bx, vx, vy + vh * .16, z - .05, vw, .045, .045, .008); c3(bx, vx, vy - vh / 2 - .05, z + .06, vw + .26, .05, .24, .015)
    ci = bpy.data.materials.new('cielo'); nn = ci.node_tree.nodes; nn.clear(); em = nn.new('ShaderNodeEmission'); em.inputs[1].default_value = 1.35; t = nn.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.abspath('t-cielo.png')); o = nn.new('ShaderNodeOutputMaterial'); ci.node_tree.links.new(t.outputs[0], em.inputs[0]); ci.node_tree.links.new(em.outputs[0], o.inputs[0])
    q = objeto('cielo', [p(vx + a * (vw / 2 + .1), vy + b * (vh / 2 + .1), z - .14) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 2, 3)], ci, [(0, .12), (1, .12), (1, .95), (0, .95)], suave=False); q.visible_shadow = False; q.visible_diffuse = False
    pe = mat('persiana', 0xf7e6c4, .6)
    for i in range(6): o = c3(pe, vx, vy + vh / 2 - .02 - i * .05, z + .03, vw - .02, .048, .012, .005); o.rotation_euler = (.35, 0, 0)


def luces(v, ventana):
    vx, vy = ventana[:2]; mundo(.50, 0xfff1dd, 0xa8866c); s = bpy.data.lights.new('sol', 'SUN'); s.energy = 10; s.angle = .03; s.color = lin(0xffe2b4)[:3]; o = bpy.data.objects.new('sol', s); o.rotation_euler = Vector(p(.52 if vx < 0 else -.25, -1.0, 1)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.collection.objects.link(o)
    b = objeto('tapasol', [p(x, y, ATRAS - .06) for x, y in ((-9, v['H']), (9, v['H']), (9, 14), (-9, 14))], [(0, 1, 2, 3)], mat('ts', 0), suave=False); b.visible_camera = b.visible_diffuse = b.visible_glossy = False
    area(p(-1.4, 6.8, 5.2), p(0, .7, -.6), 3.4, 430, 0xffe6c6); area(p(2.6, 5.0, 6.0), p(0, .8, -.6), 3.0, 130, 0xe4ecff)


def armar(vista, quien=None, colores=None):
    v = VISTAS[vista]; W, pc = v['W'], vista == 'pc'; Y0 = ATRAS
    if not os.path.exists('t-parque.png'): dibujos()
    ventana = (-2.18, 1.76, 1.45, 1.08) if pc else (.80, 2.06, 1.30, 1.04); caras(W, v['H'], 5.0, ventana)
    e = dict(D=4.0, **(dict(bandera=(-.55, 9), banderin=(-.04, 1.98), medallas=(.66, 2.10), estante=(1.95, 2.06, 1.62), corcho=(2.0, 1.60)) if pc else dict(bandera=(-1.12, 2.62), banderin=(-.26, 2.46), medallas=(-.24, 1.86), estante=(.80, 2.80, 1.45), corcho=(.7, 9)))); adornos_de_pared(e)
    if pc:
        c = cama(-W / 2 + .97, Y0 + 1.10, 1.50, 2.08); ropero_x = -.88
        xe, an = 1.55, 2.45
    else: xe, an = .80, 1.86; ropero_x = -1.12
    ze = Y0 + .48; Y = escritorio(xe, ze, an, None); r, techo = ropero(ropero_x, Y0 + .385, 0, .99 if pc else 1.02); FICHA['placard'] = r
    k = 1.12; xl, xc = (xe - .12, xe + .72) if pc else (xe - .36, xe + .64)   # en el celular, uno en cada punta: que el dedo no toque el de al lado
    FICHA['laptop'] = laptop(xl, Y, ze - .01, .04, k); FICHA['cuaderno'] = cuaderno(xc, Y, ze + .10, -.14, k); FICHA['lata'] = la_lata(xe - an / 2 + .27, Y, ze + .20, .22, 3, .3) if pc else la_lata(ropero_x, techo, Y0 + .40, .29, 3, .3)   # en el celular, arriba del placard
    if pc: velador(xe - an / 2 + .22, Y, ze - .24); planta(xe + an / 2 - .16, Y, ze - .24, .72, 3)
    silla(*((1.30, -.62, .25) if pc else (.62, -.72, -.25)))
    if pc:
        FICHA['album'] = album(c['x'] + .40, c['techo'] + .012, c['pies'] - .72, -.22, 1.05); per = (c['x'] - .02, c['pies'] - .17, c['techo'], .10)
    else:
        c = cama(0, 0, 1.30, 2.36); g = c['g']; g.rotation_euler = (0, 0, pi / 2); g.location = p(-.42, 0, 1.24); FICHA['album'] = album(-.52, c['techo'] + .012, 1.40, .22, 1.15); per = (.36, 1.24 + .65 - .13, c['techo'], .04)
    extra = {} if quien is None else dict(quien=quien, colores=colores)
    persona(*per, **extra, **(dict(recostado=24, mirada=7) if pc else dict(recostado=20, mirada=3)))
    x, z, a, la = (.85, .24, 2.5, 1.3) if pc else (.2, .0, 2.3, 1.2); al = lamina(mat('alfombra', img='t-alfombra.png', rug=1, sheen=.5, bump=('ruido', 120, .8, .01)), a, la, frente=False); al.location = p(x, .022, z); mod(al, 'SOLIDIFY', thickness=.02, offset=1)
    fl = mat('fleco', 0xfbe6c4, 1)
    for s in (-1, 1):
        for j in range(34): q = -la / 2 + la * (j + .5) / 34; caja('fleco', fl, x + s * (a / 2 + .035), -z + q, .010, .07, .017, .010, .004, 2)
    b = vacio('bolso', p(*((2.35, 0, -.05) if pc else (1.38, 0, .55))), (0, 0, -.30), .80 if pc else .62); bolso(b); FICHA_CLUB['bolso'] = b; q = vacio('bot', p(*((1.78, 0, .02) if pc else (1.42, 0, .02))), (0, 0, .4), .84); botella(q)
    a = vacio('paleta', p(*((.30, .055, .20) if pc else (-.62, .055, .02))), (-pi / 2, 0, 2.2), .62); paleta(a)
    for x, z in (((.95, .36), (1.14, .16)) if pc else ((-.1, .12), (.12, .02))): pelota(p(x, .075, z), .050, rot=(x * 3, .3, z))
    if pc: g = vacio('caja', (.17, 0, techo), (0, 0, .12), padre=r); caja('caja', mat('caja', 0xc8372d, .6), 0, 0, .09, .40, .50, .18, .01, padre=g); caja('caja', mat('caja-t', 0xf7ead0, .6), 0, 0, .185, .42, .52, .06, .01, padre=g)
    luces(v, ventana); o, m = Vector(p(*v['ojo'])), Vector(p(*v['mira'])); k = camara(tuple(o), tuple(m), 10); k.data.sensor_fit = 'HORIZONTAL'; k.data.angle_x = 2 * math.atan(v['ancho'] / 2 / (o - m).length); return k


if __name__ == '__main__':
    vista, ancho, m = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); preparar(); bpy.context.scene.render.film_transparent = False; armar(vista); h = round(ancho / VISTAS[vista]['razon']); s = bpy.context.scene
    if 'jugador' in sys.argv:   # solo el pedazo donde está él, para probar la pose
        x0, y0, x1, y1 = (.0, .30, .30, 1) if vista == 'pc' else (.38, .62, .80, 1); s.render.use_border = s.render.use_crop_to_border = True; s.render.border_min_x, s.render.border_max_x, s.render.border_min_y, s.render.border_max_y = x0, x1, 1 - y1, 1 - y0
    sacar(f'{"j" if s.render.use_border else "c"}-{vista}.png', ancho, h, m)
    if 'bordes' in sys.argv: bpy.context.scene.render.film_transparent = True; bordes(vista, ancho, h)
