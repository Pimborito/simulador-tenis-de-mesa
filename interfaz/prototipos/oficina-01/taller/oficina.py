"""La oficina del entrenador: una pieza chica del club, con una ventana al salón de las mesas. Mira desde el mismo lugar que la habitación y la persona se sienta en el mismo punto, así sirven los mismos dibujos de la gente.

    python3 oficina.py <pc|celular> <ancho> <muestras> [tecnico]      → o-<vista>.png, la oficina con una persona de muestra. `tecnico`: con la bandera argentina
"""
import sys
import cuarto as Q
import pieza as Z
from cuarto import *
from pieza import VISTAS, ATRAS
import salon_del_club as Sa
escena.CLUB = Q.CLUB = 'tmr'
PETROLEO, CREMA = 0x2b5a6b, 0xf3e7cd


def baldosas(n='t-baldosas.png'):
    """Mosaico granítico, el de los clubes: 1 metro son 520 px y cada baldosa mide 40 cm."""
    N = 3744; s, c = lienzo(N, N, '#8f8673'); rs = np.random.RandomState(3); q = 208
    for i in range(N // q):
        for j in range(N // q): f = rs.uniform(.965, 1.03); r, g, b = rgb('#ddd0b6'); c.set_source_rgb(min(1, r * f), min(1, g * f), min(1, b * f)); c.rectangle(i * q + 2, j * q + 2, q - 4, q - 4); c.fill()
    cols = [rgb(x) for x in ('#b8a88a', '#8f7f69', '#f7efdd', '#a7674a', '#6f6a62')]
    for _ in range(120000): x, y, r = rs.rand() * N, rs.rand() * N, rs.uniform(1.6, 5.2); c.set_source_rgba(*cols[rs.choice(5, p=(.34, .22, .24, .12, .08))], .8); c.save(); c.translate(x, y); c.rotate(rs.rand() * 3); c.scale(1, rs.uniform(.5, 1)); c.arc(0, 0, r, 0, 7); c.fill(); c.restore()
    guardar_s(s, n)


def caras(W, H, FR, ventana):
    """El piso y las tres paredes, pintadas de dos colores con su guarda. La ventana da al salón."""
    cr = mat('revoque', CREMA, .92, bump=('ruido', 9, .25, .01)); pe = mat('zocalo-pintado', PETROLEO, .42, coat=.25, bump=('ruido', 9, .2, .008)); li = mat('guarda', 0xe0a43c, .5); zo = mat('zocalo', 0x1c3c49, .5, coat=.2); e = .12; F0 = .98; L = FR - ATRAS; zm = (FR + ATRAS) / 2
    v, f, uv = rejilla([[p(x, 0, z) for z in (FR, ATRAS)] for x in (-W / 2, W / 2)]); objeto('piso', v, f, mat('piso', img='t-baldosas.png', rug=.30, coat=.35, coatr=.2), np.c_[v[:, 0] / 7.2 + .5, (v[:, 1] + zm) / 7.2 + .5], suave=False)
    vx, vy, vw, vh = ventana; z = ATRAS - e / 2; a, b = vx - vw / 2, vx + vw / 2
    muro = lambda *q: c3(cr, *q, 0).data.shade_flat()
    muro((-W / 2 + a) / 2, H / 2, z, a + W / 2, H, e); muro((b + W / 2) / 2, H / 2, z, W / 2 - b, H, e); muro(vx, (vy - vh / 2) / 2, z, vw, vy - vh / 2, e); muro(vx, (vy + vh / 2 + H) / 2, z, vw, H - vy - vh / 2, e)
    for s in (-1, 1): muro(s * (W / 2 + e / 2), H / 2, zm, e, H, L)
    for m, y, h, d in ((pe, F0 / 2, F0, .008), (li, F0 + .035, .045, .010), (zo, .06, .12, .03)):
        c3(m, 0, y, ATRAS + d / 2, W - .002, h, d, .002)
        for s in (-1, 1): c3(m, s * (W / 2 - d / 2), y, zm, d, h, L, .002)
    # la ventana: de aluminio, corrediza, con su mesada
    al = mat('marco-v', 0x9aa8ab, .38, .45); vi = mat('vidrio', 0xffffff, .02, Transmission_Weight=1, IOR=1.02); z = ATRAS
    for s in (-1, 1): c3(al, vx + s * (vw / 2 - .01), vy, z - .03, .06, vh - .07, .15, .008); c3(al, vx, vy + s * (vh / 2 - .01), z - .03, vw + .06, .06, .16, .008)
    c3(al, vx + .02, vy, z - .05, .05, vh, .04, .006); c3(nodo_madera('mesada', CLARO, 'x'), vx, vy - vh / 2 - .045, z + .07, vw + .16, .05, .22, .014)


# ---------- el salón ----------
def mesa_de_juego(x, z, giro, color):
    """Una mesa de verdad, con sus medidas."""
    g = grupo('mesa', x, 0, z, giro); t = mat(f'tab{color}', color, .45, coat=.15); bl = mat('linea', 0xf4f5f0, .6); ne = mat('faldon', 0x20262c, .5); W, L = 1.525, 2.74
    caja('t', t, 0, 0, .745, W, L, .03, .004, padre=g); caja('f', ne, 0, 0, .70, W - .12, L - .12, .06, .004, padre=g)
    for s in (-1, 1): caja('l', bl, s * (W / 2 - .012), 0, .7612, .024, L, .002, 0, padre=g); caja('l', bl, 0, s * (L / 2 - .012), .7612, W, .024, .002, 0, padre=g)
    caja('l', bl, 0, 0, .7612, .008, L, .002, 0, padre=g); caja('red', mat('red', 0x1c3a52, .9), 0, 0, .835, W + .30, .008, .14, 0, padre=g); caja('banda', bl, 0, 0, .905, W + .30, .012, .018, 0, padre=g)
    for a in (-1, 1):
        for b in (-1, 1): caja('pata', ne, a * (W / 2 - .18), b * (L / 2 - .5), .35, .06, .06, .70, .006, padre=g)


def salon(ventana, lejos=0):
    """Lo que se ve por la ventana: las mesas del club, los separadores y la pared del fondo con sus ventanas altas. `lejos`: cuánto se corren las mesas para que se vean desde una ventana alta."""
    vx = ventana[0]; z0 = ATRAS - .13; c3(mat('piso-s', 0xb4553a, .6, coat=.15), vx, -.04, z0 - 8, 26, .08, 16, 0); f = z0 - 9.6 - lejos
    c3(mat('pared-s', 0xf2e4c6, .9), vx, 3, f, 26, 6, .1, 0); c3(mat('pared-s2', PETROLEO, .6), vx, .8, f + .06, 26, 1.6, .04, 0); c3(mat('guarda-s', 0xe0a43c, .6), vx, 1.66, f + .07, 26, .10, .04, 0)
    for i in range(-3, 4): m = mat('luz-s', 0xffffff); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = lin(0xdff1ff); b.inputs['Emission Strength'].default_value = 1.6; c3(m, vx + i * 3.0, 4.1, f + .07, 2.1, .9, .04, 0); c3(mat('mar-s', 0x35444c, .5), vx + i * 3.0, 4.1, f + .10, .06, .9, .04, 0)
    for x, z in ((-2.6, -2.7), (.35, -2.9), (3.3, -2.7), (-4.0, -7.0), (-1.0, -7.1), (2.0, -7.0), (5.0, -7.1)): mesa_de_juego(vx + x, z0 + z - lejos, .04 * x, 0x1f5f9a if z > -4 else 0x1d6b50)
    te, ca = mat('tela-s', 0x8a1a3c, .9, sheen=.2), mat('cano-s', 0x1b2026, .4, .5)
    for i in range(-5, 6): x = vx + i * 1.44; c3(te, x, .37, z0 - 4.95 - lejos, 1.36, .64, .02, 0); [c3(ca, x, y, z0 - 4.95 - lejos, 1.40, .035, .035, .006) for y in (.04, .71)]; c3(ca, x - .72, .37, z0 - 4.95 - lejos, .035, .72, .035, .006)
    for x, y, z in ((.5, .80, -2.5), (.2, .80, -3.6), (-2.3, .80, -2.2)): pelota(p(vx + x, y - .005, z0 + z - lejos), .022)
    for x in (-3.5, 0, 3.5): area(p(vx + x, 5.6, z0 - 4 - lejos), p(vx + x, 0, z0 - 4 - lejos), 2.6, 260, 0xfff4e2)


# ---------- los muebles ----------
def sillon(x, z, an, pr=.86, asiento=.475, al=.94):
    """El sillón de la oficina. `z` es el borde de adelante. @returns la altura del asiento, ya hundido."""
    g = vacio('sillon'); antes = set(bpy.context.scene.objects); cu = mat('tapiz', 0xa9512c, .62, sheen=.35, coat=.05, bump=('ruido', 70, .25, .004)); cu2 = mat('tapiz2', 0xb85c33, .62, sheen=.35, coat=.05, bump=('ruido', 70, .25, .004)); ro = nodo_madera('pata-s', NOGAL, 'z'); b = .19; zc = z - pr / 2
    c3(cu, x, .24, zc, an - .10, .22, pr - .06, .05, seg=6)
    for s in (-1, 1):
        c3(cu, x + s * (an / 2 - b / 2), .39, zc + .01, b, .50, pr, .085, seg=8); c3(cu2, x + s * (an - 2 * b) / 4, asiento - .095, zc + .10, (an - 2 * b) / 2 - .008, .19, pr - .24, .06, seg=8)
        o = c3(cu2, x + s * (an - 2 * b) / 4, asiento + .235, z - pr + .235, (an - 2 * b) / 2 - .012, .46, .20, .085, seg=8); o.rotation_euler = (.16, 0, 0)
        for q in (z - .10, z - pr + .10): c3(ro, x + s * (an / 2 - .13), .065, q, .07, .13, .07, .012)
    c3(cu, x, .52, z - pr + .08, an - .06, .80, .16, .075, seg=8)
    def almohadon(cx, cy, cz, k, giro, m):
        P = []
        for u in np.linspace(-1, 1, 34):
            P.append([])
            for t in np.linspace(0, 2 * pi, 34, endpoint=False): w = math.cos(t); P[-1].append((u * k / 2 * (1 - .07 * abs(w) ** 2), math.copysign(abs(math.sin(t)) ** .8, math.sin(t)) * .085 * (1 - u ** 4) ** .5, w * k / 2 * (1 - .07 * u * u)))
        v, f, uv = rejilla(P, cierra_v=True); o = objeto('almohadon', v, f, m, uv); o.location = p(cx, cy, cz); o.rotation_euler = giro
    dentro(g, antes); return dict(g=g, almohadon=almohadon, techo=asiento)


def silla_de_oficina(x, z, giro):
    g = grupo('silla', x, 0, z, giro); ne = mat('negro-o', 0x23292e, .45, coat=.2); cr = mat('cromo', 0xc3c9cd, .25, 1); t = mat('tapizado', PETROLEO, .85, sheen=.5, bump=('malla', 90, .4, .004))
    for i in range(5): a = i * 2 * pi / 5 + .3; tubo('rayo', [(0, 0, .13), (.17 * math.cos(a), .17 * math.sin(a), .12), (.30 * math.cos(a), .30 * math.sin(a), .085)], .024, ne, padre=g); cil('rueda', ne, (.30 * math.cos(a), .30 * math.sin(a), .04), .04, .045, 'x', bisel=.01, padre=g).rotation_euler = (0, pi / 2, a)
    cil('caño', cr, (0, 0, .28), .026, .30, padre=g); cil('base', ne, (0, 0, .42), .09, .05, bisel=.012, padre=g); caja('asiento', t, 0, 0, .49, .52, .52, .12, .055, 6, padre=g)
    tubo('lomo', [(0, -.18, .44), (0, -.31, .50), (0, -.33, .72)], .026, ne, padre=g); o = caja('respaldo', t, 0, -.29, .93, .48, .10, .50, .048, 7, padre=g); o.rotation_euler = (.10, 0, 0)


def archivador(x, z, an, al=.80, pr=.50, cols=2):
    """El mueble de metal para las fichas, con sus etiquetas. @returns la altura de la tapa."""
    g = grupo('archivador', x, 0, z); m = mat('chapa', 0x3f7a6d, .42, .15, coat=.25); m2 = mat('chapa2', 0x4a8a7b, .42, .15, coat=.25); la = mat('laton', 0xe0a43c, .28, 1); pa = mat('etiqueta', 0xfdf6e2, .8); B = lambda m, x, y, z, w, h, d, r=.012: caja('c', m, x, y, z, w, d, h, r, 3, g)
    B(m, 0, 0, al / 2 + .01, an, al - .04, pr); B(nodo_madera('tapa-a', CLARO, 'x'), 0, -.01, al - .02, an + .05, .045, pr + .05, .014)
    w, h = (an - .06) / cols, (al - .15) / 2
    for i in range(cols):
        for j in range(2): xc, zc = -an / 2 + .03 + w * (i + .5), .07 + h * (j + .5); B(m2, xc, -pr / 2 - .012, zc, w - .025, h - .025, .035, .012); B(la, xc, -pr / 2 - .036, zc + .075, .15, .075, .012, .004); B(pa, xc, -pr / 2 - .043, zc + .075, .125, .052, .003, 0); tubo('manija', [(xc - .075, -pr / 2 - .03, zc - .02), (xc - .07, -pr / 2 - .065, zc - .02), (xc + .07, -pr / 2 - .065, zc - .02), (xc + .075, -pr / 2 - .03, zc - .02)], .010, la, padre=g)
    return al


def pizarra(x, y, an, al):
    """La pizarra blanca de los alumnos: la hoja la pinta la página. Marco de madera y repisa con marcadores."""
    g = FICHA['pizarra'] = grupo('pizarra', x, y, ATRAS + .035); m = nodo_madera('marco-p', CLARO, 'x'); mv = nodo_madera('marco-pv', CLARO, 'z'); caja('fondo', mat('fondo-p', 0xdadcd6, .5), 0, .012, 0, an, .02, al, 0, padre=g); q = lamina(mat('hoja-p', img='t-pizarra.png', rug=.28, coat=.35, coatr=.15), an, al, padre=g, n=2); q.location = (0, -.002, 0); FICHA_CLUB['pizarra'] = q
    for s in (-1, 1): caja('m', m, 0, -.008, s * (al / 2 + .02), an + .11, .05, .055, .014, padre=g); caja('m', mv, s * (an / 2 + .02), -.006, 0, .055, .046, al + .02, .012, padre=g)
    caja('repisa', m, .1, -.05, -al / 2 - .045, .72, .10, .022, .006, padre=g); bl = mat('marcador', 0xf6f4ee, .35, coat=.4)
    for i, c in enumerate((0xd8382e, 0x2f7a63, 0x1d3a5a)): xx = -.14 + i * .17; cil('mk', bl, (xx, -.06, -al / 2 - .018), .013, .11, 'x', padre=g); cil('mk', mat(f'tapon{i}', c, .35, coat=.4), (xx + .068, -.06, -al / 2 - .018), .0145, .045, 'x', bisel=.003, padre=g)
    caja('borrador', mat('borr', 0x2b5a6b, .8), .36, -.062, -al / 2 - .012, .12, .05, .035, .008, padre=g); return g


def bandera_del_club(x, y, an, al):
    FICHA['bandera'] = g = grupo('bandera', x, y, ATRAS + .045); ma = nodo_madera('varilla', NOGAL, 'x'); pu = mat('laton', 0xe0a43c, .28, 1); FICHA_CLUB['bandera'] = colgada(mat('tela-c', img='t-tela-club.png', rug=.85, sheen=.3), an, al, g)
    cil('vara', ma, (0, 0, al / 2), .022, an + .16, 'x', padre=g); [cil('punta', pu, (s * (an / 2 + .095), 0, al / 2), .034, .05, 'x', bisel=.014, padre=g) for s in (-1, 1)]; tubo('cordon', [(-an / 2 - .03, 0, al / 2 + .02), (0, .02, al / 2 + .17), (an / 2 + .03, 0, al / 2 + .02)], .007, mat('hilo-b', 0xf0c070, .6), n=6, padre=g); cil('clavo', pu, (0, 0, al / 2 + .17), .018, .05, 'y', padre=g)


def repisa_de_copas(x, y, an, copas, con_libros=True):
    c3(nodo_madera('estante', CLARO, 'x'), x, y, ATRAS + .16, an, .055, .32, .014)
    for s in (-1, 1): c3(nodo_madera('mens', MEDIO, 'z'), x + s * an * .38, y - .08, ATRAS + .09, .04, .13, .16, .012)
    n = len(copas)
    for i, (h, c) in enumerate(copas): b = p(x - an / 2 + an * (i + .5) / n, y + .028, ATRAS + .16); Sa.copa(b[0], b[1], b[2], h, c)


def balde(x, z, k=1):
    """El balde de pelotitas de los ejercicios, con su pie."""
    g = grupo('balde', x, 0, z, 0, k); m = mat('balde', 0xe0a43c, .4, coat=.3); r = .21; A = np.linspace(0, 2 * pi, 49); v, f, uv = rejilla([[(q * r * math.cos(a), q * r * math.sin(a), .62 + h * r) for h, q in ((-1.1, .02), (-1.1, .74), (0, 1), (.06, 1.05), (.06, .97), (-1.0, .7))] for a in A]); objeto('balde', v, f, m, uv, padre=g); ne = mat('pie-b', 0x23282d, .4, .5); cil('pie', ne, (0, 0, .21), .022, .40, padre=g)
    for i in range(3): a = i * 2 * pi / 3 + .5; tubo('pata', [(0, 0, .12), (.13 * math.cos(a), .13 * math.sin(a), .05), (.20 * math.cos(a), .20 * math.sin(a), .012)], .016, ne, padre=g)
    rs = np.random.RandomState(2); bo = [mat('bola-b', 0xfbf8ef, .45), mat('bola-n', 0xf09a2c, .45)]
    for capa, (q, h) in enumerate(((.72, -.02), (.50, .08), (.26, .18), (0, .24))):
        n = max(1, int(2 * pi * q / .37))
        for i in range(n): a = i / n * 2 * pi + capa; bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=.04, location=(q * r * math.cos(a) + rs.uniform(-.006, .006), q * r * math.sin(a), .62 + h * r + rs.uniform(-.006, .006))); o = bpy.context.object; bpy.ops.object.shade_smooth(); o.data.materials.append(bo[rs.rand() < .16]); o.parent = g


def reloj_de_pared(x, y, r=.17):
    g = grupo('reloj', x, y, ATRAS + .03); cil('aro', mat('aro', 0x35444c, .35, .4), (0, 0, 0), r, .05, 'y', bisel=.012, padre=g); cil('cara', mat('cara-r', 0xfdf8ea, .6), (0, -.02, 0), r * .86, .02, 'y', padre=g); ne = mat('aguja', 0x1b2026, .5)
    for i in range(12): a = i * pi / 6; o = caja('h', ne, r * .72 * math.sin(a), -.032, r * .72 * math.cos(a), .010, .004, .03 if i % 3 else .045, 0, padre=g); o.rotation_euler = (0, a, 0)
    for a, l, w in ((-1.05, .50, .016), (.9, .70, .010)): o = caja('ag', ne, r * l / 2 * math.sin(a), -.036, r * l / 2 * math.cos(a), w, .004, r * l, .002, padre=g); o.rotation_euler = (0, a, 0)


def armar(vista, tecnico=False):
    v = VISTAS[vista]; W, pc = v['W'], vista == 'pc'
    if not os.path.exists('t-baldosas.png'): baldosas()
    ventana = (-2.12, 1.80, 1.72, 1.10) if pc else (.62, 3.17, 1.94, .82); caras(W, v['H'], 5.0, ventana); salon(ventana, 0 if pc else 2.6)
    if pc: pizarra(-.22, 1.98, 1.80, 1.03); bandera_del_club(1.36, 1.80, .78, 1.02); xe, an = .86, 2.20; xa, aa = 2.58, .98; repisa_de_copas(2.58, 2.10, 1.0, ((.30, 0xe0ad3a), (.24, 0xc9ced3), (.34, 0xe0ad3a), (.22, 0xb8733c))); arg = (2.58, 1.72)
    else: bandera_del_club(-1.18, 2.46, .92, 1.22); pizarra(.62, 1.99, 1.80, 1.03); xe, an = .74, 2.0; xa, aa = -1.10, 1.16; arg = (-1.18, 1.56)
    if tecnico: ma = nodo_madera('varilla-a', NOGAL, 'x'); b = lamina(mat('tela-b', img='t-bandera.png', rug=.9, sheen=.3), .56, .36, onda=.008); b.location = p(arg[0], arg[1], ATRAS + .03); cil('v', ma, p(arg[0], arg[1] + .187, ATRAS + .035), .013, .64, 'x')
    ze = ATRAS + .48; Y = escritorio(xe, ze, an, None); techo = archivador(xa, ATRAS + .33, aa); k = 1.12
    xl, xc = (xe - .22, xe + .66) if pc else (xe - .40, xe + .66)
    FICHA['laptop'] = laptop(xl, Y, ze - .01, .04, k); FICHA['cuaderno'] = cuaderno(xc, Y, ze + .10, -.14, k); FICHA['lata'] = la_lata(xa - .18, techo, ATRAS + .34, .28, 3, .3)
    planta(xa + aa / 2 - .16, techo, ATRAS + .28, .78, 5)
    if pc: velador(xe - an / 2 + .20, Y, ze - .24)
    silla_de_oficina(*((.98, -.55, .35) if pc else (.62, -.66, -.30)))
    # el sillón: la persona va en el mismo punto que en la cama
    if pc: s = sillon(-2.05, .13, 2.10); FICHA['album'] = album(-1.55, s['techo'] + .012, -.30, -.20, 1.0); per = (-2.18 - .02, -.03, .511, .10)
    else: s = sillon(-.16, 1.90, 2.36); FICHA['album'] = album(-.62, s['techo'] + .012, 1.48, .20, 1.08); per = (.36, 1.76, .511, .04)
    Z.SITIO[vista] = per
    balde(*((2.62, -.05, 1.0) if pc else (1.44, .42, .92)))
    b = vacio('bolso', p(*((1.72, 0, .42) if pc else (1.36, 0, 1.55))), (0, 0, -.26), .74 if pc else .60); bolso(b); FICHA_CLUB['bolso'] = b
    a = vacio('paleta', p(*((.30, .045, .10) if pc else (1.02, .045, 2.42))), (-pi / 2, 0, 2.2), .62); paleta(a)
    for x, z in (((.80, .30), (.62, .02)) if pc else ((.74, 2.52), (-.62, 2.20))): pelota(p(x, .055, z), .050, rot=(x * 3, .3, z))
    luces(v, ventana); o, m = Vector(p(*v['ojo'])), Vector(p(*v['mira'])); c = camara(tuple(o), tuple(m), 10); c.data.sensor_fit = 'HORIZONTAL'
    a, b, e, d = v['aire']; f = 1 + a + b; c.data.angle_x = 2 * math.atan(v['ancho'] * f / 2 / (o - m).length); c.data.shift_x = (b - a) / 2 / f; c.data.shift_y = (e - d) / 2 / v['razon'] / f; return c


def luces(v, ventana):
    mundo(.55, 0xfff4e4, 0xa8967c); s = bpy.data.lights.new('sol', 'SUN'); s.energy = 4.2; s.angle = .05; s.color = lin(0xffe2b4)[:3]; o = bpy.data.objects.new('sol', s); o.rotation_euler = Vector(p(.52 if ventana[0] < 0 else -.25, -1.0, 1)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.collection.objects.link(o)
    b = objeto('tapasol', [p(x, y, ATRAS - .06) for x, y in ((-9, v['H']), (9, v['H']), (9, 14), (-9, 14))], [(0, 1, 2, 3)], mat('ts', 0), suave=False); b.visible_camera = b.visible_diffuse = b.visible_glossy = False
    area(p(-1.4, 6.8, 5.2), p(0, .7, -.6), 3.4, 470, 0xffecd2); area(p(2.6, 5.0, 6.0), p(0, .8, -.6), 3.0, 170, 0xe8efff)


if __name__ == '__main__':
    vista, ancho, muestras = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); preparar(); s = bpy.context.scene; s.render.film_transparent = False; s.camera = armar(vista, 'tecnico' in sys.argv)
    Z.sentar(vista, dict(cuerpo='normal', cara='media', gesto='sonriente', sexo='m', pelo='corto'), COLORES_DE_MUESTRA); w, h, _, _ = Z.tamano(vista, ancho); sacar(f'o-{vista}.png', w, h, muestras)
    if 'bordes' in sys.argv: FICHA['persona'] = Q.SENTADOS[0]; s.render.film_transparent = True; bordes(vista, w, h, muestras=6)
