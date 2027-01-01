"""La oficina del entrenador: una pieza chica del club, con una ventana al salón de las mesas. Se mira desde el mismo lugar que la habitación. El entrenador está sentado atrás de su escritorio, de frente. La de ayudante y la de principal tienen todo en el mismo lugar: cambian el piso, las paredes y los muebles.

    python3 oficina.py <pc|celular> <ancho> <muestras> [principal] [tecnico] [bordes]      → o-<vista>.png, la oficina con una persona de muestra. `principal`: la oficina grande; `tecnico`: con la bandera argentina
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


def tablas(n='t-tablas.png'):
    """Piso de tablas anchas, para la oficina de principal: 1 metro son 520 px."""
    N = 3744; s, c = lienzo(N, N, '#3a1f12'); rs = np.random.RandomState(6); a = 104; tonos = ('#8a5230', '#7c4728', '#94603a', '#6f3f24', '#84502f')
    for i in range(N // a):
        y = -rs.uniform(0, 900)
        while y < N:
            l = rs.uniform(700, 1300); c.rectangle(i * a + 1.5, y + 1.5, a - 3, l - 3); c.set_source_rgb(*rgb(tonos[rs.randint(5)])); c.fill_preserve(); c.save(); c.clip()
            for _ in range(12): u = i * a + rs.rand() * a; d = rs.uniform(-7, 7); c.set_source_rgba(*rgb('#3d2011' if rs.rand() < .7 else '#c08a58'), rs.uniform(.08, .26)); c.set_line_width(rs.uniform(.8, 3)); c.move_to(u, y); c.curve_to(u + d, y + l * .3, u - d, y + l * .6, u + d, y + l); c.stroke()
            c.restore(); y += l
    guardar_s(s, n)


def caras(W, H, FR, ventana, principal=False):
    """El piso y las tres paredes, pintadas de dos colores con su guarda. La ventana da al salón."""
    cr = mat('revoque', 0xe6dcc6 if principal else CREMA, .92, bump=('ruido', 9, .25, .01)); pe = mat('zocalo-pintado', PETROLEO, .42, coat=.25, bump=('ruido', 9, .2, .008)); li = mat('guarda', 0xe0a43c, .5); zo = mat('zocalo', 0x1c3c49, .5, coat=.2); e = .12; F0 = .98; L = FR - ATRAS; zm = (FR + ATRAS) / 2
    v, f, uv = rejilla([[p(x, 0, z) for z in (FR, ATRAS)] for x in (-W / 2, W / 2)]); objeto('piso', v, f, mat('piso', img='t-tablas.png' if principal else 't-baldosas.png', rug=.32, coat=.35, coatr=.2), np.c_[v[:, 0] / 7.2 + .5, (v[:, 1] + zm) / 7.2 + .5], suave=False)
    vx, vy, vw, vh = ventana; z = ATRAS - e / 2; a, b = vx - vw / 2, vx + vw / 2
    muro = lambda *q: c3(cr, *q, 0).data.shade_flat()
    muro((-W / 2 + a) / 2, H / 2, z, a + W / 2, H, e); muro((b + W / 2) / 2, H / 2, z, W / 2 - b, H, e); muro(vx, (vy - vh / 2) / 2, z, vw, vy - vh / 2, e); muro(vx, (vy + vh / 2 + H) / 2, z, vw, H - vy - vh / 2, e)
    for s in (-1, 1): muro(s * (W / 2 + e / 2), H / 2, zm, e, H, L)
    if principal:   # boiserie: paneles de madera con su moldura
        md, mo, mp = nodo_madera('boi', NOGAL, 'z', .42, .25), nodo_madera('boi-x', NOGAL, 'x', .42, .25), nodo_madera('boi-p', MEDIO, 'z', .42, .25); F0 = 1.16
        c3(md, 0, F0 / 2, ATRAS + .01, W - .002, F0, .02, 0); c3(mo, 0, F0 + .02, ATRAS + .035, W - .004, .06, .07, .014); c3(mo, 0, .08, ATRAS + .025, W - .004, .16, .05, .010); n = round(W / .62)
        for i in range(n): x = -W / 2 + W / n * (i + .5); c3(mp, x, .64, ATRAS + .026, W / n - .13, .74, .022, .016)
        for s in (-1, 1):
            c3(md, s * (W / 2 - .01), F0 / 2, zm, .02, F0, L, 0); c3(mo, s * (W / 2 - .035), F0 + .02, zm, .07, .06, L, .014); c3(mo, s * (W / 2 - .025), .08, zm, .05, .16, L, .010); n = round(L / .7)
            for i in range(n): c3(mp, s * (W / 2 - .026), .64, ATRAS + L / n * (i + .5), .022, .74, L / n - .14, .016)
    for m, y, h, d in () if principal else ((pe, F0 / 2, F0, .008), (li, F0 + .035, .045, .010), (zo, .06, .12, .03)):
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
def sillon(x, z, an, pr=.86, asiento=.475, al=.94, tonos=(0xa9512c, 0xb85c33)):
    """El sillón de la oficina. `z` es el borde de adelante. @returns la altura del asiento, ya hundido."""
    g = vacio('sillon'); antes = set(bpy.context.scene.objects); cu = mat('tapiz', tonos[0], .62, sheen=.35, coat=.05, bump=('ruido', 70, .25, .004)); cu2 = mat('tapiz2', tonos[1], .62, sheen=.35, coat=.05, bump=('ruido', 70, .25, .004)); ro = nodo_madera('pata-s', NOGAL, 'z'); b = .19; zc = z - pr / 2
    c3(cu, x, .24, zc, an - .10, .22, pr - .06, .05, seg=6)
    for s in (-1, 1):
        c3(cu, x + s * (an / 2 - b / 2), .39, zc + .01, b, .50, pr, .085, seg=8); c3(cu2, x + s * (an - 2 * b) / 4, asiento - .095, zc + .10, (an - 2 * b) / 2 - .008, .19, pr - .24, .06, seg=8)
        o = c3(cu2, x + s * (an - 2 * b) / 4, asiento + .235, z - pr + .235, (an - 2 * b) / 2 - .012, .46, .20, .085, seg=8); o.rotation_euler = (.16, 0, 0)
        for q in (z - .10, z - pr + .10): c3(ro, x + s * (an / 2 - .13), .065, q, .07, .13, .07, .012)
    c3(cu, x, .52, z - pr + .08, an - .06, .80, .16, .075, seg=8)
    dentro(g, antes); return dict(g=g, techo=asiento)


def silla_de_oficina(x, z, giro, principal=False, asiento=.57):
    """La silla de atrás del escritorio. La de principal es un sillón alto de cuero."""
    g = grupo('silla', x, 0, z, giro); ne = mat('negro-o', 0x23292e, .45, coat=.2); t = mat('cuero-s', 0x4a2417, .42, coat=.3, bump=('ruido', 60, .25, .004)) if principal else mat('tapizado', PETROLEO, .85, sheen=.5, bump=('malla', 90, .4, .004))
    for i in range(5): a = i * 2 * pi / 5 + .3; tubo('rayo', [(0, 0, .13), (.17 * math.cos(a), .17 * math.sin(a), .12), (.30 * math.cos(a), .30 * math.sin(a), .085)], .024, ne, padre=g); cil('rueda', ne, (.30 * math.cos(a), .30 * math.sin(a), .04), .04, .045, 'x', bisel=.01, padre=g)
    cil('caño', mat('cromo', 0xc3c9cd, .25, 1), (0, 0, asiento / 2), .026, asiento - .2, padre=g); caja('asiento', t, 0, 0, asiento - .06, .60, .56, .12, .055, 6, padre=g)
    al, an = (1.02, .74) if principal else (.62, .60); o = caja('respaldo', t, 0, .36, asiento + .14 + al / 2, an, .13, al, .06, 8, padre=g); o.rotation_euler = (-.08, 0, 0)
    for s_ in (-1, 1): caja('brazo', t if principal else ne, s_ * (an / 2 + .01), .06, asiento + .17, .07, .40, .05, .02, 5, padre=g); tubo('sosten', [(s_ * (an / 2 + .01), .10, asiento - .06), (s_ * (an / 2 + .01), .10, asiento + .15)], .018, ne, padre=g)


def escritorio_de_frente(x, z, an, pr=.80, al=.77, principal=False):
    """El escritorio visto desde el lado de las visitas, con su frente cerrado. @returns la altura de la tapa."""
    if principal: ta, fr, pa = nodo_madera('tapa-e', NOGAL, 'x', .3, .4), nodo_madera('frente-e', NOGAL, 'z', .4, .3), nodo_madera('panel-e', MEDIO, 'z', .4, .3)
    else: ta, fr, pa = nodo_madera('tapa-e', CLARO, 'x'), nodo_madera('frente-e', MEDIO, 'z'), nodo_madera('panel-e', CLARO, 'z')
    f = z + pr / 2; g = .085 if principal else .06; c3(ta, x, al - g / 2, z, an, g, pr, .018)
    for s in (-1, 1): c3(fr, x + s * (an / 2 - .10), (al - g) / 2, z, .10 if principal else .07, al - g, pr - .10, .012)
    c3(fr, x, (al - g) / 2 + .03, f - .10, an - .20, al - g - .08, .04, .004)
    if principal:
        la = mat('laton', 0xe0a43c, .28, 1); n = 3; w = (an - .30) / n; c3(fr, x, .06, f - .07, an - .10, .12, .08, .012)
        for i in range(n): c3(pa, x - (an - .30) / 2 + w * (i + .5), .42, f - .075, w - .10, .46, .03, .014)
        c3(la, x, al - g - .02, f - .062, an - .22, .012, .02, .003)
    else:
        n = round((an - .24) / .19)
        for i in range(n): c3(pa, x - (an - .24) / 2 + (an - .24) / n * (i + .5), .40, f - .075, (an - .24) / n - .012, .60, .02, .006)
    return al


def laptop_de_espaldas(x, y, z, giro, k):
    """La laptop abierta hacia él: se ve la tapa, con el escudo pegado."""
    g = laptop(x, y, z, pi + giro, k); t = next(o for o in g.children if o.name.startswith('tapa')); m = mat('calco', img='t-calco.png', rug=.35, coat=.4); n = m.node_tree.nodes; m.node_tree.links.new(next(q for q in n if q.type == 'TEX_IMAGE').outputs['Alpha'], n['Principled BSDF'].inputs['Alpha']); q = Q.EXTRA['calco'] = lamina(m, .23, .27, padre=t, n=2); q.location = (0, .0245, .245); q.rotation_euler = (0, 0, pi); return g


def vitrina(x, y, an, al, copas):
    """El mueble de copas de la oficina de principal, colgado y con luz adentro."""
    m, mx = nodo_madera('vitrina', NOGAL, 'z', .4, .3), nodo_madera('vitrina-x', NOGAL, 'x', .4, .3); z = ATRAS + .17; c3(mat('fondo-v', 0xe9d3a4, .8), x, y, ATRAS + .02, an, al, .03, 0); n = 2
    for s in (-1, 1): c3(m, x + s * an / 2, y, z, .05, al + .05, .34, .010); c3(mx, x, y + s * al / 2, z - .004, an - .04, .05, .33, .008)
    c3(mx, x, y, z - .02, an - .03, .03, .28, .006)
    for j in range(n):
        area(p(x, y + al / 2 * j - .05 + .02, z + .10), p(x, y - al / 2 + al / 2 * j + .1, ATRAS + .05), .30, 2.2, 0xffdfa8)
        for i, (h, c) in enumerate(copas[j]): b = p(x - an / 2 + an * (i + .5) / len(copas[j]), y - al / 2 + .025 + al / 2 * j, z); Sa.copa(b[0], b[1], b[2], h, c)


def cuadro(x, y, an, al, k):
    ma = nodo_madera(f'cuadro{k}', NOGAL, 'x', esc=2); c3(ma, x, y, ATRAS + .02, an + .07, al + .07, .035, .010); q = lamina(mat(f'cuadro-f{k}', img=f't-foto{k}.png', rug=.3, coat=.5), an, al, n=2); q.location = p(x, y, ATRAS + .042)


def archivador(x, z, an, al=.80, pr=.50, cols=2, principal=False):
    """El mueble de metal para las fichas, con sus etiquetas. @returns la altura de la tapa."""
    g = grupo('archivador', x, 0, z); m, m2 = (nodo_madera('mueble-a', NOGAL, 'z', .4, .3), nodo_madera('cajon-a', MEDIO, 'x', .4, .3)) if principal else (mat('chapa', 0x3f7a6d, .42, .15, coat=.25), mat('chapa2', 0x4a8a7b, .42, .15, coat=.25)); la = mat('laton', 0xe0a43c, .28, 1); pa = mat('etiqueta', 0xfdf6e2, .8); B = lambda m, x, y, z, w, h, d, r=.012: caja('c', m, x, y, z, w, d, h, r, 3, g)
    B(m, 0, 0, al / 2 + .01, an, al - .04, pr); B(nodo_madera('tapa-a', NOGAL if principal else CLARO, 'x'), 0, -.01, al - .02, an + .05, .045, pr + .05, .014)
    w, h = (an - .06) / cols, (al - .15) / 2
    for i in range(cols):
        for j in range(2): xc, zc = -an / 2 + .03 + w * (i + .5), .07 + h * (j + .5); B(m2, xc, -pr / 2 - .012, zc, w - .025, h - .025, .035, .012); B(la, xc, -pr / 2 - .036, zc + .075, .15, .075, .012, .004); B(pa, xc, -pr / 2 - .043, zc + .075, .125, .052, .003, 0); tubo('manija', [(xc - .075, -pr / 2 - .03, zc - .02), (xc - .07, -pr / 2 - .065, zc - .02), (xc + .07, -pr / 2 - .065, zc - .02), (xc + .075, -pr / 2 - .03, zc - .02)], .010, la, padre=g)
    return al


def pizarra(x, y, an, al, principal=False):
    """La pizarra blanca de los alumnos: la hoja la pinta la página. Marco de madera y repisa con marcadores."""
    g = FICHA['pizarra'] = grupo('pizarra', x, y, ATRAS + .035); m = nodo_madera('marco-p', CLARO, 'x'); mv = nodo_madera('marco-pv', CLARO, 'z'); caja('fondo', mat('fondo-p', 0xdadcd6, .5), 0, .012, 0, an, .02, al, 0, padre=g); q = Q.EXTRA['hoja'] = lamina(mat('hoja-p', img='t-pizarra-p.png' if principal else 't-pizarra.png', rug=.28, coat=.35, coatr=.15), an, al, padre=g, n=2); q.location = (0, -.002, 0); FICHA_CLUB['pizarra'] = q
    for s in (-1, 1): caja('m', m, 0, -.008, s * (al / 2 + .02), an + .11, .05, .055, .014, padre=g); caja('m', mv, s * (an / 2 + .02), -.006, 0, .055, .046, al + .02, .012, padre=g)
    caja('repisa', m, .1, -.05, -al / 2 - .045, .72, .10, .022, .006, padre=g); bl = mat('marcador', 0xf6f4ee, .35, coat=.4)
    for i, c in enumerate((0xd8382e, 0x2f7a63, 0x1d3a5a)): xx = -.14 + i * .17; cil('mk', bl, (xx, -.06, -al / 2 - .018), .013, .11, 'x', padre=g); cil('mk', mat(f'tapon{i}', c, .35, coat=.4), (xx + .068, -.06, -al / 2 - .018), .0145, .045, 'x', bisel=.003, padre=g)
    caja('borrador', mat('borr', 0x2b5a6b, .8), .36, -.062, -al / 2 - .012, .12, .05, .035, .008, padre=g); return g


def tablilla(x, y, z, giro, k=1):
    """La tablilla con broche y la planilla puesta, sobre el escritorio: desde acá se arma la semana."""
    g = grupo('tablilla', x, y, z, giro, k); w, h = .40, .54; ca = nodo_madera('carton-t', MEDIO, 'z', .35, .2); ho = mat('hoja-t', 0xfbf7ea, .85); ti = mat('tinta-t', 0x29446b, .7); ro = mat('rojo-t', 0xb3261e, .7); cr = mat('cromo-t', 0xc9ced3, .28, 1)
    caja('cartón', ca, 0, 0, .009, w, h, .018, .012, padre=g); caja('hoja', ho, 0, -.022, .0195, w - .05, h - .09, .003, .001, padre=g)
    caja('titulo', ti, -.06, h / 2 - .115, .0215, .17, .026, .001, 0, padre=g)
    for i in range(7): caja('renglon', mat('renglon-t', 0x9fb3c8, .8), 0, h / 2 - .165 - i * .050, .0213, w - .09, .005, .001, 0, padre=g)
    for c in range(3): caja('columna', mat('columna-t', 0xd99a9a, .8), -.035 + c * .072, -.045, .0214, .004, .33, .001, 0, padre=g)
    for i, c in ((0, 0), (0, 1), (1, 2), (2, 0), (3, 1), (4, 2)): caja('cruz', ro if i % 2 else ti, .001 + c * .072, h / 2 - .19 - i * .050, .0218, .030, .022, .001, .004, padre=g)
    caja('base', cr, 0, h / 2 - .035, .030, .17, .065, .022, .008, padre=g); cil('rollo', cr, (0, h / 2 - .058, .046), .015, .13, 'x', bisel=.004, padre=g); tubo('asa', [(-.035, h / 2 - .02, .04), (-.03, h / 2 + .025, .042), (.03, h / 2 + .025, .042), (.035, h / 2 - .02, .04)], .007, cr, padre=g, n=6)
    l = vacio('lapicera', (w / 2 + .045, -.04, .016), (0, 0, .12), padre=g); cil('l', mat('lapicera-t', 0x1f6d6a, .35, coat=.5), (0, 0, 0), .0140, .30, 'y', padre=l); cil('p', cr, (0, -.165, 0), .0140, .035, 'y', r2=.003, padre=l); cil('t', mat('tapon-t', 0x14323c, .4), (0, .158, 0), .0148, .03, 'y', padre=l)
    return g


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


def armar(vista, principal=False, tecnico=False):
    v = VISTAS[vista]; W, pc = v['W'], vista == 'pc'
    if not os.path.exists('t-baldosas.png'): baldosas(); tablas()
    if not os.path.exists('t-album.png'): dibujos()
    ventana = (-2.24, 1.86, 1.52, 1.04) if pc else (.62, 3.17, 1.94, .82); caras(W, v['H'], 5.0, ventana, principal); salon(ventana, 0 if pc else 2.6); cuero = dict(tonos=(0x4a2417, 0x5a2d1d)) if principal else {}
    oro, plata, bronce = 0xe0ad3a, 0xc9ced3, 0xb8733c
    if pc:
        pizarra(-.36, 2.05, 1.61, .92, principal); bandera_del_club(1.46, 1.92, .78, 1.02); xa, aa = 2.55, .98; arg = (2.55, 1.50)
        if principal: vitrina(2.52, 1.98, .98, .92, (((.30, plata), (.36, oro), (.30, bronce)), ((.34, oro), (.30, plata), (.36, oro))))
        else: repisa_de_copas(2.55, 2.10, 1.0, ((.30, oro), (.24, plata), (.34, oro), (.22, bronce)))
        s = sillon(-2.05, ATRAS + .92, 1.96, **cuero); FICHA['album'] = album(-1.62, s['techo'] + .012, ATRAS + .70, -.15, .80); xe, zp, ze, an = .78, -.72, .04, 2.30 if principal else 2.10
    else:
        bandera_del_club(-1.18, 2.46, .92, 1.22); pizarra(.62, 1.99, 1.80, 1.03, principal); xa, aa = -1.16, 1.08; arg = (-1.18, 1.56)
        s = sillon(.72, ATRAS + .92, 1.96, **cuero); FICHA['album'] = album(1.14, s['techo'] + .012, ATRAS + .69, -.14, .84); xe, zp, ze, an = -.02, .34, 1.12, 2.44 if principal else 2.24
    if tecnico: ma = nodo_madera('varilla-a', NOGAL, 'x'); b = lamina(mat('tela-b', img='t-bandera.png', rug=.9, sheen=.3), .56, .36, onda=.008); b.location = p(arg[0], arg[1], ATRAS + .03); v_ = cil('v', ma, p(arg[0], arg[1] + .187, ATRAS + .035), .013, .64, 'x'); Q.EXTRA['argentina'] = [b, v_]
    techo = archivador(xa, ATRAS + .33, aa, principal=principal); FICHA['lata'] = la_lata(xa - .18, techo, ATRAS + .34, .28, 3, .3); planta(xa + aa / 2 - .16, techo, ATRAS + .28, .78, 5)
    # el escritorio, con él atrás
    if principal: c3(mat('alfombra-p', 0x7a1f35, 1, sheen=.5, bump=('ruido', 120, .8, .01)), xe, .012, ze + .25, an + .9, .024, 2.3, .010); c3(mat('guarda-p', 0xd9b06a, 1, sheen=.4), xe, .0135, ze + .25, an + .74, .024, 2.14, .008); c3(mat('alfombra-p2', 0x7a1f35, 1, sheen=.5, bump=('ruido', 120, .8, .01)), xe, .015, ze + .25, an + .68, .024, 2.08, .008)
    Y = escritorio_de_frente(xe, ze, an, principal=principal); silla_de_oficina(xe, zp, .04, principal); k = 1.05 if pc else 1.0
    medio = (2.10 if pc else 2.24) / 2   # lo de arriba del escritorio va en el mismo lugar en las dos oficinas: así la persona, que se saca una sola vez, queda recortada igual
    FICHA['laptop'] = laptop_de_espaldas(xe - medio + .46, Y, ze - .06, -.22, k); FICHA['tablilla'] = tablilla(xe + medio - (.78 if pc else .42), Y, ze + .08, -.16, k)
    if pc: velador(xe + an / 2 - .20, Y, ze - .12, pi)
    if tecnico: FICHA['retrato'] = portarretrato(xe + (.62 if pc else medio - .13), Y, ze - .20, -.28)   # la familia: la página lo pone si la hay
    Z.SITIO[vista] = (xe, zp, .57, .03)
    if principal: planta(*((-.68, 0, -1.55) if pc else (-1.36, 0, 1.75)), 2.0, 9)
    else:
        balde(*((-.72, .10, 1.0) if pc else (-1.22, 2.02, .92))); b = vacio('bolso', p(*((2.42, 0, .42) if pc else (1.18, 0, 2.15))), (0, 0, -.26), .74 if pc else .60); bolso(b); FICHA_CLUB['bolso'] = b
    if not principal:
        a = vacio('paleta', p(*((-1.50, .045, .20) if pc else (.16, .045, 2.34))), (-pi / 2, 0, 2.2), .62); paleta(a)
        for x, z in (((-1.02, .44), (-1.12, .12)) if pc else ((-.44, 2.38), (-.60, 2.16))): pelota(p(x, .055, z), .050, rot=(x * 3, .3, z))
    luces(v, ventana, 1.22 if principal else 1); o, m = Vector(p(*v['ojo'])), Vector(p(*v['mira'])); c = camara(tuple(o), tuple(m), 10); c.data.sensor_fit = 'HORIZONTAL'
    a, b, e, d = v['aire']; f = 1 + a + b; c.data.angle_x = 2 * math.atan(v['ancho'] * f / 2 / (o - m).length); c.data.shift_x = (b - a) / 2 / f; c.data.shift_y = (e - d) / 2 / v['razon'] / f; return c


def luces(v, ventana, k=1):
    mundo(.55 * k, 0xfff4e4, 0xa8967c); s = bpy.data.lights.new('sol', 'SUN'); s.energy = 4.2; s.angle = .05; s.color = lin(0xffe2b4)[:3]; o = bpy.data.objects.new('sol', s); o.rotation_euler = Vector(p(.52 if ventana[0] < 0 else -.25, -1.0, 1)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.collection.objects.link(o)
    b = objeto('tapasol', [p(x, y, ATRAS - .06) for x, y in ((-9, v['H']), (9, v['H']), (9, 14), (-9, 14))], [(0, 1, 2, 3)], mat('ts', 0), suave=False); b.visible_camera = b.visible_diffuse = b.visible_glossy = False
    area(p(-1.4, 6.8, 5.2), p(0, .7, -.6), 3.4, 470 * k, 0xffecd2); area(p(2.6, 5.0, 6.0), p(0, .8, -.6), 3.0, 170 * k, 0xe8efff)


if __name__ == '__main__':
    vista, ancho, muestras = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); preparar(); s = bpy.context.scene; s.render.film_transparent = False; s.camera = armar(vista, 'principal' in sys.argv, 'tecnico' in sys.argv)
    Z.sentar(vista, dict(cuerpo='normal', cara='media', gesto='sonriente', sexo='m', pelo='corto', edad='adulto', silbato=True), COLORES_DE_MUESTRA); w, h, _, _ = Z.tamano(vista, ancho); cual = vista + ('-p' if 'principal' in sys.argv else ''); sacar(f'o-{cual}.png', w, h, muestras)
    if 'bordes' in sys.argv: FICHA['persona'] = Q.SENTADOS[0]; s.render.film_transparent = True; bordes(cual, w, h, muestras=6)
