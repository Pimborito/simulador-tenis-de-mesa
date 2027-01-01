"""El salón del club propio visto desde arriba, como una maqueta: el local y, aparte, cada cosa que se le va sumando.

    python3 salon.py <pc|celular> piezas <ancho> <muestras> [pieza,pieza]   → una imagen por pieza (todas o las pedidas) y piezas-<vista>.json
    python3 salon.py <pc|celular> cantina <ancho> <muestras>                → salon-<vista>-cantina.png, el acercamiento de ese ambiente

Después, al_juego.py pasa las piezas a la pantalla, que las junta según lo que tiene el club. Se corre desde una carpeta armada con `sh preparar.sh <carpeta>`.
Coordenadas de Blender: x a la derecha, y hacia el fondo, z hacia arriba.

    base, obra          los colores, los planos, los pisos y las paredes
    cancha, muebles     las mesas y lo de jugar; los muebles sueltos
    ambientes, entrada  cada mejora; la puerta, la vereda, el cartel y la calle
    detalles            relojes, matafuegos, el perro, la merienda, los autos…
    gente, poblacion    los personajes del juego; quién está y dónde
    piezas, al_juego    cómo se dibuja cada cosa aparte; cómo pasa a la pantalla
    cerca               el acercamiento de un ambiente
"""
import os, sys, math, json
import numpy as np
from taller import *
from bpy_extras.object_utils import world_to_camera_view   # recién después de bpy, que lo trae el taller
from mathutils import Euler
from escena import nodo_madera
from base import *
from obra import *
from cancha import *
from muebles import *
from ambientes import *
from detalles import *
from entrada import frente, calle, lugares_de_entrada
from cerca import cantina_de_cerca, VISTAS_DE_CERCA
from piezas import Pieza, construir, mostrar, dibujar
import gente, poblacion as P

# Cada vista es el mismo salón acomodado para su forma: dónde van las paredes, las mesas, el lugar de cada mejora y la entrada.
VISTAS = {
    'pc': dict(
        x=(-13.2, 13.2), y=(-7.2, 7.4), frente=3.5, razon=16 / 9, altura=50, fov=17,
        mesas=dict(columnas=(-6.4, -2.3, 1.8, 5.9), filas=(1.75, -.75, -3.25, -5.75)),
        vestuario=(-13.2, -8.8, 3.9, 7.4), video=(-8.8, -4.2, 3.9, 7.4), cantina=(-4.2, 3.2, 3.9, 7.4), visitantes=(3.2, 8.4, 3.9, 7.4), kine=(8.4, 13.2, 3.9, 7.4),
        gimnasio=(-13.2, -8.9, -7.2, 2.7), lanzabolas=(8.7, 13.2, -7.2, 2.7),
        entrada=dict(puerta=-.2, cartel=-3.2, autos=((-10.2, 0), (-6.4, math.pi), (4.6, 0), (9.0, 0))),
    ),
    'celular': dict(
        x=(-6.0, 6.0), y=(-14.0, 12.4), frente=3.5, razon=393 / 760, altura=57, fov=16,
        mesas=dict(columnas=(-4.38, -1.46, 1.46, 4.38), filas=(3.1, -.55, -4.2, -7.85), vertical=True),
        vestuario=(-6.0, -1.8, 9.0, 12.4), cantina=(-1.8, 6.0, 9.0, 12.4), video=(-6.0, -1.8, 5.5, 9.0), visitantes=(-1.8, 2.3, 5.5, 9.0), kine=(2.3, 6.0, 5.5, 9.0),
        gimnasio=(-6.0, 0, -14.0, -10.2), lanzabolas=(0, 6.0, -14.0, -10.2),
        entrada=dict(puerta=-.9, cartel=-3.9, autos=((-4.3, math.pi), (1.35, 0), (4.6, math.pi))),
    ),
}
ZONAS = ('vestuario', 'video', 'cantina', 'visitantes', 'kine', 'gimnasio', 'lanzabolas')
AL_COSTADO = ('gimnasio', 'lanzabolas')   # van al costado (en el celular, adelante) y no llevan tabique
CLASES = (1, 2, 5, 10)   # las mesas donde puede haber un profe con su balde
# En qué lugar (columna, fila) va cada mesa según se van sumando: del medio para afuera, y al final la fila de adelante.
ORDEN_DE_MESAS = ((1, 1), (2, 1), (1, 2), (2, 2), (0, 1), (3, 1), (0, 2), (3, 2), (1, 0), (2, 0), (0, 0), (3, 0), (1, 3), (2, 3), (0, 3), (3, 3))


def _afiches_de_antes(v):
    (x0, x1), (_, y1) = v['x'], v['y']; ancho = x1 - x0; celular = v['razon'] < 1
    afiche(x0 + ancho * .34, y1, 1.75, 0x2b5a6b, 0xe0a43c, .8, 1.1, .20)
    afiche(x0 + ancho * (.90 if not celular else .50), y1, 1.55 if not celular else 1.2, 0xc9bc9c, 0x9a4a2e, .7, .95, -.06)


def base_vieja(v):
    """Como estaba al empezar: el mosaico, el revoque roto y lo poco que hay en la pared."""
    (x0, x1), (y0, y1) = v['x'], v['y']; ancho = x1 - x0; celular = v['razon'] < 1
    piso_de_baldosas(); paredes(v, False); plano('piso', mat('granito', img='t-granito.png', rug=.45, coat=.2), x0, x1, y0, y1, 0, 6.4)
    ventanas_altas(v, x0 + ancho * .24, y1, 1.6); ventanas_altas(v, x0 + ancho * (.78 if not celular else .74), y1, 1.6)
    reloj_de_pared(x0 + ancho * .41, y1, 2.35); matafuego(x0 + ancho * .57, y1 - .15); matafuego(x0 + .2, y0 + 1.6, cartel=False)
    tubo_de_luz(x0 + ancho * .12, y1, 2.82); ventilador(x1 - (1.5 if not celular else 1.0), y1, 2.3)
    frente(v, False)


def base_nueva(v):
    """Con piso y luces: la goma, las paredes pintadas y lo de la casa colgado."""
    (x0, x1), (y0, y1) = v['x'], v['y']; ancho = x1 - x0; vertical = v['razon'] < 1; ys = v['mesas']['filas']
    piso_deportivo(); paredes(v, True); plano('piso', mat('goma', img='t-deportivo.png', rug=.42, coat=.25), x0, x1, y0, y1, 0, 3.0)
    a, b = v['cantina'][:2]; va, vb = v['visitantes'][:2]
    for x in (np.linspace(x0 + 2.0, x1 - 2.0, 5) if not vertical else (x0 + 2.0, x1 - 2.6)): tubo_de_luz(x, y1, 2.84)
    ventilador(x0 + 1.6, y1, 2.38); ventilador(x1 - 1.3, y1, 2.38)
    reloj_de_pared(vb - .6 if vertical else (va + vb) / 2, y1, 2.38)
    cartel('escudo-pared', 't-escudo.png', a + .15 if not vertical else 2.75, y1 - .07, 2.30, 1.10, 1.10)
    bx = b - (2.2 if not vertical else 1.8)
    caja('vara', nodo_madera('vara', MEDIO, 'x'), bx, y1 - .05, 2.68, 1.55, .06, .06, .02); caja('bandera', mat('bandera', BORDO, .85, sheen=.4), bx, y1 - .045, 2.36, 1.4, .02, .58, 0); caja('franja', mat('franja-b', MOSTAZA, .8), bx, y1 - .06, 2.36, 1.4, .012, .12, 0)
    if not vertical: afiche(v['vestuario'][1] - .1, y1, 2.28, 0x2b5a6b, 0xe0a43c, .55, .76, 0)
    ventanas_altas(v, x0 + 3.4 if vertical else x1 - 3.6, y1, 1.3)
    ex = x1 - .2; ey = (ys[0] + ys[1]) / 2 if not vertical else 1.0   # las copas, en la pared del costado
    caja('estante-copas', nodo_madera('estante-k', CLARO, 'y'), ex, ey, 1.75, .36, 2.6, .06, .012)
    for i, (h, col) in enumerate(((.42, 0xc9ced3), (.55, 0xe0ad3a), (.40, 0xb8733c), (.60, 0xe0ad3a), (.42, 0xc9ced3))): copa(ex, ey - 1.0 + i * .5, 1.78, h, col)
    for x, y in ((x0 + .5, y0 + .5), (x1 - .5, y0 + .5)) if not vertical else ((x0 + .5, -9.9), (x1 - .5, -9.9)): maceta(x, y)
    for y in (ys[1], ys[3]): matafuego(x0 + .2, y, cartel=False); matafuego(x1 - .2, y - .8, cartel=False)
    frente(v, True)


def lugar_de_mesa(v, k):
    i, j = ORDEN_DE_MESAS[k]; return v['mesas']['columnas'][i], v['mesas']['filas'][j]


def mesa_en_su_lugar(v, k, como):
    """La mesa número `k` con lo suyo: el separador de atrás, el marcador o el toallero, y las cosas de quienes juegan."""
    i, j = ORDEN_DE_MESAS[k]; xs, ys = v['mesas']['columnas'], v['mesas']['filas']; x, y = xs[i], ys[j]; vertical = v['mesas'].get('vertical', False)
    mesa(x, y, torneo=como == 'torneo', gastada=como == 'gastada', vertical=vertical, paletas=i in (0, 2) and (i + j) % 2 == 1 or k == 0)
    if j: medio = (ys[j - 1] + y) / 2; mitad = (xs[1] - xs[0]) / 2; vallas(x - mitad + .03, x + mitad - .03, medio, color=0x5a6b80 if como == 'gastada' else BORDO)
    rs = np.random.RandomState(100 + k)
    if j < 3:
        medio = (y + ys[j + 1]) / 2
        if (i + j) % 2 == 0: marcador(x + (.55 if vertical else 1.0), medio + (.32 if vertical else .33))
        else: toallero(x - (.55 if vertical else 1.0), medio + .3, CREMA if i % 2 else MOSTAZA)
    if k % 2: botella(x + rs.uniform(-.9, .9) * (.6 if vertical else 1), y - (.95 if not vertical else 1.55), 0, (0x2b8fd0, 0xd8382e, 0x2f8a5b, 0xf4efe2)[k % 4])
    if k % 4 == 1: bolso(x + (.5 if vertical else 1.2), y - (1.5 if vertical else 1.0), .2 * k, (BORDO, PETROLEO)[k % 8 > 3], MOSTAZA)
    for _ in range(3 if como == 'gastada' else 2): bola(x + rs.uniform(-1.2, 1.2), y + rs.uniform(-1.1, 1.1), .06, .055)


def lugares_grandes(v):
    """Los rectángulos (x0, x1, y0, y1) de lo que no es un ambiente: piso y luces en obra, la calle y la cancha de alto rendimiento."""
    (x0, x1), (y0, _) = v['x'], v['y']; xs, ys = v['mesas']['columnas'], v['mesas']['filas']; vertical = v['mesas'].get('vertical', False)
    piso = (v['visitantes'][0], v['kine'][1], v['kine'][2], v['kine'][3])
    calle_ = (x0, x1, y0 - v['frente'] + .15, y0 - 1.6)
    centro = (x0 + .15, x1 - .15, ys[0] - 1.75, ys[0] + 1.85) if vertical else (xs[0] - 2.0, xs[-1] + 2.0, ys[0] - 1.15, ys[0] + 1.25)
    return dict(piso=piso, calle=calle_, centro=centro)


def adentro_de_la_zona(v, z):
    a, b, c, d = v[z]; return (a, b, c, d) if z in AL_COSTADO else (a + .08, b - .08, c, d - .06)


def catalogo(v):
    """Todas las piezas de esta vista, por nombre. Los lugares de lo suelto dependen de la forma del salón."""
    (x0, x1), (y0, y1) = v['x'], v['y']; xs, ys = v['mesas']['columnas'], v['mesas']['filas']; vertical = v['mesas'].get('vertical', False); L = lugares_de_entrada(v)
    secretaria = (x0 + 1.5, y0 + 4.2) if not vertical else (x0 + 1.5, ys[-1] - 1.6)
    banco_en = (x1 - .55, y0 + 5.0) if not vertical else (x1 - .55, ys[3])
    gotera_en = (x0 + 6.0, ys[3] + .3) if not vertical else (x0 + 2.0, ys[3] + .6)
    perro_en = ((xs[2] + xs[3]) / 2, y0 + 1.0) if not vertical else (0, -9.75)

    def dibujo_de_secretaria():
        ex, ey = secretaria
        caja('tabla-e', nodo_madera('escritorio', MEDIO, 'x'), ex, ey, .76, 1.4, .8, .06, .015)
        for a in (-1, 1):
            for c in (-1, 1): caja('pata-e', mat('pata-e', 0x3a2a1c, .6), ex + a * .62, ey + c * .32, .37, .07, .07, .74, .01)
        caja('cuaderno', mat('cuaderno', 0x2b4a7a, .6), ex - .2, ey, .80, .42, .3, .03, .006); cil('termo', mat('termo', 0xb3362c, .35, coat=.4), (ex + .42, ey + .12, .97), .09, .36, bisel=.02); cil('mate', mat('mate', 0x4a2a17, .5), (ex + .2, ey - .14, .84), .08, .11, r2=.09)
        silla(ex, ey - .75, 0, 0x8a7a66); silla(ex + 1.1, ey + .1, math.pi / 2, 0x8a7a66)

    def dibujo_de_banco():
        bx, by = banco_en
        banco(bx, by, 2.6, math.pi / 2, True); bolso(x1 - .75, by - 1.8, math.pi / 2, 0x2b4a7a, 0xd9d2bd); mochila(x1 - 1.15, by + 1.0, 0x2f7a43); botella(x1 - 1.0, by + .55); toalla(bx, by + .95, .52, 0xf4efe2, 1.5)

    def dibujo_de_gotera():
        gx, gy = gotera_en; gotera(gx, gy); trapeador(gx - 1.3, gy - .4)

    def dibujo_de_perro():
        px, py = perro_en; perro(px, py, -.3); cil('plato-p', mat('plato-p', 0x2b6fb0, .4), (px + .9, py - .2, .05), .17, .09, r2=.14)

    c = {
        'base-vieja': Pieza(lambda: base_vieja(v)), 'base-nueva': Pieza(lambda: base_nueva(v)),
        'calle-tierra': Pieza(lambda: calle(v, False), capa=0), 'calle-asfalto': Pieza(lambda: calle(v, True), capa=0),
        'afiches': Pieza(lambda: _afiches_de_antes(v), y1), 'bombita': Pieza(lambda: bombita(x0 + (x1 - x0) * .50, y1 - .55, 3.05, 2.30), y1 - .8),
        'gotera': Pieza(dibujo_de_gotera, gotera_en[1] - .7), 'secretaria': Pieza(dibujo_de_secretaria, secretaria[1] - 1.0),
        'banco': Pieza(dibujo_de_banco, banco_en[1] - 2.0), 'perro': Pieza(dibujo_de_perro, perro_en[1] - .4),
    }

    # las mejoras: terminadas, en obra o sin comprar; las de atrás llevan su tabique al costado y, si queda otra detrás, al frente
    mejoras = dict(vestuario=vestuario, video=video, cantina=cantina, visitantes=visitantes, kine=kinesiologia, gimnasio=gimnasio, lanzabolas=lanzabolas)
    de_atras = {z: adentro_de_la_zona(v, z) for z in ZONAS}; grandes = lugares_grandes(v)
    for i, z in enumerate(ZONAS):
        a, b, cc, d = v[z]; adentro = de_atras[z]

        def terminada(z=z, adentro=adentro, a=a, b=b, cc=cc, d=d):
            mejoras[z](*adentro, *([d > y1 - .5] if z == 'video' else []))
            if z in AL_COSTADO: return
            if a > x0: tabique(a - .07, a + .07, cc, d)
            if d < y1 - .5: tabique(a, b, d - .07, d + .07)

        c[z] = Pieza(terminada, cc)
        c[f'obra-{z}'] = Pieza(lambda adentro=adentro: en_obra(*adentro), cc)
        c[f'vacio-{z}'] = Pieza(lambda adentro=adentro, i=i: rincon_vacio(*adentro, 40 + i), cc + (d - cc) * .3)
    c['obra-piso'] = Pieza(lambda: piso_en_obra(*grandes['piso']), grandes['piso'][2])
    c['obra-calle'] = Pieza(lambda: calle_en_obra(*grandes['calle']), -100, capa=0)
    c['centro-piso'] = Pieza(lambda: piso_de_alto_rendimiento(*grandes['centro']), 200)   # debajo de todo lo de adentro
    c['centro'] = Pieza(lambda: pendones(*grandes['centro']), grandes['centro'][3] - .25)
    c['obra-centro'] = Pieza(lambda: obra_del_centro(*grandes['centro']), grandes['centro'][2])

    for k in range(len(ORDEN_DE_MESAS)):
        x, y = lugar_de_mesa(v, k); adelante = y - (1.4 if vertical else .8)
        for como in ('comun', 'gastada', 'torneo'): c[f'mesa-{k}-{como}'] = Pieza(lambda k=k, como=como: mesa_en_su_lugar(v, k, como), adelante)
        c[f'gente-mesa-{k}'] = Pieza(lambda x=x, y=y, k=k: P.pareja(x, y, vertical, k), adelante - .05, sobre=f'mesa-{k}-comun')
        if k in CLASES: c[f'clase-{k}'] = Pieza(lambda x=x, y=y, k=k: P.clase_con_balde(x, y, vertical, k), adelante - .05, sobre=f'mesa-{k}-comun')

    # quién está en cada ambiente; se dibuja con su mejora delante, para que el mueble lo tape cuando corresponde
    adentro_de = dict(cantina=P.en_la_cantina, vestuario=P.en_el_vestuario, video=P.mirando_video, visitantes=P.en_visitantes, kine=P.en_kinesiologia, gimnasio=P.en_el_gimnasio, lanzabolas=P.con_el_lanzabolas)
    for z, quien in adentro_de.items(): c[f'gente-{z}'] = Pieza(lambda quien=quien, z=z: quien(*de_atras[z]), c[z].frente - .01, sobre=z)
    for z in ZONAS + ('piso',):
        a, b, cc, d = grandes['piso'] if z == 'piso' else de_atras[z]
        c[f'gente-obra-{z}'] = Pieza(lambda a=a, b=b, cc=cc: P.albanil(a + (b - a) * .68, cc + 1.05), cc - .01, sobre=f'obra-{z}')
    a, b, cc, d = grandes['calle']
    c['gente-obra-calle'] = Pieza(lambda a=a, b=b, cc=cc, d=d: P.albanil(a + (b - a) * .38, (cc + d) / 2), -101, sobre='obra-calle', capa=0)
    a, b, cc, d = grandes['centro']
    c['gente-obra-centro'] = Pieza(lambda b=b, cc=cc: P.albanil(b - 1.2, cc + .35), cc - .01, sobre='obra-centro')
    c['gente-centro'] = Pieza(lambda a=a, cc=cc, d=d: P.en_el_centro(a + .75, (cc + d) / 2), cc - .01, sobre='centro')
    c['gente-secretaria'] = Pieza(lambda: P.en_la_secretaria(*secretaria), c['secretaria'].frente - .01, sobre='secretaria')
    c['gente-banco'] = Pieza(lambda: P.esperando_en_el_banco(*banco_en), c['banco'].frente - .01, sobre='banco')
    c['gente-entrada'] = Pieza(lambda: P.llegando(L['puerta'], L['vereda']), y0 - 1.0)
    return c


def donde_van_los_letreros(v):
    """El punto del salón de cada lugar donde puede ir un cartelito: sin comprar o terminado, y en obra."""
    celular = v['razon'] < 1; (x0, x1), (y0, y1) = v['x'], v['y']; grandes = lugares_grandes(v); puntos = {}
    for z in ZONAS:   # los carteles van en el borde de la zona, para no tapar lo que hay adentro
        a, b, c, d = v[z]; adelante = z in AL_COSTADO
        puntos[z] = ((a + b) / 2, c, 1.0)
        puntos[f'obra-{z}'] = ((a + b) / 2, d + .6 if celular else d, .4) if adelante else ((a + b) / 2, c, .6) if celular else ((a + b) / 2, d - .1, 2.45)
    a, b, c, d = grandes['piso']
    puntos['piso'] = ((x0 + x1) / 2, y1, 1.6); puntos['obra-piso'] = ((a + b) / 2, c - .35, .4) if celular else ((a + b) / 2, c - .2, .4)
    a, b, c, d = grandes['calle']
    puntos['calle'] = puntos['obra-calle'] = (a + (b - a) * .72, (c + d) / 2, .3)
    a, b, c, d = grandes['centro']
    puntos['centro'] = puntos['obra-centro'] = ((a + b) / 2, c, .2)
    return puntos


def para_la_pantalla(v, camara_, ancho, alto):
    """Lo que la pantalla necesita saber de la imagen, en sus píxeles: dónde se toca cada lugar, dónde van los carteles, las mesas
    y los escudos (cada uno con su centro, su tamaño y lo torcido que está)."""
    def punto(p):
        x, y = donde_se_ve(camara_, p); return np.array((x * ancho, y * alto))

    def caja_de(a, b, c, d, z=0):
        q = np.array([punto((x, y, h)) for x in (a, b) for y, h in ((c, 0), (d, 0), (d, z))])
        x0, y0 = q.min(axis=0); x1, y1 = q.max(axis=0); return [round(float(n)) for n in (x0, y0, x1 - x0, y1 - y0)]

    def escudo_en(centro, lado, giro):
        m = Euler(giro, 'XYZ').to_matrix(); c = Vector(centro)
        izq, der, abajo, arriba = (punto(c + m @ Vector(p)) for p in ((-lado / 2, 0, 0), (lado / 2, 0, 0), (0, 0, -lado / 2), (0, 0, lado / 2)))
        x, y = punto(c); ancho_, alto_ = der - izq, abajo - arriba
        return dict(x=round(float(x), 1), y=round(float(y), 1), ancho=round(float(np.hypot(*ancho_)), 1), alto=round(float(np.hypot(*alto_)), 1), giro=round(math.degrees(math.atan2(ancho_[1], ancho_[0])), 1))

    grandes = lugares_grandes(v); vertical = v['mesas'].get('vertical', False)
    zonas = {z: caja_de(*v[z], z=.8 if z in AL_COSTADO else 1.9) for z in ZONAS} | {z: caja_de(*grandes[z]) for z in ('calle', 'centro')}
    mesas = []
    for k in range(len(ORDEN_DE_MESAS)):
        x, y = lugar_de_mesa(v, k); mx, my = (.8, 1.4) if vertical else (1.4, .8); mesas.append(caja_de(x - mx, x + mx, y - my, y + my, .76))

    L = lugares_de_entrada(v); cx, cy = L['cartel']; escudos = {}
    for nombre, ancho_, z, ry in (('viejo', 1.2, .98, .09), ('nuevo', 1.5, 1.18, 0)):   # como en entrada.cartel_del_club
        giro = (-.45, ry, 0); centro = Vector((cx, cy, z)) + Euler(giro, 'XYZ').to_matrix() @ Vector((0, -.032, 0))
        escudos[nombre] = escudo_en(centro, ancho_ * .72, giro)
    a = v['cantina'][0]; y1 = v['y'][1]
    escudos['pared'] = escudo_en((2.75 if vertical else a + .15, y1 - .07, 2.30), 1.10, (0, 0, 0))
    carteles = {nombre: [round(float(n)) for n in punto(p)] for nombre, p in donde_van_los_letreros(v).items()}
    return dict(zonas=zonas, carteles=carteles, mesas=mesas, escudos=escudos)


def luces(v, nuevo):
    (x0, x1), (y0, y1) = v['x'], v['y']; y0 -= v['frente']; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; lado = max(x1 - x0, y1 - y0)
    if nuevo:
        mundo(.55, 0xf4f7ff, 0xa89a88)
        for x in (x0 * .55, x1 * .55):
            for y in (y0 * .55, y1 * .55): area((x, y, 8), (x, y, 0), lado * .2, 620, 0xfff6ea)
        area((cx - 8, y0 - 8, 14), (cx, cy, 0), 8, 1500, 0xfff0dc)
    else:
        mundo(.45, 0xe4e6ea, 0x8a7a66)
        area((cx - 9, y0 - 6, 13), (cx, cy, 0), 5, 2300, 0xffe6c4)
        area((cx + 4, cy - 1, 7), (cx, cy - 1, 0), lado * .2, 260, 0xffefd8)


def encender(v, nuevo):
    for o in [o for o in bpy.context.scene.objects if o.type == 'LIGHT']: bpy.data.objects.remove(o)
    luces(v, nuevo)
    for o in bpy.context.scene.objects:
        if o.type == 'LIGHT': o.visible_glossy = False   # si no, las luces se reflejan en el piso como dos cuadros claros


def camara_que_lo_encuadra(v, frente_=0.0, lejos=2.6):
    """La cámara mira desde adelante y arriba; la lente y el corrimiento se ajustan para que el salón entre justo."""
    (x0, x1), (y0, y1) = v['x'], v['y']; y0 -= frente_; el = math.radians(v['altura']); centro = Vector(((x0 + x1) / 2, (y0 + y1) / 2, .5)); d = max(x1 - x0, y1 - y0) * lejos
    ojo = centro + Vector((0, -math.cos(el), math.sin(el))) * d; o = camara(tuple(ojo), tuple(centro), 20); bpy.context.view_layer.update()
    inv = o.matrix_world.inverted(); tx, ty = [], []
    for x in (x0 - .26, x1 + .26):
        for y, z in ((y0 - .26, -.42), (y0 - .26, .1), (y1 + .26, -.42), (y1 + .26, ALTO), (y0, v.get('alto_al_frente', 1.6))):
            q = inv @ Vector((x, y, z)); tx.append(q.x / -q.z); ty.append(q.y / -q.z)
    mx, my = (max(tx) + min(tx)) / 2, (max(ty) + min(ty)) / 2; an, al = max(tx) - min(tx), max(ty) - min(ty); r = v['razon']
    c = o.data; c.sensor_fit = 'HORIZONTAL'; medio = max(an, al * r) / 2 * 1.015; c.angle_x = 2 * math.atan(medio)
    mayor = 1 if r >= 1 else 1 / r   # el corrimiento se mide sobre el lado largo de la imagen
    c.shift_x = mx / (2 * medio) / mayor; c.shift_y = my / (2 * medio) / mayor; c.clip_end = 500; return o


def donde_se_ve(camara_, punto):
    """En qué parte de la imagen cae un punto del salón, de 0 a 1 desde arriba a la izquierda."""
    bpy.context.view_layer.update(); q = world_to_camera_view(bpy.context.scene, camara_, Vector(punto)); return [q.x, 1 - q.y]


def dibujar_el_salon(vista, ancho, muestras, pedidas=None):
    """Todas las piezas, o solo las `pedidas` (para dibujarlas por tandas o rehacer algunas)."""
    v = VISTAS[vista]; alto = round(ancho / v['razon']); s = bpy.context.scene; s.render.resolution_x, s.render.resolution_y = ancho, alto
    c = catalogo(v); gente.preparar(); manifiesto = f'piezas-{vista}.json'
    nombres = list(c) if pedidas is None else [n for n in c if n in pedidas or any(n.startswith(p[:-1]) for p in pedidas if p.endswith('*'))]
    propias = list(nombres); nombres = list(dict.fromkeys(nombres + [c[n].sobre for n in nombres if c[n].sobre]))
    nombres.sort(key=lambda n: not n.startswith(('gente-', 'clase-')))   # la gente primero: con el salón ya armado, cada persona tarda mucho más
    objetos = construir(c, list(dict.fromkeys(nombres + ['base-nueva']))); cam = camara_que_lo_encuadra(v, v['frente'])
    for base, nuevo in (('base-vieja', False), ('base-nueva', True)):
        if base in nombres: mostrar(objetos, {base}); encender(v, nuevo); sacar(f'p-{vista}-{base}.png', ancho, alto, muestras)
    encender(v, True)
    donde = dibujar(c, objetos, cam, vista, [n for n in propias if not n.startswith('base-')], 'base-nueva', ancho, alto, muestras)
    if os.path.exists(manifiesto):
        with open(manifiesto) as f: donde = {**json.load(f)['piezas'], **donde}
    with open(manifiesto, 'w') as f: json.dump(dict(ancho=ancho, alto=alto, piezas=donde, **para_la_pantalla(v, cam, ancho, alto)), f)


if __name__ == '__main__':
    vista, que, ancho, muestras = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); limpiar()
    if que == 'cantina':
        v = VISTAS_DE_CERCA[vista]; cantina_de_cerca(v); camara_que_lo_encuadra(v, lejos=v['lejos'])
        for o in list(bpy.context.scene.objects):
            if o.name.startswith('bola') and o.location.z < -40: o.hide_render = True
        sacar(f'salon-{vista}-cantina.png', ancho, round(ancho / v['razon']), muestras)
    else:
        dibujar_el_salon(vista, ancho, muestras, sys.argv[5].split(',') if len(sys.argv) > 5 else None)
