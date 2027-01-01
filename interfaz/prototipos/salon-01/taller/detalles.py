"""Los detalles que dan vida: cosas de las paredes, del piso, de las canchas, de la cantina y del perro del club."""
import math
import numpy as np
from taller import *
from escena import nodo_madera
from base import *

AGUA, NEGRO, BLANCO = 0x9fc4cf, 0x14181d, 0xf4f2ea


def cromo(): return mat('cromo', 0xc9ced3, .2, 1)


def esfera(nombre, m, p, r, escala=(1, 1, 1), giro=0):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=28, v_segments=16, radius=r); me = bpy.data.meshes.new(nombre); bm.to_mesh(me); bm.free()
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.materials.append(m); o = bpy.data.objects.new(nombre, me); o.location = p; o.scale = escala; o.rotation_euler = (0, 0, giro)
    bpy.context.scene.collection.objects.link(o); return o


def cartel(nombre, imagen, x, y, z, ancho, alto, inclinado=0):
    """Una imagen parada, mirando hacia adelante; `inclinado`: cuánto se echa para atrás, para que se lea desde arriba."""
    m = mat(nombre, img=imagen, rug=.6); n = m.node_tree.nodes; t = [a for a in n if a.type == 'TEX_IMAGE'][0]; b = n['Principled BSDF']
    m.node_tree.links.new(t.outputs['Alpha'], b.inputs['Alpha']); m.node_tree.links.new(t.outputs['Color'], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = .25
    g = vacio(nombre, (x, y, z), (-inclinado, 0, 0)); v = [(-ancho / 2, 0, -alto / 2), (ancho / 2, 0, -alto / 2), (ancho / 2, 0, alto / 2), (-ancho / 2, 0, alto / 2)]
    objeto(nombre, v, [(0, 1, 2, 3)], m, [(0, 0), (1, 0), (1, 1), (0, 1)], suave=False, padre=g); return g


# ---------- en las paredes ----------
def reloj_de_pared(x, y, z, r=.34):
    cil('aro', mat('aro-r', NEGRO, .3, .3), (x, y - .03, z), r, .06, 'y'); cil('esfera', mat('esfera-r', BLANCO, .5), (x, y - .065, z), r * .86, .012, 'y')
    ne = mat('aguja', NEGRO, .4)
    for largo, a, g in ((r * .5, 1.0, .045), (r * .7, -.6, .028)): o = caja('aguja', ne, x + math.sin(a) * largo / 2, y - .08, z + math.cos(a) * largo / 2, g, .008, largo, 0); o.rotation_euler = (0, a, 0)


def matafuego(x, y, z=.55, cartel=True):
    ro = mat('matafuego', 0xc62a1e, .25, coat=.6); cil('cuerpo', ro, (x, y, z), .13, .55, bisel=.06); cil('cuello', mat('negro-m', NEGRO, .4), (x, y, z + .33), .045, .12)
    tubo('manguera', [(x, y, z + .38), (x + .16, y - .05, z + .34), (x + .17, y - .08, z + .02)], .022, mat('negro-m', NEGRO, .4))
    if cartel: caja('cartel-m', mat('cartel-m', 0xd8382e, .5), x, y + .12, z + .78, .24, .02, .24, .005)


def ventilador(x, y, z):
    me = mat('reja', 0x9aa3ab, .3, .8); asp = mat('aspa', 0x4a7a8c, .35)
    for r in (.36, .27, .18): tubo('aro', [(x + r * math.cos(a), y - .22, z + r * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 17)[:-1]], .014, me, cierra=True)
    for i in range(8): a = i * math.pi / 4; tubo('rayo', [(x, y - .24, z), (x + .18 * math.cos(a), y - .24, z + .18 * math.sin(a)), (x + .36 * math.cos(a), y - .22, z + .36 * math.sin(a))], .01, me)
    for i in range(3): a = i * 2.1; esfera('aspa', asp, (x + .15 * math.cos(a), y - .17, z + .15 * math.sin(a)), .14, (1, .12, 1))
    cil('motor', mat('motor', NEGRO, .4), (x, y - .11, z), .09, .2, 'y', bisel=.02)


def tubo_de_luz(x, y, z, largo=1.4):
    caja('plafon', mat('plafon', 0xdfe3e4, .4), x, y - .05, z, largo + .12, .07, .14, .02); caja('tubo-luz', luz_propia('tubo-luz', 0xfff4da, 3.0), x, y - .11, z - .01, largo, .05, .06, .02)


def afiche(x, y, z, fondo, figura, ancho=.62, alto=.86, torcido=0):
    """Un afiche sin letras: un fondo, una paleta grande, la pelota y dos renglones de color."""
    g = vacio('afiche', (x, y - .012, z), (0, torcido, 0))
    caja('papel', mat(f'afiche{fondo:x}', fondo, .7), 0, 0, 0, ancho, .008, alto, 0, padre=g); f = mat(f'figura{figura:x}', figura, .7)
    cil('paleta-a', f, (0, -.008, .10 * alto), ancho * .27, .006, 'y', padre=g); o = caja('mango-a', f, -.17 * ancho, -.009, -.08 * alto, .09 * ancho, .006, .22 * alto, .004, padre=g); o.rotation_euler = (0, .6, 0)
    cil('pelota-a', mat('pel-a', BLANCO, .5), (.26 * ancho, -.01, .28 * alto), ancho * .08, .006, 'y', padre=g)
    for k, a in ((.28, .7), (.37, .5)): caja('renglon', f, 0, -.008, -k * alto, ancho * a, .006, alto * .035, 0, padre=g)


def pizarron(x, y, z, ancho=1.6, alto=1.0, semilla=2):
    """El pizarrón con rayas de tiza: el menú de la cantina o las llaves del torneo interno."""
    caja('marco-p', nodo_madera('marco-p', MEDIO, 'x'), x, y - .03, z, ancho + .12, .05, alto + .12, .012); caja('pizarra', mat('pizarra', 0x24433a, .8), x, y - .058, z, ancho, .012, alto, 0)
    ti = mat('tiza', 0xe8eee4, .9); rs = np.random.RandomState(semilla)
    for j in range(5):
        px, zz = x - ancho * .42, z + alto * .34 - j * alto * .17
        while px < x + ancho * .2:
            largo = rs.uniform(.06, .2) * ancho / 1.6; caja('raya', ti, px + largo / 2, y - .068, zz + rs.uniform(-.008, .008), largo, .004, .025 * alto, 0); px += largo + .05
        caja('precio', mat('tiza-a', MOSTAZA, .9), x + ancho * .36, y - .068, zz, ancho * .12, .004, .03 * alto, 0)


def camiseta_en(g, color, vivo=BLANCO):
    """La camiseta, mirando hacia adelante, colgada de `g`."""
    te = mat(f'remera{color:x}', color, .9, sheen=.4)
    pts = [(-.11, .30), (-.34, .20), (-.40, .02), (-.27, -.04), (-.22, .06), (-.23, -.34), (.23, -.34), (.22, .06), (.27, -.04), (.40, .02), (.34, .20), (.11, .30), (0, .22)]
    n = len(pts); v = [(a, 0, b) for a, b in pts] + [(a, .03, b) for a, b in pts]
    objeto('tela', v, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)], te, suave=False, padre=g)
    caja('franja', mat(f'vivo{vivo:x}', vivo, .8), 0, -.008, -.05, .45, .008, .06, 0, padre=g)


def camiseta_colgada(x, y, z, color, vivo=BLANCO, k=1.0):
    camiseta_en(vacio('camiseta', (x, y - .05, z), (0, 0, 0), k), color, vivo)
    tubo('percha', [(x - .12, y - .04, z + .29 * k), (x, y - .04, z + .40 * k), (x + .12, y - .04, z + .29 * k)], .012, cromo())


def espejo(x, y, z, ancho, alto):
    caja('marco-e', mat('marco-e', 0x9aa3ab, .3, .9), x, y - .03, z, ancho + .1, .05, alto + .1, .012); caja('espejo', mat('espejo', 0xbcd8e0, .05, .25, coat=1), x, y - .058, z, ancho, .012, alto, 0)
    br = luz_propia('brillo-e', 0xffffff, .9)   # las dos rayas de reflejo, para que no parezca una pantalla
    for dx, g in ((-.22, .09), (-.08, .035)): caja('brillo-e', br, x + dx * ancho, y - .068, z, g, .004, alto * .92, 0).rotation_euler = (0, .6, 0)


# ---------- en el piso ----------
def botella(x, y, z=0, color=0x2b8fd0):
    m = mat(f'botella{color:x}', color, .15, coat=.6); cil('botella', m, (x, y, z + .14), .06, .28, bisel=.025); cil('pico', mat('tapa-b', BLANCO, .5), (x, y, z + .31), .028, .06)


def bolso(x, y, giro, color=BORDO, vivo=MOSTAZA):
    g = vacio('bolso', (x, y, 0), (0, 0, giro)); te = mat(f'bolso{color:x}', color, .75, sheen=.3); vi = mat(f'asa{vivo:x}', vivo, .7)
    cil('cuerpo', te, (0, 0, .19), .19, .70, 'x', bisel=.09, padre=g)
    for s in (-1, 1): cil('banda', vi, (s * .2, 0, .19), .194, .06, 'x', padre=g)
    tubo('asa', [(-.2, 0, .36), (-.1, 0, .5), (.1, 0, .5), (.2, 0, .36)], .022, vi, padre=g)


def mochila(x, y, color):
    te = mat(f'mochila{color:x}', color, .75, sheen=.3); caja('mochila', te, x, y, .24, .40, .28, .48, .12, 6); caja('bolsillo', te, x, y - .15, .17, .28, .08, .22, .04, 5)


def toalla(x, y, z, color, giro=0, ancho=.42, largo=.30):
    o = caja('toalla', mat(f'toalla{color:x}', color, .95, sheen=.5), x, y, z, ancho, largo, .05, .02); o.rotation_euler = (0, 0, giro)


def marcador(x, y, giro=0):
    """El contador de puntos en su banquito: las dos hojas y los tanteadores de set."""
    g = vacio('marcador', (x, y, 0), (0, 0, giro))
    caja('banquito', mat('banquito', 0x2a333c, .5), 0, 0, .28, .50, .32, .56, .04, padre=g)
    for s, c in ((-1, 0xd8382e), (1, 0x2b6fb0)):
        o = caja('hoja-n', mat(f'num{c:x}', c, .5), s * .11, 0, .70, .19, .03, .27, .006, padre=g); o.rotation_euler = (-.3, 0, 0)
        caja('digito', mat('digito', BLANCO, .6), s * .11, -.06, .71, .045, .012, .14, 0, padre=g).rotation_euler = (-.3, 0, 0)


def pelotas_sueltas(x, y, cuantas, rx, ry, semilla):
    rs = np.random.RandomState(semilla)
    for _ in range(cuantas): bola(x + rs.uniform(-rx, rx), y + rs.uniform(-ry, ry), .06, .06)


def cono_de_marcar(x, y, color=0xf26a1b):
    cil('conito', mat(f'conito{color:x}', color, .5), (x, y, .08), .13, .16, r2=.02)


def felpudo(x, y, ancho, fondo, color=0x6b4a2e):
    caja('felpudo', mat('felpudo', color, 1, bump=('ruido', 120, .8, .012)), x, y, .02, ancho, fondo, .03, .008)


def bicicleta(x, y, giro, color=0xc62a1e):
    g = vacio('bici', (x, y, 0), (0, 0, giro)); go = mat('goma-bici', NEGRO, .7); m = mat(f'cuadro{color:x}', color, .3, .4, coat=.4)
    for s in (-1, 1):
        tubo('rueda', [(s * .55 + .34 * math.cos(a), 0, .36 + .34 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 21)[:-1]], .035, go, cierra=True, padre=g)
        for a in np.linspace(0, math.pi, 4)[:-1]: tubo('rayo', [(s * .55 - .32 * math.cos(a), 0, .36 - .32 * math.sin(a)), (s * .55, 0, .36), (s * .55 + .32 * math.cos(a), 0, .36 + .32 * math.sin(a))], .006, cromo(), padre=g)
    for a, b in (((-.55, .36), (-.2, .80)), ((-.2, .80), (.30, .82)), ((.30, .82), (.55, .36)), ((-.55, .36), (.02, .34)), ((.02, .34), (-.2, .80)), ((.02, .34), (.30, .82))):
        tubo('cano', [(a[0], 0, a[1]), ((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2), (b[0], 0, b[1])], .03, m, padre=g)
    caja('asiento', go, -.22, 0, .90, .22, .12, .05, .02, padre=g); tubo('manubrio', [(.30, .82, .02), (.30, 0, 1.0), (.30, 0, 1.0), (.30, -.22, 1.02)], .022, cromo(), padre=g)


def perro(x, y, giro=0):
    """El perro del club, dormido y hecho un bollo."""
    g = vacio('perro', (x, y, 0), (0, 0, giro)); pelo = mat('perro', 0xb9783f, .85, sheen=.4); claro = mat('perro-c', 0xead2a8, .85); ne = mat('perro-n', 0x2a1a10, .5)
    partes = [esfera('lomo', pelo, (0, 0, .17), .27, (1.35, 1.0, .68)), esfera('anca', pelo, (-.24, .05, .19), .22, (1.0, 1.0, .82)), esfera('pecho', claro, (.22, -.08, .13), .17, (1.1, 1.0, .65)),
              esfera('cabeza', pelo, (.36, -.20, .20), .165, (1.05, 1.0, .9)), esfera('hocico', claro, (.45, -.33, .14), .09, (1.0, 1.25, .8), .7), esfera('trufa', ne, (.51, -.40, .16), .032)]
    for dx, dy in ((.27, -.08), (.48, -.17)): partes.append(esfera('oreja', mat('perro-o', 0x8a5228, .85), (dx, dy, .28), .075, (.6, 1.0, 1.1), .6))
    for o in partes: o.parent = g
    for dx, dy in ((.36, -.335), (.43, -.30)): caja('ojo-d', ne, dx, dy, .235, .05, .012, .012, .004, padre=g).rotation_euler = (0, 0, .7)
    tubo('cola', [(-.40, .02, .14), (-.45, -.18, .09), (-.28, -.32, .07), (-.06, -.33, .07)], .05, pelo, radios=[1, .9, .7, .4], padre=g)
    for dx in (.12, .30): tubo('pata', [(dx - .1, -.18, .06), (dx, -.28, .05), (dx + .1, -.34, .05)], .05, claro, padre=g)


def gotera(x, y):
    """El balde que junta el agua del techo y el charco alrededor."""
    cil('charco', mat('charco', AGUA, .02, .3, coat=1), (x + .1, y - .1, .006), .55, .006); cil('balde-g', mat('balde-g', 0x6d7f88, .3, .7), (x, y, .20), .21, .40, r2=.26)
    cil('agua', mat('agua', AGUA, .03, coat=1), (x, y, .405), .235, .01); tubo('manija', [(x - .26, y, .40), (x, y - .2, .52), (x + .26, y, .40)], .012, cromo())


def trapeador(x, y):
    tubo('palo-t', [(x, y, .05), (x + .3, y + .2, 1.35)], .022, nodo_madera('palo-t', CLARO, 'z'))
    for i in range(14): a = i * .45; tubo('hebra', [(x, y, .10), (x + .14 * math.cos(a), y + .14 * math.sin(a), .03), (x + .24 * math.cos(a), y + .24 * math.sin(a), .02)], .018, mat('hebra', 0xd8d2bf, .95))


def bombita(x, y, desde=3.2, z=2.35):
    tubo('cable', [(x, y, desde), (x + .05, y, (desde + z) / 2), (x, y, z + .1)], .012, mat('cable', NEGRO, .6)); cil('portalampara', mat('cable', NEGRO, .6), (x, y, z + .06), .05, .12); esfera('foco', luz_propia('foco', 0xffd27a, 6.0), (x, y, z - .06), .09)


# ---------- de la cantina ----------
def mesa_de_cantina(x, y, semilla=1):
    cil('tapa-m', mat('tapa-m', 0xf1eee6, .2, coat=.5), (x, y, .74), .52, .05, bisel=.02); cil('borde-m', cromo(), (x, y, .715), .53, .03); cil('pie-m', cromo(), (x, y, .36), .045, .72); cil('base-m', mat('base-m', NEGRO, .4), (x, y, .03), .30, .05, bisel=.015)
    merienda(x, y, .77, semilla)


def merienda(x, y, z, semilla=1):
    """El plato de facturas, el termo, el mate y los vasos."""
    rs = np.random.RandomState(semilla); cil('plato-f', mat('plato-f', BLANCO, .2, coat=.5), (x - .14, y + .05, z + .012), .20, .02)
    masa = mat('factura', 0xd8963c, .45, coat=.3)
    for k in range(5):
        a = k * 1.26 + rs.rand(); cx, cy = x - .14 + .10 * math.cos(a), y + .05 + .10 * math.sin(a); g = rs.uniform(0, 6)
        tubo('medialuna', [(cx + .07 * math.cos(g + t), cy + .07 * math.sin(g + t), z + .045) for t in (0, .8, 1.6, 2.4)], .032, masa, radios=[.3, 1, 1, .3])
    cil('termo', mat('termo', 0xb3362c, .35, coat=.4), (x + .20, y + .12, z + .18), .085, .36, bisel=.02); cil('pico-t', mat('negro-t', NEGRO, .4), (x + .20, y + .12, z + .39), .06, .06)
    cil('mate', mat('mate', 0x4a2a17, .5), (x + .14, y - .14, z + .06), .075, .11, r2=.085); tubo('bombilla', [(x + .14, y - .14, z + .08), (x + .2, y - .18, z + .24)], .009, cromo())


def lampara_colgante(x, y, desde=3.4, z=2.55):
    tubo('cable', [(x, y, desde), (x, y, z)], .01, mat('cable', NEGRO, .6)); cil('pantalla-l', mat('pantalla-l', PETROLEO, .35, .3, coat=.4), (x, y, z - .08), .30, .22, r2=.09); cil('luz-l', luz_propia('luz-l', 0xffdf9e, 5.0), (x, y, z - .19), .22, .012)


def cajones(x, y, cuantos=3, color=0xc62a1e):
    """Los cajones de gaseosa apilados."""
    m = mat(f'cajon{color:x}', color, .4)
    for k in range(cuantos):
        caja('cajon', m, x, y, .16 + k * .32, .48, .34, .30, .025)
        for i in range(3):
            for j in range(2):
                if k == cuantos - 1: cil('tapita', mat('vidrio-v', 0x2f6b45, .1, coat=.8), (x - .15 + i * .15, y - .08 + j * .16, .16 + k * .32 + .17), .05, .10)


# ---------- de los otros ambientes ----------
def notebook(x, y, z, giro=0):
    g = vacio('notebook', (x, y, z), (0, 0, giro)); al = mat('aluminio', 0xb9c0c6, .3, .9)
    caja('base-n', al, 0, 0, .012, .46, .32, .024, .006, padre=g); o = caja('tapa-n', al, 0, .18, .16, .46, .022, .30, .006, padre=g); o.rotation_euler = (-.25, 0, 0)
    p = caja('pantalla-n', luz_propia('pantalla-n', 0x7fd0c4, 1.2), 0, .165, .16, .41, .004, .25, 0, padre=g); p.rotation_euler = (-.25, 0, 0)


def camara_en_tripode(x, y, giro=0):
    g = vacio('tripode', (x, y, 0), (0, 0, giro)); me = mat('tripode', NEGRO, .35, .6)
    for a in (0, 2.1, 4.2): tubo('pata-tr', [(0, 0, 1.0), (.18 * math.cos(a), .18 * math.sin(a), .5), (.36 * math.cos(a), .36 * math.sin(a), .02)], .022, me, padre=g)
    caja('camara', me, 0, 0, 1.12, .22, .34, .20, .04, padre=g); cil('lente', mat('lente', 0x2b4a6a, .08, .5), (0, .22, 1.12), .075, .12, 'y', padre=g); esfera('rec', luz_propia('rec', 0xff3b30, 4.0), (.07, -.12, 1.24), .03).parent = g


def casco(x, y, z, color=0xf4c51b):
    m = mat(f'casco{color:x}', color, .25, coat=.6); esfera('casco', m, (x, y, z), .26, (1, 1.05, .66)); cil('ala', m, (x, y, z - .02), .31, .035, bisel=.012)


# ---------- afuera ----------
def auto(x, y, giro, color):
    """Un auto redondeado, visto desde arriba: se lee por el techo, los vidrios y las ruedas."""
    g = vacio('auto', (x, y, 0), (0, 0, giro)); ch = mat(f'chapa{color:x}', color, .25, .3, coat=.8); vi = mat('vidrio-a', 0x1d3442, .06, .3, coat=1); go = mat('goma-a', NEGRO, .75)
    caja('carroceria', ch, 0, 0, .52, 3.1, 1.55, .52, .22, 6, padre=g); caja('cabina', vi, -.20, 0, .92, 1.65, 1.38, .46, .20, 6, padre=g); caja('techo', ch, -.28, 0, 1.15, 1.05, 1.30, .10, .05, 5, padre=g)
    for a in (-1, 1):
        for b in (-1, 1): cil('rueda-a', go, (a * 1.0, b * .74, .28), .28, .24, 'y', bisel=.06, padre=g); cil('llanta', cromo(), (a * 1.0, b * .865, .28), .13, .02, 'y', padre=g)
    for b in (-1, 1):
        caja('faro', luz_propia('faro', 0xfff0c0, 1.5), 1.545, b * .52, .56, .03, .26, .12, .01, padre=g); caja('luz-t', mat('luz-t', 0xd8231a, .2, coat=1), -1.545, b * .52, .60, .03, .26, .10, .01, padre=g)


def yuyos(x, y, semilla):
    rs = np.random.RandomState(semilla); m = mat('yuyo', 0x6f8a3a, .9)
    for _ in range(9):
        dx, dy = rs.normal(0, .12, 2); tubo('yuyo', [(x + dx, y + dy, 0), (x + dx * 1.6, y + dy * 1.6, rs.uniform(.08, .18)), (x + dx * 2.6, y + dy * 2.6, rs.uniform(.14, .3))], .022, m, radios=[1, .7, .1])


def farol(x, y):
    me = mat('poste-f', 0x23282d, .35, .6); cil('poste-f', me, (x, y, 1.3), .05, 2.6); tubo('brazo-f', [(x, y, 2.55), (x, y - .2, 2.75), (x, y - .45, 2.68)], .035, me); esfera('foco-f', luz_propia('foco-f', 0xffe2a0, 4.0), (x, y - .47, 2.6), .12, (1, 1, .7))
