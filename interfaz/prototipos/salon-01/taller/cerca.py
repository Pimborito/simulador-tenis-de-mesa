"""El acercamiento de un ambiente: se toca en el salón y se abre de cerca, con el detalle de la oficina. De ejemplo, la cantina."""
import math
from taller import *
from escena import nodo_madera
from base import *
from obra import paredes, ventanas_altas
from muebles import silla, maceta
from ambientes import damero, mostrador, heladera_de_bebidas, estantes
from detalles import *
import gente

VISTAS_DE_CERCA = {
    'pc': dict(x=(-4.4, 4.4), y=(-2.6, 2.6), razon=16 / 9, altura=31, lejos=2.2, alto_al_frente=1.6),
    'celular': dict(x=(-2.1, 2.1), y=(-5.4, 3.2), razon=393 / 760, altura=50, lejos=2.2, alto_al_frente=1.6),
}


def mesa_servida(x, y, semilla, socios):
    """Una mesa con sus dos sillas y quién está sentado. `socios`: (lado, datos) por cada uno."""
    mesa_de_cantina(x, y, semilla)
    for s in (-1, 1): silla(x + s * .80, y, s * math.pi / 2, MOSTAZA)
    for s, datos in socios: gente.sentado_en(x + s * .80, y, -s * math.pi / 2, **datos)


def tele(x, y, z, ancho=1.3):
    negro = mat('negro', 0x10151b, .3, .2); al = ancho * .58
    caja('marco-tv', negro, x, y - .04, z, ancho + .09, .07, al + .09, .02); caja('pantalla-tv', luz_propia('cancha-tv', 0x1f6d55, 1.0), x, y - .085, z, ancho, .012, al, 0)
    bl = luz_propia('linea-tv', 0xf4f7f2, 1.6)
    caja('mesa-tv', luz_propia('mesa-tv', 0x2b6fd0, 1.2), x, y - .095, z - .06, ancho * .5, .006, al * .22, 0); caja('red-tv', bl, x, y - .10, z - .03, .015, .006, al * .30, 0)
    for s in (-1, 1): cil('jugador-tv', luz_propia(f'jug{s}', 0xd8382e if s < 0 else MOSTAZA, 1.5), (x + s * ancho * .34, y - .10, z - .02), ancho * .045, .006, 'y'); caja('cuerpo-tv', luz_propia(f'jug{s}', 0xd8382e if s < 0 else MOSTAZA, 1.5), x + s * ancho * .34, y - .10, z - .13, ancho * .06, .006, al * .18, .02)


def bandera(x, y, z, ancho=1.5):
    caja('vara', nodo_madera('vara', MEDIO, 'x'), x, y - .05, z + .34, ancho + .15, .06, .06, .02); caja('bandera', mat('bandera', BORDO, .85, sheen=.4), x, y - .045, z, ancho, .02, .62, 0); caja('franja', mat('franja-b', MOSTAZA, .8), x, y - .06, z, ancho, .012, .13, 0)


def camiseta_enmarcada(x, y, z, color, vivo, k):
    g = vacio('cuadro-c', (x, y, z), (0, 0, 0), k)
    caja('marco-q', nodo_madera('marco-q', MEDIO, 'x'), 0, -.03, 0, 1.0, .06, .92, .02, padre=g); caja('lamina', mat('lamina', CREMA, .9), 0, -.065, 0, .86, .012, .78, 0, padre=g)
    camiseta_en(vacio('remera-q', (0, -.085, -.02), padre=g), color, vivo)


def cantina_de_cerca(v):
    (x0, x1), (y0, y1) = v['x'], v['y']; vertical = v['razon'] < 1; gente.preparar()
    gente.DETALLE.update(pelo=.45, cuerpo=.9)   # de cerca se ve todo
    damero(x0, x1, y0, y1, .55); paredes(v, True)
    an = 3.6 if not vertical else 2.7; cx = x0 + (2.55 if not vertical else 1.62); my = y1 - 1.25; hx = x1 - (.75 if not vertical else .6)
    mostrador(cx, my, an); heladera_de_bebidas(hx, y1); estantes(cx, y1, an - .2, (1.45, 1.98))
    pizarron(cx, y1, 2.55, 2.0, .62)
    gente.parado(cx - .1, y1 - .62, 0, semilla=52, edad='adulto', sexo='m', manos='libres', remera='f5ecd7', vivo='7a1f3d')
    gente.sentado_en(cx + an / 3, my - .80, math.pi, semilla=209, edad='adulto', sexo='m', asiento=.80, remera='2b5a6b', vivo='f4b52e')
    for x in (cx - an / 4, cx + an / 4): lampara_colgante(x, my, 3.6, 2.62)
    if not vertical:
        reloj_de_pared(.95, y1, 2.45, .30); tele(1.45, y1, 1.62, 1.25); cartel('escudo-pared', 't-escudo.png', 2.45, y1 - .07, 2.38, .95, .95)
        mesa_servida(.9, -.75, 2, ((-1, dict(semilla=201, sexo='f', edad='joven', remera='7a1f3d')), (1, dict(semilla=202, sexo='m', edad='mayor', remera='e0a43c', vivo='7a1f3d'))))
        mesa_servida(-2.55, -1.25, 3, ((-1, dict(semilla=203, sexo='m', edad='chico', remera='f5ecd7', vivo='7a1f3d')), (1, dict(semilla=204, sexo='f', edad='adulto', remera='2b5a6b'))))
        perro(2.6, -1.45, -.45); cajones(x1 - .5, y1 - 1.55, 3); maceta(x1 - .55, y0 + .6, 1.1); maceta(x0 + .45, y1 - .5, .9)
    else:
        reloj_de_pared(.85, y1, 2.62, .24); cartel('escudo-pared', 't-escudo.png', 1.55, y1 - .07, 2.50, .72, .72)
        mesa_servida(-.6, -.5, 2, ((-1, dict(semilla=201, sexo='f', edad='joven', remera='7a1f3d')), (1, dict(semilla=202, sexo='m', edad='mayor', remera='e0a43c', vivo='7a1f3d'))))
        mesa_servida(.6, -2.45, 3, ((-1, dict(semilla=203, sexo='m', edad='chico', remera='f5ecd7', vivo='7a1f3d')), (1, dict(semilla=204, sexo='f', edad='adulto', remera='2b5a6b'))))
        mesa_servida(-.55, -4.25, 6, ((-1, dict(semilla=205, sexo='m', edad='joven', remera='7a1f3d')),))
        perro(.8, -4.55, -.5); cajones(x1 - .42, y1 - 1.6, 3); maceta(x1 - .45, y0 + .45, .9); maceta(x0 + .42, y1 - .5, .85)
        bolso(x0 + .5, -1.6, 1.4)
    matafuego(x1 - .2, y0 + 1.6 if not vertical else .2, cartel=False)
    # la camiseta del club enmarcada, la titular y la suplente
    for x, z, color, vivo, k in (((x0 + .46, 2.28, BORDO, CREMA, .78), (hx, 2.52, MOSTAZA, BORDO, .74)) if not vertical else ((x0 + .36, 2.62, BORDO, CREMA, .62),)):
        camiseta_enmarcada(x, y1, z, color, vivo, k)
    mundo(.55, 0xfff4e2, 0x9a8a78)
    area((x0 + 1.0, y0 - 2.5, 5.5), (0, .5, .5), 3.0, 330, 0xfff0dc); area((x1 - .5, y0 + .5, 4.0), (0, .5, .8), 2.5, 110, 0xdfeaff); area((0, 0, 4.6), (0, .6, 0), 3.5, 120, 0xffe9c8)
