# Lo que se compra con la plata de la lata: el departamento, la casa y el auto, como miniaturas. Salen con fondo transparente en b-<nombre>.png y, recortadas, en <nombre>.webp.
# Usa las piezas de las figuritas del álbum. Uso: sh bienes.sh <carpeta de trabajo>, que las junta y llama a: python3 bienes.py <lado> <muestras> [nombre…]
import sys
from figuritas import *

PASTO, LADRILLO, TEJA, PETROLEO, CREMA = 0x5E8C3A, 0xB4552F, 0xB8492A, 0x14615C, 0xF1E3C4
vidrio = lambda prendido=False: m_('vidrio-prendido', 0xFFD98A, .15, coat=1, Emission_Color=lin(0xFFC25A), Emission_Strength=.9) if prendido else m_('vidrio-dia', 0x9CC7D6, .08, coat=1)
revoque = lambda color=CREMA: m_(f'revoque-{color:x}', color, .85, bump=('ruido', 40, .25, .004))

def matita(g, p, r, color=0x3F7A35):
    """Un arbusto o la copa de un árbol: varias bolas juntas."""
    for i, (x, y, z, k) in enumerate(((0, 0, 0, 1), (.55, .1, -.12, .72), (-.52, -.12, -.1, .75), (.08, -.45, -.15, .7), (-.1, .1, .42, .72))): bola((p[0] + x * r, p[1] + y * r, p[2] + z * r), r * k, m_(f'hojas-{color:x}', color, .75, sheen=.3, bump=('ruido', 14, .8, .03)), g)
def arbol(g, x, y, alto, r, piso=-.9): cil('tronco', m_('tronco', 0x6B4226, .8), (x, y, piso + alto / 2), .045, alto, r2=.035, padre=g); matita(g, (x, y, piso + alto + r * .55), r)
def ventana(g, x, y, z, w, h, prendida=False, marco=0xFFFFFF):
    caja('marco', liso(marco, .5, .2), x, y, z, w, .05, h, .01, padre=g); caja('vidrio', vidrio(prendida), x, y - .022, z, w - .07, .02, h - .07, .004, padre=g); caja('cruz', liso(marco, .5, .2), x, y - .034, z, .022, .02, h - .06, .003, padre=g)

def tejado(g, largo, fondo, alto, z, y0):
    """Dos aguas con hileras de tejas a lo largo."""
    m, n = m_('teja', TEJA, .65, coat=.15), 9
    for s in (-1, 1):
        for i in range(n):
            a, b = i / n, (i + 1.18) / n; P = lambda t, k: (y0 + s * (1 - t) * fondo / 2, z + t * alto + k)
            o = placa([(P(a, 0)[0], P(a, .052)[1]), (P(b, 0)[0], P(b, .012)[1]), (P(b, 0)[0], P(b, -.03)[1]), (P(a, 0)[0], P(a, -.03)[1])][::s], largo, m, g, bisel=.012); o.rotation_euler = (0, 0, pi / 2)
    cil('cumbrera', m, (0, y0, z + alto + .02), .055, largo + .02, 'x', bisel=.02, padre=g)

def casa(g):
    piso = -.9; caja('terreno', m_('pasto', PASTO, .95, bump=('ruido', 45, .9, .02)), 0, 0, piso - .06, 2.5, 1.75, .12, .04, padre=g); y0, frente = .28, -.17
    caja('cuerpo', revoque(), 0, y0, piso + .36, 1.62, .9, .72, .012, padre=g); caja('zocalo', m_('piedra', 0x9A7B62, .9, bump=('ruido', 26, .9, .02)), 0, y0, piso + .07, 1.66, .94, .16, .015, padre=g)
    for x in (-.81, .81): placa([(-.45, 0), (.45, 0), (0, .47)], .03, revoque(), g, (x * .98, y0, piso + .71), (0, 0, P90), .004)
    tejado(g, 1.86, 1.2, .56, piso + .66, y0); caja('chimenea', m_('ladrillo', LADRILLO, .85, bump=('ruido', 30, .6, .01)), .5, y0 + .22, piso + 1.2, .17, .17, .46, .012, padre=g); caja('tapa', revoque(), .5, y0 + .22, piso + 1.44, .23, .23, .05, .01, padre=g)
    ma = madera(); caja('marco', ma, -.12, frente - .01, piso + .33, .37, .06, .62, .012, padre=g); caja('puerta', liso(PETROLEO, .35, .6), -.12, frente - .035, piso + .32, .29, .04, .56, .012, padre=g); bola((-.02, frente - .07, piso + .31), .02, metal('oro'), g)
    ventana(g, -.54, frente, piso + .42, .34, .32, True); ventana(g, .42, frente, piso + .42, .56, .32, True); 
    for x, w in ((-.54, .38), (.42, .60)): caja('maceta', liso(LADRILLO, .7, .1), x, frente - .07, piso + .22, w, .11, .08, .012, padre=g); [bola((x + (i / 5 - .5) * w * .9, frente - .08, piso + .29), .042, liso(c, .6, .1), g) for i, c in enumerate((0xE24A3B, 0xF6C445, 0xE24A3B, 0xF7F5EE, 0xE24A3B, 0xF6C445))]
    # el porche: dos columnas y su techito
    caja('techito', m_('teja', TEJA, .65), -.12, frente - .17, piso + .73, .62, .42, .05, .015, padre=g).rotation_euler = (.16, 0, 0); [cil('columna', liso(0xFFFFFF, .5, .2), (x, frente - .33, piso + .35), .024, .70, padre=g) for x in (-.39, .15)]
    for i in range(4): caja('laja', m_('laja', 0xCFC4B2, .85), -.12 + .02 * (-1) ** i, frente - .12 - i * .175, piso + .012, .3, .13, .03, .012, padre=g)
    bl = liso(0xFFFFFF, .55, .2)
    for a, b in ((-1.2, -.36), (.12, 1.2)):
        for z in (.10, .21): caja('listón', bl, (a + b) / 2, -.81, piso + z, b - a, .02, .035, .005, padre=g)
        for x in np.arange(a + .04, b, .118): placa([(-.033, 0), (.033, 0), (.033, .24), (0, .29), (-.033, .24)], .022, bl, g, (x, -.83, piso + .01), bisel=.004)
    arbol(g, .98, -.32, .42, .23); matita(g, (-1.0, -.35, piso + .10), .15); matita(g, (-1.02, .12, piso + .09), .13, 0x4F8A3C)

def departamento(g):
    piso, pisos, h, an, fo = -1.0, 5, .335, 1.02, .86; caja('vereda', m_('vereda', 0xB4ACA1, .85), 0, -.02, piso - .04, 1.62, 1.42, .08, .02, padre=g)
    z0 = piso + .36; frente = -fo / 2; caja('planta baja', m_('piedra-oscura', 0x3B4A52, .55, coat=.3), 0, 0, piso + .18, an, fo, .36, .01, padre=g); caja('cuerpo', revoque(), 0, 0, z0 + pisos * h / 2, an + .04, fo + .02, pisos * h, .012, padre=g)
    caja('franja', m_('ladrillo-visto', LADRILLO, .8, bump=('ruido', 40, .5, .006)), -an / 2 + .15, .0, z0 + pisos * h / 2, .27, fo + .06, pisos * h + .02, .012, padre=g)
    caja('entrada', vidrio(True), .06, frente - .012, piso + .17, .30, .03, .30, .006, padre=g); caja('marco', metal('plata', .3), .06, frente - .02, piso + .17, .016, .03, .30, .002, padre=g); caja('alero', liso(PETROLEO, .4, .5), .06, frente - .12, piso + .37, .52, .28, .045, .012, padre=g)
    for x in (-.30, .38): ventana(g, x, frente - .004, piso + .19, .2, .2, True, 0x2A3338)
    baranda = m_('baranda', 0xBFE0E6, .08, coat=1, Transmission_Weight=.55)
    for k in range(pisos):
        z = z0 + k * h; suyo = k == 3  # el de la luz prendida y las plantas es el suyo
        ventana(g, -.355, frente - .03, z + .18, .15, .17, k in (1, 3)); caja('ventanal', liso(0x2A3338, .5, .2), .16, frente - .01, z + .165, .56, .04, .26, .006, padre=g)
        for s in (-1, 1): caja('hoja', vidrio(suyo or k == 0), .16 + s * .135, frente - .03, z + .165, .25, .02, .23, .003, padre=g)
        caja('losa', liso(0xFFFFFF, .6, .1), .16, frente - .13, z + .015, .70, .27, .035, .008, padre=g); caja('vidrio de la baranda', baranda, .16, frente - .25, z + .085, .68, .012, .115, .003, padre=g); [caja('costado', baranda, .16 + s * .34, frente - .13, z + .085, .012, .24, .115, .003, padre=g) for s in (-1, 1)]
        cil('pasamano', metal('plata', .3), (.16, frente - .25, z + .148), .010, .70, 'x', padre=g)
        if suyo: matita(g, (.42, frente - .18, z + .14), .055); matita(g, (-.08, frente - .18, z + .12), .05, 0x4F8A3C)
        for s in (-1, 1): [ventana_de_costado(g, s * (an / 2 + .02), y, z + .18) for y in (-.05, .24)]
    t = z0 + pisos * h; caja('terraza', liso(0xFFFFFF, .6, .1), 0, 0, t + .02, an + .12, fo + .12, .05, .012, padre=g); caja('piso', m_('loseta', 0xA5583B, .8), 0, 0, t + .045, an - .02, fo - .02, .02, .004, padre=g); caja('sala', revoque(), .2, .14, t + .15, .36, .34, .22, .01, padre=g)
    cil('tanque', liso(0x2E6FA3, .4, .5), (-.24, .14, t + .17), .13, .24, bisel=.03, padre=g); arbol(g, -.62, -.52, .30, .13, piso); arbol(g, .64, -.50, .26, .12, piso)
def ventana_de_costado(g, x, y, z): caja('marco', liso(0xFFFFFF, .5, .2), x, y, z, .04, .17, .17, .006, padre=g); caja('vidrio', vidrio(), x + math.copysign(.014, x), y, z, .03, .12, .12, .003, padre=g)

def auto(g):
    """Un auto chico de cinco puertas, sin marca. El largo va en x, con la trompa a la derecha."""
    pin = m_('pintura', 0xC4281F, .22, coat=1, coatr=.04); ne, vi, cr = m_('plastico', 0x1B1D21, .6), m_('vidrio-auto', 0x2C3E49, .34, coat=.08, coatr=.3, Specular_IOR_Level=.12), metal('plata', .18); piso, R = -.62, .235; ejes = (-.70, .72)
    S = lambda P: curva_abierta(P, 10)
    caja('calle', m_('asfalto', 0x4B4E55, .95, bump=('ruido', 60, .5, .008)), 0, 0, piso - .05, 2.85, 1.75, .10, .03, padre=g); [caja('raya', liso(0xF7F5EE, .7, .1), x, -.74, piso + .003, .42, .06, .012, .004, padre=g) for x in (-1.05, -.35, .35, 1.05)]; caja('cordon', m_('vereda', 0xB4ACA1, .85), 0, .80, piso + .02, 2.85, .16, .08, .015, padre=g)
    abajo = [(-1.13, .20), (-1.16, .34), (-1.12, .52), (-1.05, .62)]; arriba = [(-.6, .655), (.2, .64), (.62, .60), (.98, .52), (1.14, .40), (1.18, .28), (1.15, .18)]
    casco(g, S(abajo + arriba), .17, .57, pin, piso, ejes, R + .045)
    # la cabina: se angosta hacia el techo
    base = [(-1.06, .60), (-.99, .80), (-.84, .97), (-.6, 1.03), (-.15, 1.04), (.10, 1.0), (.36, .82), (.66, .60)]; cabina(g, S(base), .60, .52, .40, 1.04, vi, piso); techo(g, pin, piso, S(base))
    for s in (-1, 1):
        for x in ejes: rueda(g, x, s * .50, piso + R, R, s, ne, cr)
        for x in (-.36, .28): caja('manija', cr, x - .02, s * .578, piso + .52, .12, .025, .028, .01, padre=g)
        for x in (-.10, .47, -.62): caja('junta', ne, x, s * .5725, piso + .40, .008, .008, .34, .002, padre=g)
        caja('zocalo', ne, .01, s * .55, piso + .165, .92, .07, .07, .02, padre=g); bola((.40, s * .63, piso + .68), .075, pin, g, (.6, .9, .7)); 
        bola((1.075, s * .40, piso + .41), .105, m_('faro', 0xFFF6DC, .06, coat=1, Emission_Color=lin(0xFFF1C8), Emission_Strength=.5), g, (.62, 1.2, .72)); bola((-1.105, s * .43, piso + .47), .085, m_('luz-de-atras', 0xB5121B, .1, coat=1), g, (.5, .9, 1.4))
    caja('parrilla', ne, 1.155, 0, piso + .30, .05, .50, .10, .02, padre=g); caja('paragolpe', ne, 1.13, 0, piso + .19, .13, .80, .075, .035, padre=g); caja('patente', liso(0xF7F5EE, .5, .3), 1.20, 0, piso + .19, .012, .22, .065, .005, padre=g); caja('paragolpe', ne, -1.13, 0, piso + .22, .11, .82, .09, .035, padre=g)
def curva_abierta(P, n):
    from scipy.interpolate import splprep, splev
    t, _ = splprep(np.array(P, float).T, s=0, k=3); return np.array(splev(np.linspace(0, 1, n * len(P)), t)).T
def casco(g, borde, z_abajo, medio, m, piso, ejes, r):
    """El cuerpo: el perfil de costado con los lados redondeados y el lugar de las ruedas sacado."""
    lados = [(-1, .90), (-.985, .955), (-.93, .985), (-.75, 1), (0, 1.012), (.75, 1), (.93, .985), (.985, .955), (1, .90)]; medio_z = .40; P = []
    for x, z in borde: q = 1 - .10 * max(0, (abs(x) - .75) / .42) ** 2; P.append([(x * (1 - .04 * (abs(l) > .9)), l * medio * q, piso + medio_z + (z - medio_z) * k) for l, k in lados])
    v, f, uv = rejilla(P); o = objeto('casco', v, f, m, uv, padre=g); n, w = len(P), len(lados)
    extra = [list(range(0, n * w, w)), list(range(w - 1, n * w, w))[::-1]]; me = o.data; bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
    for c in extra: bm.faces.new([bm.verts[i] for i in c])
    bm.faces.new([bm.verts[i] for i in list(range(w))[::-1] + list(range((n - 1) * w, n * w))]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    for x in ejes:
        c = cil('hueco', m_('plastico', 0x1B1D21, .6), (x, 0, piso + .235), r, 2, 'y', padre=g); c.hide_render = True; c.display_type = 'WIRE'; k = mod(o, 'BOOLEAN', operation='DIFFERENCE', solver='EXACT'); k.object = c
        cil('pasarruedas', m_('plastico', 0x1B1D21, .6), (x, 0, piso + .26), r * .99, 1.02, 'y', padre=g)
def cabina(g, borde, z0, medio, medio_arriba, z1, m, piso):
    ancho = lambda z: medio + (medio_arriba - medio) * max(0, (z - z0) / (z1 - z0)); v, f, uv = rejilla([[(x, l * ancho(z), piso + z) for l in np.linspace(-1, 1, 9)] for x, z in borde]); o = objeto('cabina', v, f, m, uv, padre=g); n = len(borde); bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
    for c in (list(range(0, n * 9, 9)), list(range(8, n * 9, 9))[::-1]): bm.faces.new([bm.verts[i] for i in c])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); mod(o, 'BEVEL', width=.02, segments=3, limit_method='ANGLE', angle_limit=.9)
def techo(g, m, piso, borde):
    """El techo y los parantes, pintados como el cuerpo."""
    ancho = lambda z: .52 + (.40 - .52) * max(0, (z - .60) / .44); arriba = [(x, z) for x, z in borde if -.84 <= x <= .10]
    v, f, uv = rejilla([[(x, l * (ancho(z) + .012), piso + z + .012 - .02 * abs(l) ** 6) for l in np.linspace(-1, 1, 15)] for x, z in arriba]); o = objeto('techo', v, f, m, uv, padre=g); mod(o, 'SOLIDIFY', thickness=.035, offset=0); mod(o, 'BEVEL', width=.012, segments=2)
    for s in (-1, 1):
        lado = lambda x, z: (x, s * (ancho(z) + .008), piso + z)
        for a in ([(-1.05, .62), (-.98, .82), (-.84, .97), (-.76, .985)], [(.05, .985), (.20, .93), (.36, .82), (.66, .60)]): tubo('parante', [lado(*q) for q in a], .032, m, padre=g)
        for x0, x1 in ((-.12, -.10), (-.66, -.70)): tubo('parante', [lado(x0, .61), lado((x0 + x1) / 2, .8), lado(x1, .97)], .026, m, padre=g)
        tubo('borde', [lado(-1.05, .615), lado(-.2, .63), lado(.66, .60)], .02, m, padre=g)
def rueda(g, x, y, z, r, s, goma, metalico):
    q = vacio('rueda', (x, y, z), (0, 0, 0 if s < 0 else pi), padre=g); a = .085; o = torno(curva([(r * .6, -a), (r * .88, -a), (r * .985, -a * .7), (r, 0), (r * .985, a * .7), (r * .88, a), (r * .6, a)]), goma, q); o.rotation_euler = (P90, 0, 0)
    cil('llanta', metalico, (0, -a * .55, 0), r * .64, .05, 'y', bisel=.012, padre=q); cil('fondo', goma, (0, -a * .75, 0), r * .55, .05, 'y', padre=q)
    for i in range(5): t = i / 5 * 2 * pi + P90; b = caja('rayo', metalico, r * .31 * math.cos(t), -a * 1.06, r * .31 * math.sin(t), r * .56, .025, r * .17, .012, padre=q); b.rotation_euler = (0, -t, 0)
    cil('maza', metalico, (0, -a * 1.12, 0), r * .15, .04, 'y', bisel=.01, padre=q)

BIENES = dict(departamento=(.52, (0, -7.6, 2.5), (0, 0, .02)), casa=(.40, (0, -7.5, 3.1), (0, 0, -.12)), auto=(-.62, (0, -9.0, 2.7), (0, 0, -.16)))  # cuánto gira, desde dónde se mira y hacia dónde
def sacar_bien(nombre, lado, muestras):
    giro, desde, hacia = BIENES[nombre]; limpiar(); mundo(.6, 0xFFF6E6, 0x7A6A60); area((-3, -4, 4.6), (0, 0, 0), 2.2, 560, 0xFFE9CC); area((4, -3, 1.4), (0, 0, 0), 2.2, 150, 0xDCEBFF); area((1.8, 3.4, 3.4), (0, 0, 0), 2.2, 360, 0xFFE0B8); area((-1.7, -9.5, 3.2), (0, 0, 0), 4.2, 380, 0xFFF4E2)
    globals()[nombre](vacio('g', rot=(0, 0, giro))); camara(desde, hacia, 21); sacar(f'b-{nombre}.png', lado, lado, muestras)
def recortar(nombre, lado=560):
    """La miniatura sola, sin aire alrededor, lista para la pantalla."""
    from PIL import Image
    im = Image.open(f'b-{nombre}.png').convert('RGBA'); im = im.crop(im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()); k = lado / max(im.size)
    im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).save(f'{nombre}.webp', quality=88, method=6)
if __name__ == '__main__':
    for n in sys.argv[3:] or BIENES: sacar_bien(n, int(sys.argv[1]), int(sys.argv[2])); recortar(n); print(n, flush=True)
