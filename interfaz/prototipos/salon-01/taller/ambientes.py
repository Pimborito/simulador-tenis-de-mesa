"""Las mejoras del local: cada función arma un ambiente dentro del rectángulo que le dan."""
import math
import numpy as np
from taller import *
from escena import nodo_madera
from base import *
from muebles import *
from cancha import *
from detalles import *

def vestuario(x0, x1, y0, y1):
    plano('azulejo', mat('azulejo', 0xbfd8d6, .25, coat=.4), x0, x1, y0, y1, .012)
    for x in np.arange(x0, x1, .45): caja('junta', mat('junta', 0x8fb0b0, .8), x, (y0 + y1) / 2, .016, .012, y1 - y0, .004, 0)
    for y in np.arange(y0, y1, .45): caja('junta', mat('junta', 0x8fb0b0, .8), (x0 + x1) / 2, y, .016, x1 - x0, .012, .004, 0)
    lo = mat('locker', PETROLEO, .4, .3, coat=.3); la = mat('laton-l', MOSTAZA, .3, 1); ancho = .46; n = int((x1 - x0 - 1.6) / ancho)
    for i in range(n):
        x = x0 + .2 + ancho * (i + .5); caja('l', lo, x, y1 - .33, .95, ancho - .035, .50, 1.9, .02); caja('manija', la, x + .13, y1 - .60, 1.02, .03, .03, .14, .006)
        for k in range(3): caja('rejilla', mat('rej', 0x14323d, .6), x, y1 - .585, 1.66 - k * .07, .24, .012, .022, 0)
        if i % 2 == 0: camiseta_colgada(x, y1 - .60, 1.30, BORDO if i % 4 == 0 else MOSTAZA, CREMA if i % 4 == 0 else BORDO, .92)
    d = x1 - .75   # la ducha
    caja('plato', mat('plato', 0xf4f6f4, .2, coat=.5), d, y1 - .75, .05, 1.15, 1.25, .10, .03); tubo('cano', [(d, y1 - .03, .2), (d, y1 - .05, 2.15), (d, y1 - .38, 2.22)], .022, mat('cromo', 0xc9ced3, .2, 1)); cil('flor', mat('cromo', 0xc9ced3, .2, 1), (d, y1 - .42, 2.19), .09, .05)
    caja('mampara', mat('mampara', 0xbfe6ee, .05, Alpha=.3), d - .62, y1 - .75, .9, .04, 1.25, 1.7, .006)
    banco((x0 + x1) / 2 - .5, y0 + 1.25, min(2.4, x1 - x0 - 2.0))
    for x, c in (((x0 + x1) / 2 - 1.1, 0xf4efe2), ((x0 + x1) / 2 + .1, MOSTAZA)): caja('toalla', mat(f'toalla{c:x}', c, .95, sheen=.5), x, y0 + 1.25, .52, .34, .42, .07, .03)
    cil('bolso', mat('bolso', BORDO, .7), ((x0 + x1) / 2 + .55, y0 + .6, .19), .19, .72, 'x', bisel=.08)


def damero(x0, x1, y0, y1, q=.5):
    plano('damero', mat('damero-c', 0xf1e6ca, .5), x0, x1, y0, y1, .012); os_ = mat('damero-o', 0x9a4a2e, .5)
    for i in range(int(math.ceil((x1 - x0) / q))):
        for j in range(int(math.ceil((y1 - y0) / q))):
            if (i + j) % 2: plano('cuadro', os_, x0 + i * q, min(x1, x0 + (i + 1) * q), y0 + j * q, min(y1, y0 + (j + 1) * q), .016)


def mostrador(cx, y, an):
    """El mostrador con su frente de listones, la cafetera, los vasos y las banquetas; `y`: el medio del mueble."""
    fr = nodo_madera('mostrador', MEDIO, 'z', .4, .3); cr = mat('cromo', 0xc9ced3, .2, 1)
    caja('frente', fr, cx, y, .52, an, .55, 1.04, .02); caja('tapa', mat('marmol', 0xf1eee6, .2, coat=.5), cx, y - .02, 1.08, an + .16, .72, .08, .02)
    li = nodo_madera('liston', CLARO, 'z')
    for i in range(int(an / .32)): caja('liston', li, cx - an / 2 + .16 + i * .32, y - .29, .52, .22, .03, .86, .008)
    for i in range(3):
        x = cx - an / 3 + i * an / 3; cil('asiento', mat('cuerina', 0xb3362c, .35, coat=.4), (x, y - .80, .78), .20, .09, bisel=.03); cil('caño', cr, (x, y - .80, .39), .032, .76); cil('pie', cr, (x, y - .80, .02), .19, .03)
    caja('cafetera', mat('cafetera', 0xc9ced3, .18, 1), cx - an / 2 + .42, y, 1.34, .55, .40, .44, .05)
    for i in range(3): cil('vaso', mat('vaso', 0xf6f4ee, .3), (cx + .25 + i * .16, y - .20, 1.18), .045, .10, r2=.055)
    merienda(cx + an / 2 - .48, y - .05, 1.12, 4)


def heladera_de_bebidas(x, y1):
    cr = mat('cromo', 0xc9ced3, .2, 1)
    caja('heladera', mat('heladera', 0xf3f5f4, .25, coat=.5), x, y1 - .42, 1.0, .80, .68, 2.0, .05); caja('puerta', mat('vidrio-h', 0x123038, .08, coat=1), x, y1 - .77, .98, .66, .02, 1.66, .01)
    rs = np.random.RandomState(8); bebidas = [mat(f'beb{c:x}', c, .25, coat=.5) for c in (0xd8382e, MOSTAZA, 0x2f8a5b, 0x2b6fb0, 0xf4efe2)]
    for k in range(4):
        caja('estante-h', cr, x, y1 - .79, .34 + k * .40, .62, .02, .025, .004)
        for i in range(5): cil('lata', bebidas[rs.randint(5)], (x - .24 + i * .12, y1 - .80, .47 + k * .40), .045, .22)


def estantes(cx, y1, an, alturas):
    ma = nodo_madera('estante-c', CLARO, 'x'); rs = np.random.RandomState(9); bebidas = [mat(f'beb{c:x}', c, .25, coat=.5) for c in (0xd8382e, MOSTAZA, 0x2f8a5b, 0x2b6fb0, 0xf4efe2)]
    for z in alturas:
        caja('estante', ma, cx, y1 - .17, z, an, .28, .05, .01)
        for i in range(int((an - .1) / .24)): cil('botella', bebidas[rs.randint(5)], (cx - an / 2 + .17 + i * .24, y1 - .17, z + .16), .065, .26, bisel=.025)


def lugares_de_cantina(x0, x1, y0, y1):
    """Dónde quedan las cosas de la cantina de la maqueta: la usan la cantina y la gente que va adentro."""
    an = min(3.2, x1 - x0 - 3.0); mesas = [(x1 - 1.55, y0 + .95)] + ([(x1 - 3.45, y0 + .95)] if x1 - x0 > 7.6 else [])
    return dict(an=an, cx=x0 + .3 + an / 2, mostrador=y0 + 1.55, mesas=mesas)


def cantina(x0, x1, y0, y1):
    damero(x0, x1, y0, y1); L = lugares_de_cantina(x0, x1, y0, y1); cx, an = L['cx'], L['an']
    mostrador(cx, L['mostrador'], an); heladera_de_bebidas(x1 - .55, y1); estantes(cx, y1, an, (1.45,)); pizarron(cx, y1, 2.28, min(1.7, an), .72)
    for i, (x, y) in enumerate(L['mesas']):
        mesa_de_cantina(x, y, 2 + i)
        for s in (-1, 1): silla(x + s * .78, y, s * math.pi / 2, MOSTAZA)
    cajones(x1 - .42, y0 + 2.05, 3)


def video(x0, x1, y0, y1, contra_pared=True):
    caja('alfombra', mat('alfombra-v', 0x2e3f6e, 1, sheen=.6, bump=('ruido', 120, .7, .01)), (x0 + x1) / 2, (y0 + y1) / 2, .012, x1 - x0 - .2, y1 - y0 - .2, .02, .006)
    cx = (x0 + x1) / 2; an = min(2.9, x1 - x0 - 1.0)
    z, al, fy = (1.82, 1.48, y1 - .06) if contra_pared else (1.02, 1.0, y1 - .55)
    negro = mat('negro', 0x10151b, .3, .2)
    caja('marco', negro, cx, fy, z, an + .14, .07, al + .14, .02); caja('pantalla', luz_propia('pantalla', 0x1f6d55, 1.0), cx, fy - .045, z, an, .02, al, 0)
    if not contra_pared:
        for s2 in (-1, 1): caja('pie-tv', negro, cx + s2 * an * .32, fy, .26, .07, .07, .52, .01); caja('base-tv', negro, cx + s2 * an * .32, fy, .03, .12, .60, .06, .02)
    bl = luz_propia('jugada', 0xf4f7f2, 1.6); k = al / 1.48
    caja('l', bl, cx, fy - .06, z, an * .78, .006, .016, 0); caja('l', bl, cx, fy - .06, z, .02, .006, al * .74, 0)
    for dx, dz in ((-.34, .30), (.26, -.28), (.36, .34)): cil('punto', luz_propia('punto', MOSTAZA, 2.0), (cx + dx * an, fy - .065, z + dz * k), .075, .01, 'y')
    tubo('flecha', [(cx - .30 * an, fy - .07, z + .26 * k), (cx, fy - .07, z + .48 * k), (cx + .24 * an, fy - .07, z - .24 * k)], .016, bl)
    for j, y in enumerate((y0 + 1.45, y0 + .65)):
        for i in range(3): silla(cx - .8 + i * .8 + j * .18, y, 0, PETROLEO if j else BORDO)
    nx = x1 - .62; caja('mesa-n', nodo_madera('mesa-n', MEDIO, 'x'), nx, y0 + 1.5, .72, .72, .56, .05, .012)
    for a in (-1, 1): caja('pata-n', mat('pata-m', 0x23282d, .4, .6), nx + a * .3, y0 + 1.5, .35, .05, .48, .70, .008)
    notebook(nx, y0 + 1.5, .745, -.35); camara_en_tripode(x0 + .55, y0 + 1.1, -.55)


def visitantes(x0, x1, y0, y1):
    plano('tablas-v', nodo_madera('piso-v', CLARO, 'x'), x0, x1, y0, y1, .012)
    cx = (x0 + x1) / 2
    caja('alfombrin', mat('alfombrin', 0x35685c, 1, sheen=.5, bump=('ruido', 120, .8, .01)), cx, y0 + 1.5, .02, min(3.0, x1 - x0 - 1.0), 1.9, .02, .006)
    sofa(cx, y1 - .65, min(2.6, x1 - x0 - 1.2)); caja('mesita', nodo_madera('mesita', MEDIO, 'x'), cx, y0 + 1.45, .40, 1.0, .55, .07, .02)
    for s in (-1, 1): caja('p', mat('pata-m', 0x23282d, .4, .6), cx + s * .42, y0 + 1.45, .19, .05, .44, .38, .01)
    maceta(x1 - .5, y1 - .5); maceta(x0 + .45, y0 + .55, .75)


def en_obra(x0, x1, y0, y1):
    """Lo que se ve mientras se construye: el contrapiso, el andamio, las bolsas, la escalera, los conos y la cinta."""
    plano('contrapiso', mat('contrapiso', 0x8f8a80, .95, bump=('ruido', 6, .6, .03)), x0, x1, y0, y1, .012)
    ca = mat('andamio', 0xd9a21f, .35, .8); ma = nodo_madera('tablon', CLARO, 'x'); cx = (x0 + x1) / 2; a, b = x0 + .45, min(x1 - .45, x0 + 2.7)
    for x in (a, b):
        for y in (y1 - .9, y1 - .2): cil('parante', ca, (x, y, .85), .035, 1.7, seg=12)
        for z in (.35, .9, 1.45): cil('trav', ca, (x, y1 - .55, z), .025, .7, 'y', seg=12)
    for z in (.92, 1.5):
        for k in (-.78, -.55, -.32): caja('tablon', ma, (a + b) / 2, y1 + k, z, b - a + .25, .20, .05, .01)
    tubo('diag', [(a, y1 - .9, .2), (b, y1 - .9, 1.35)], .02, ca)
    caja('balde-p', mat('balde-p', 0xf4f6f4, .35), a + .5, y1 - .55, 1.10, .28, .28, .30, .05); cil('pintura', mat('pintura-o', PETROLEO, .2, coat=.6), (a + .5, y1 - .55, 1.26), .12, .02)
    bo = mat('bolsa', 0xcfc3a8, .9, bump=('ruido', 16, .5, .02))
    for i, (dx, dz) in enumerate(((0, .1), (.58, .1), (.28, .28))): caja('bolsa', bo, x1 - 1.35 + dx, y0 + 1.35, dz, .55, .36, .18, .08, 6).rotation_euler = (0, 0, i * .14 - .1)
    for k in range(6):
        cil('ladrillo', mat('ladrillo', 0xb5503a, .85), (x0 + .7 + (k % 3) * .34 + (k // 3) * .17, y0 + 1.6, .07 + (k // 3) * .11), .01, .01); caja('lad', mat('ladrillo', 0xb5503a, .85), x0 + .7 + (k % 3) * .34 + (k // 3) * .17, y0 + 1.6, .07 + (k // 3) * .11, .30, .15, .10, .008)
    es = mat('escalera', 0xc9ced3, .25, .9); ex, ey = x1 - .75, y1 - .75
    for s2 in (-1, 1):
        for lado in (-1, 1): tubo('larguero', [(ex + s2 * .24, ey + lado * .42, .02), (ex + s2 * .18, ey, 1.75)], .028, es)
    for k in range(5):
        t = (k + .6) / 6; cil('peldaño', es, (ex, ey - .42 * (1 - t), .02 + 1.73 * t), .024, .46 - .10 * t, 'x', seg=12)
    caja('tapa-esc', es, ex, ey, 1.76, .44, .22, .04, .01)
    na = mat('cono', 0xf26a1b, .5); bl = mat('cono-b', 0xf6f4ee, .5); n = max(3, int((x1 - x0) / 1.4))
    xs = [x0 + .35 + (x1 - x0 - .7) * i / (n - 1) for i in range(n)]
    for x in xs:
        caja('pie-c', na, x, y0 + .22, .03, .36, .36, .06, .012); cil('cono', na, (x, y0 + .22, .32), .14, .54, r2=.03); cil('franja', bl, (x, y0 + .22, .36), .106, .10, r2=.085)
    am, ne = mat('cinta-a', 0xf4c51b, .5), mat('cinta-n', 0x1b1d20, .6); paso = .28
    for i in range(int((xs[-1] - xs[0]) / paso)): caja('cinta-obra', am if i % 2 else ne, xs[0] + paso * (i + .5), y0 + .22, .60, paso, .02, .10, 0)


def kinesiologia(x0, x1, y0, y1):
    plano('vinilo', mat('vinilo', 0xdfe9e4, .25, coat=.4), x0, x1, y0, y1, .012)
    cx = (x0 + x1) / 2; camilla(cx - .35, y0 + 1.55)
    caja('armario', mat('armario-k', 0xf4f6f4, .3, coat=.4), x1 - .6, y1 - .3, .9, .8, .45, 1.8, .03)
    ve = mat('cruz', 0x1f9e5a, .4); caja('cruz', ve, x1 - .6, y1 - .535, 1.35, .36, .02, .12, .006); caja('cruz', ve, x1 - .6, y1 - .535, 1.35, .12, .02, .36, .006)
    cil('pelotaso', mat('gom', MOSTAZA, .35, coat=.4), (x0 + .65, y1 - .65, .36), .001, .001); bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=.38, location=(x0 + .65, y1 - .65, .39)); bpy.ops.object.shade_smooth(); bpy.context.object.data.materials.append(mat('gom', MOSTAZA, .35, coat=.4))
    for i, c in enumerate((0xd8382e, 0x2b6fb0, 0x2f8a5b)): cil('rodillo', mat(f'rod{c:x}', c, .6), (x0 + .5 + i * .26, y0 + .45, .11), .11, .5, 'y', bisel=.03)


def gimnasio(x0, x1, y0, y1):
    caja('goma', mat('goma-g', 0x2c3138, .9, bump=('ruido', 40, .5, .006)), (x0 + x1) / 2, (y0 + y1) / 2, .014, x1 - x0, y1 - y0, .024, .004)
    cx = (x0 + x1) / 2; ancho, hondo = x1 - x0, y1 - y0; me = mat('estructura', 0x23282d, .35, .6); ro = mat('rojo-g', 0xb3261e, .35, coat=.4); hi = mat('hierro', 0x15181c, .35, .7); cr = mat('cromo', 0xc9ced3, .2, 1)
    largo = hondo > ancho   # el gimnasio al costado en la PC, adelante en el celular
    ry = y1 - .45
    ea = min(3.0, ancho - .5); espejo(cx, y1 - .02, 1.50, ea, 1.15)
    for k in (-1, 1): caja('p-esp', me, cx + k * ea / 2, y1, .5, .07, .07, 1.0, .01)
    for z in (.42, .88):   # el mancuernero
        caja('estante', me, cx, ry, z, min(2.6, ancho - .8), .42, .05, .008)
        n = int(min(2.6, ancho - .8) / .42)
        for i in range(n): mancuerna(cx - min(2.6, ancho - .8) / 2 + .24 + i * .42, ry, z + .12, .85 + (i % 3) * .12, math.pi / 2)
    for s in (-1, 1): caja('p', me, cx + s * (min(2.6, ancho - .8) / 2 - .03), ry, .46, .06, .40, .92, .008)
    bx, by = (cx - .2, y0 + hondo * .52) if largo else (x0 + 1.4, y0 + 1.35)   # el banco de fuerza con su barra
    caja('banco', ro, bx, by, .46, .42, 1.35, .12, .05, 6)
    for k in (-.5, .5): caja('p', me, bx, by + k, .2, .40, .08, .40, .012)
    for s in (-1, 1): caja('soporte', me, bx + s * .45, by + .55, .55, .08, .08, 1.10, .012)
    cil('barra', cr, (bx, by + .55, 1.14), .025, 1.9, 'x')
    for s in (-1, 1):
        for k, r in ((0, .25), (.09, .20)): cil('disco', hi, (bx + s * (.70 + k), by + .55, 1.14), r, .075, 'x', bisel=.018)
    ex, ey = (cx + .1, y0 + 1.3) if largo else (x1 - 1.4, y0 + 1.4)   # la bicicleta fija
    cil('rueda', ro, (ex, ey + .42, .38), .30, .14, 'x', bisel=.04); cil('eje', cr, (ex, ey + .42, .38), .07, .20, 'x')
    for pts in (((ex, ey - .5, .04), (ex, ey - .12, .72)), ((ex, ey + .42, .38), (ex, ey - .12, .55)), ((ex, ey + .42, .38), (ex, ey + .55, 1.02))): tubo('cuadro', list(pts), .045, me)
    caja('asiento', hi, ex, ey - .15, .78, .24, .34, .07, .03); tubo('manubrio', [(ex - .26, ey + .55, 1.05), (ex, ey + .50, 1.00), (ex + .26, ey + .55, 1.05)], .028, me); caja('base-b', me, ex, ey - .48, .04, .62, .10, .07, .02); caja('base-b', me, ex, ey + .7, .04, .62, .10, .07, .02)
    mx, my = (cx, y1 - 2.0) if largo else (cx + .2, y0 + .9)
    caja('colchoneta', mat('colchoneta', 0x2b6fb0, .7), mx, my, .045, 1.5 if not largo else .9, .75 if not largo else 1.5, .05, .02)
    for i, c in enumerate((0xb3261e, MOSTAZA, 0x2f8a5b)):
        donde = (x1 - .45, y0 + 1.9 + i * .5, .2) if largo else (x1 - 1.9 + i * .48, y1 - 1.2, .2)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=.19, location=donde); bpy.ops.object.shade_smooth(); bpy.context.object.data.materials.append(mat(f'medicinal{c:x}', c, .6, bump=('ruido', 50, .4, .004)))


def lanzabolas(x0, x1, y0, y1):
    """Un lugar de entrenamiento aparte: la mesa con la máquina en la punta, su red que junta las pelotas y el piso lleno."""
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; ancho, hondo = x1 - x0, y1 - y0; vertical = hondo > ancho
    goma = mat('goma-l', 0x34566e, .85, bump=('ruido', 30, .3, .004)); caja('zona', goma, cx, cy, .012, ancho - .25, hondo - .25, .02, .004)
    g = vacio('lb', (cx, cy - (.3 if vertical else 0), 0), (0, 0, math.pi / 2 if vertical else 0))
    antes = set(bpy.context.scene.objects); mesa(0, 0, torneo=True)
    ro = mat('robot', 0xd8382e, .3, .2, coat=.5); ne = mat('herraje', 0x1d242b, .45, .3); re = mat('red-r', 0xe6eef2, .8, Alpha=.55)
    caja('cuerpo', ro, 1.62, 0, .98, .34, .50, .42, .09, 6); cil('boca', ne, (1.42, 0, 1.08), .075, .16, 'x', bisel=.02); cil('tambor', mat('tambor', 0xf4f6f4, .15, Alpha=.5), (1.68, 0, 1.32), .17, .30, r2=.24)
    caja('soporte', ne, 1.68, 0, .42, .09, .09, .86, .012); caja('pata-r', ne, 1.68, 0, .03, .60, .70, .06, .02)
    rs = np.random.RandomState(4)
    for _ in range(22): bola(0, 0, 0, .001); o = bpy.context.scene.collection.objects[-1]; o.location = (1.68 + rs.uniform(-.14, .14), rs.uniform(-.14, .14), 1.30 + rs.uniform(-.08, .15)); o.scale = (.048,) * 3
    for y in (-1.05, 1.05):   # la red que junta, alrededor de la máquina
        cil('parante', ne, (1.3, y, .8), .025, 1.6); cil('parante', ne, (2.05, y * .8, .8), .025, 1.6)
        caja('red-l', re, 1.67, y * .9, 1.15, .76, .012, .8, 0).rotation_euler = (0, 0, -math.copysign(.27, y))
    caja('red-f', re, 2.07, 0, 1.15, .012, 1.7, .8, 0)
    for o in [o for o in bpy.context.scene.objects if o not in antes and o.parent is None and o is not g]: o.parent = g
    for _ in range(60): bola(rs.uniform(x0 + .3, x1 - .3), rs.uniform(y0 + .3, y1 - .3), .06, .06)
    balde_de_pelotas(x1 - .55, y1 - .55) if vertical else balde_de_pelotas(x0 + .5, y0 + .5)


def rincon_vacio(x0, x1, y0, y1, semilla):
    """El lugar que todavía no se usa: lo que se fue juntando contra un costado."""
    rs = np.random.RandomState(semilla); bx, by = x0 + (x1 - x0) * rs.uniform(.3, .6), y0 + (y1 - y0) * rs.uniform(.55, .72)
    for k, (dx, dy, z, w, h) in enumerate(((0, 0, 0, .8, .55), (.95, .1, 0, .65, .5), (.15, .05, .55, .6, .4), (-.85, -.15, 0, .55, .6), (.55, -.75, 0, .5, .4))[:rs.randint(3, 6)]):
        caja_de_carton(bx + dx, by + dy, z, w, w * .75, h, rs.uniform(-.3, .4))
    if semilla % 3 == 0: silla(bx + 1.6, by - .5, rs.uniform(-.5, .5), 0x8a7a66)
    elif semilla % 3 == 1:
        cil('tacho', mat('tacho', 0x4a6a8a, .6), (bx - 1.5, by - .3, .35), .26, .70, r2=.30)


def piso_en_obra(x0, x1, y0, y1):
    """El piso nuevo a medio poner: un paño colocado, los rollos que faltan, la escalera para las luces y los conos."""
    ancho = (x1 - x0) * .42; plano('goma-nueva', mat('goma-nueva', img='t-deportivo.png', rug=.42, coat=.25), x0 + .2, x0 + .2 + ancho, y0 + .15, y1 - .15, .014, 3.0)
    goma = mat('rollo', 0xa94434, .6); dentro = mat('rollo-d', 0x5e241c, .8); cx = x0 + ancho + .9
    for k, (dx, dy, largo) in enumerate(((0, .45, 1.6), (.15, -.25, 1.6), (.05, -.95, 1.35))):
        y = (y0 + y1) / 2 + dy
        cil('rollo', goma, (cx + dx, y, .24), .24, largo, 'x', bisel=.02)
        for s in (-1, 1): cil('rollo-c', dentro, (cx + dx + s * (largo / 2 + .004), y, .24), .10, .012, 'x')
    es = mat('escalera', 0xc9ced3, .25, .9); ex, ey = x1 - .85, y1 - .9
    for s2 in (-1, 1):
        for lado in (-1, 1): tubo('larguero', [(ex + s2 * .24, ey + lado * .42, .02), (ex + s2 * .18, ey, 1.75)], .028, es)
    for k in range(5):
        t = (k + .6) / 6; cil('peldaño', es, (ex, ey - .42 * (1 - t), .02 + 1.73 * t), .024, .46 - .10 * t, 'x', seg=12)
    na = mat('cono', 0xf26a1b, .5); bl = mat('cono-b', 0xf6f4ee, .5)
    for x, y in ((x0 + .5, y0 + .3), (x0 + ancho + .25, y0 + .3), (x1 - .5, y0 + .5)):
        caja('pie-c', na, x, y, .03, .36, .36, .06, .012); cil('cono', na, (x, y, .32), .14, .54, r2=.03); cil('franja', bl, (x, y, .36), .106, .10, r2=.085)


def calle_en_obra(x0, x1, y0, y1):
    """El estacionamiento a medio hacer: un paño de asfalto, la pila de piedra y los conos."""
    medio = x0 + (x1 - x0) * .55; plano('asfalto-nuevo', mat('asfalto', 0x3d4045, .9, bump=('ruido', 40, .5, .006)), medio, x1, y0, y1, .02)
    rs = np.random.RandomState(9); pi = mat('piedra-obra', 0xa89f90, .95, bump=('ruido', 20, .8, .02))
    for i in range(46):
        r = abs(rs.normal(0, .34)); g = rs.uniform(0, 6.28); cil('piedrita', pi, (medio - 1.0 + r * math.cos(g), (y0 + y1) / 2 + r * math.sin(g) * .6, max(.04, .34 - r * .35)), .11, .10, r2=.04)
    na = mat('cono', 0xf26a1b, .5); bl = mat('cono-b', 0xf6f4ee, .5)
    for k in range(4):
        x, y = medio - .15, y0 + .25 + k * (y1 - y0 - .5) / 3
        caja('pie-c', na, x, y, .05, .36, .36, .06, .012); cil('cono', na, (x, y, .34), .14, .54, r2=.03); cil('franja', bl, (x, y, .38), .106, .10, r2=.085)


def piso_de_alto_rendimiento(x0, x1, y0, y1):
    """La cancha del centro: goma azul oscura con su línea dorada, debajo de las mesas del fondo."""
    plano('goma-alto', mat('goma-alto', 0x1f3357, .45, coat=.3, bump=('ruido', 90, .4, .004)), x0, x1, y0, y1, .016)
    oro = mat('linea-alto', MOSTAZA, .4, coat=.3)
    for y in (y0 + .06, y1 - .06): caja('linea', oro, (x0 + x1) / 2, y, .02, x1 - x0, .09, .008, 0)
    for x in (x0 + .06, x1 - .06): caja('linea', oro, x, (y0 + y1) / 2, .02, .09, y1 - y0, .008, 0)


def pendones(x0, x1, y0, y1):
    """Los dos pendones de las puntas de la cancha de alto rendimiento."""
    me = mat('estructura', 0x23282d, .35, .6); bo = mat('pendon', BORDO, .8, sheen=.4); oro = mat('linea-alto', MOSTAZA, .4, coat=.3)
    for x in (x0 + .22, x1 - .22):
        y = y1 - .25; cil('mastil', me, (x, y, .95), .03, 1.9, seg=12); cil('pie-m', me, (x, y, .03), .22, .06)
        caja('tela', bo, x, y - .04, 1.35, .42, .03, .95, .004); caja('ribete', oro, x, y - .058, 1.72, .42, .008, .06, 0)
        cil('disco', oro, (x, y - .06, 1.38), .12, .012, 'y')


def obra_del_centro(x0, x1, y0, y1):
    """La cancha a medio armar: los rollos en las puntas y los conos."""
    goma = mat('rollo-a', 0x1f3357, .6); na = mat('cono', 0xf26a1b, .5); bl = mat('cono-b', 0xf6f4ee, .5)
    for s, x in ((1, x0 + .5), (-1, x1 - .5)):
        for k in range(2): cil('rollo', goma, (x + s * k * .16, y0 + .55 + k * .52, .2), .2, .7, 'x', bisel=.02)
        for y in (y0 + .15, y1 - .2):
            caja('pie-c', na, x, y, .03, .36, .36, .06, .012); cil('cono', na, (x, y, .32), .14, .54, r2=.03); cil('franja', bl, (x, y, .36), .106, .10, r2=.085)
