"""El patio de la escuelita por piezas, como el salón: el patio vacío (gastado y cuidado) y cada cosa aparte, transparente y con su sombra,
para que la pantalla arme el que corresponde a los chicos que van y a lo conocida que es.

    python3 piezas_del_patio.py <pc|celular> <ancho> <muestras> [pieza,pieza*]   → p-<vista>-<pieza>.png y piezas-<vista>.json

Se corre desde una carpeta armada con `sh preparar.sh <carpeta>`: usa las mesas, los muebles, la gente, las luces, la cámara y el dibujo por piezas del salón.
"""
import sys, os, math, json
import numpy as np
from taller import limpiar, sacar
from mathutils import Euler, Vector   # recién después de bpy, que lo trae el taller
from patio import *
from piezas import Pieza, construir, mostrar, dibujar


def lugares_de_los_chicos(v):
    """Dónde va cada chico, en el orden en que van llegando: `(x, y, giro, qué hace)`. La pantalla muestra los primeros, tantos como chicos van."""
    (x0, x1), (y0, y1) = v['x'], v['y']; vertical = v['razon'] < 1; (a, b), (c, d), (e, f) = v['mesas']
    en_las_puntas = lambda x, y: [(x - 1.78, y + .14, DERECHA, 'juega'), (x + 1.78, y - .14, IZQUIERDA, 'juega')]
    if vertical:   # las filas, a lo ancho de cada mesa para que ninguno tape a otro
        def fila_de(x, y, lado): return [(x + lado * (2.65 + k * .78), y + .1, IZQUIERDA if lado > 0 else DERECHA, 'juega' if k == 0 else 'espera') for k in range(3)]
        filas = [fila_de(a, b, 1), fila_de(c, d, -1), fila_de(e, f, 1)]; banco_solo = (x1 - 1.3, b + 2.0); junta = (x0 + 1.2, b - 1.0)
        merienda_en, banco_en, ronda_en, rayuela_en = (-2.1, y1 - 2.0), (2.55, y1 - 2.0), (-2.4, -6.45), (2.6, -8.0)
        miran = [(a - 3.45, b - 1.0, ATRAS, 'espera'), (c + 3.45, d - 1.0, ADELANTE, 'espera')]
    else:
        def fila_de(x, y): return [(x - .95 + k * .95, y + 1.6, ADELANTE, 'juega' if k == 0 else 'espera') for k in range(3)]
        filas = [fila_de(a, b), fila_de(c, d), fila_de(e, f)]; banco_solo = (x1 - 2.2, 1.2); junta = (a - 2.4, b + 1.4)
        merienda_en, banco_en, ronda_en, rayuela_en = (-7.6, y1 - 2.1), (7.0, y1 - 2.1), (-8.4, -2.9), (8.6, -3.9)
        miran = [(c + 2.4, d + 1.4, -.9, 'espera'), (e - 2.4, f + 1.4, .9, 'espera')]
    ronda = [(ronda_en[0] + dx * 1.2, ronda_en[1] + dy * 1.15, math.atan2(-dx, dy), 'juega') for dx, dy in ((0, .9), (.85, .3), (.55, -.75), (-.55, -.75), (-.85, .3))]
    rx, ry = rayuela_en
    if vertical: en_la_rayuela = [(rx, ry + 2.1, ADELANTE, 'espera'), (rx + 1.0, ry + .3, IZQUIERDA, 'espera'), (rx - 1.0, ry + .9, DERECHA, 'espera')]
    else: en_la_rayuela = [(rx, ry + 2.95, ADELANTE, 'espera'), (rx + 1.0, ry + .5, IZQUIERDA, 'espera'), (rx - 1.0, ry + 1.0, DERECHA, 'espera')]
    L = en_las_puntas(a, b) + en_las_puntas(c, d) + [(banco_solo[0] - .4, banco_solo[1], ADELANTE, 'banco-solo')] + filas[0] + filas[1] + [(*junta, ATRAS, 'espera')] + ronda + en_la_rayuela
    L += [(L[0][0] + 1.0, y0 + 1.4, ATRAS, 'espera'), (L[0][0] + 2.2, y0 + 2.0, -.5, 'espera'), (x0 + 1.0, y0 + 1.5, .6, 'espera')]
    L += en_las_puntas(e, f) + filas[2] + [(merienda_en[0] + dx, merienda_en[1] - .85, ATRAS, 'espera') for dx in (-.8, 0, .8)] + [(banco_en[0] + dx, banco_en[1], ADELANTE, 'banco-fondo') for dx in (-.9, 0, .9)] + miran
    return L, dict(banco_solo=banco_solo, merienda=merienda_en, banco_fondo=banco_en, ronda=ronda_en, rayuela=rayuela_en)


def lugar_del_entrenador(v): return (-2.5, 2.0) if v['razon'] < 1 else (-2.7, -2.3)


def un_chico(i, x, y, giro, hace):
    if hace.startswith('banco'): return lambda: sentado(x, y, giro, i, asiento=.46)
    return lambda: chico(x, y, giro, i, 'paleta' if hace == 'juega' else 'libres')


def la_base(v, cuidado):
    def hacer():
        piso(v, cuidado); paredon(v, cuidado); casa(v, cuidado); frente(v, cuidado)
        arbol(v['x'][1] - (.5 if v['razon'] < 1 else .9), v['y'][1] - .95, .58 if v['razon'] < 1 else .85)
    return hacer


def catalogo(v):
    (x0, x1), (y0, y1) = v['x'], v['y']; vertical = v['razon'] < 1; chicos, L = lugares_de_los_chicos(v); mesas = v['mesas']; (ex, ey) = lugar_del_entrenador(v)
    c = {'base-gastada': Pieza(la_base(v, False), capa=0), 'base-cuidada': Pieza(la_base(v, True), capa=0),
         'cancha': Pieza(lambda: cancha_pintada(v), y1, capa=0),
         'mural': Pieza(lambda: mural(v), y1), 'banderines': Pieza(lambda: banderines_y_luces(v), y1),
         'cartel-gastado': Pieza(lambda: cartel_de_entrada(v, False), y0 - 1.25), 'cartel-nuevo': Pieza(lambda: cartel_de_entrada(v, True), y0 - 1.25)}
    for k, (x, y) in enumerate(mesas): c[f'mesa-{k}'] = Pieza(lambda x=x, y=y: mesa(x, y, paletas=False), y - .75)
    cx, cy = (mesas[1][0], mesas[1][1] - .4) if vertical else (mesas[1][0] + .2, mesas[1][1])
    c['cocina'] = Pieza(lambda: red_de_entrecasa(cx, cy), cy - .5)
    c['pelotas'] = Pieza(lambda: pelotas_sueltas(mesas[0][0], mesas[0][1] - .2, 14, 2.6, 1.6, 5), mesas[0][1] - 1.8)
    c['canasto'] = Pieza(lambda: balde_de_pelotas(ex + .65, ey + .05), ey - .3)
    # lo que hay mientras el patio está casi vacío
    c['yuyos'] = Pieza(lambda: yuyos_en_los_bordes(v), y1)
    c['trastos'] = Pieza(lambda: trastos(v), y1 - 3.4)
    c['ropa'] = Pieza(lambda: lineas_de_la_ropa(v), y0 + 4.2)
    px, py = (x1 - 2.0 if vertical else 2.5), y0 + 1.4
    c['perro'] = Pieza(lambda: perro(px, py, -.4), py - .3)
    c['balde-vacio'] = Pieza(lambda: balde_de_pelotas(x0 + 1.0, y0 + 2.0, lleno=False), y0 + 1.7)
    c['macetitas'] = Pieza(lambda: (maceta(x1 - .6, y0 + .7, .8), maceta(x1 - 1.25, y0 + .55, .55)), y0 + .4)
    c['bici'] = Pieza(lambda: bicicleta(2.9 if vertical else 3.6, y0 - .75, 0), y0 - .9)
    # lo que aparece con los chicos
    bx, by = L['banco_solo']
    c['banco-solo'] = Pieza(lambda: (banco(bx, by, 2.0, 0, True), maceta(bx + 1.0, by + .1, .7)), by - .2)
    fx, fy = L['banco_fondo']; c['banco-fondo'] = Pieza(lambda: banco(fx, fy, 2.8, 0), fy - .2)
    mx, my = L['merienda']; c['merienda'] = Pieza(lambda: (merienda_larga(mx, my, 2.6), adulto(mx - 1.6, my + .1, DERECHA, 1)), my - .45)
    rx, ry = L['ronda']
    c['conos'] = Pieza(lambda: [cono_de_marcar(rx + dx * .45, ry + dy * .45, (AMARILLO, NARANJA)[k % 2]) for k, (dx, dy) in enumerate(((0, .9), (.85, .3), (.55, -.75), (-.55, -.75), (-.85, .3)))], ry + 1.2, capa=0)
    ax, ay = L['rayuela']; c['rayuela'] = Pieza(lambda: rayuela(ax, ay), ay + 3.0, capa=0)
    c['macetas'] = Pieza(lambda: [maceta(x, y, k) for x, y, k in (((x0 + .45, y0 + .55, 1), (x1 - .45, y0 + .55, 1), (x1 - .45, y0 + 3.6, .85)) if vertical else ((x0 + .5, y0 + .45, 1), (x1 - .5, y0 + .45, 1), (-2.6, y0 + .4, .85), (2.6, y0 + .4, .85)))], y0 + .4)
    # los que se juntan en la vereda cuando es el orgullo del barrio
    def vecinos():
        chico(.25, y0 - 1.0, ATRAS, 40, 'libres'); adulto(-.55, y0 - 1.1, ATRAS, 3); chico(1.5, y0 - 1.35, ATRAS, 41, 'libres')
        adulto(2.35, y0 - 1.15, ATRAS, 4, 'm'); adulto(3.2, y0 - 1.3, -2.6, 5); adulto(3.95 if vertical else 4.2, y0 - 1.05, 2.7, 6, edad='mayor')
    c['vecinos'] = Pieza(vecinos, y0 - 1.4)
    for i, (x, y, giro, hace) in enumerate(chicos):
        c[f'chico-{i}'] = Pieza(un_chico(i, x, y, giro, hace), y - .25, hace if hace.startswith('banco') else None)
    return c


def donde_se_ve(camara_, punto, ancho, alto):
    bpy.context.view_layer.update(); q = world_to_camera_view(bpy.context.scene, camara_, Vector(punto)); return [round(q.x * ancho, 1), round((1 - q.y) * alto, 1)]


def para_la_pantalla(v, camara_, ancho, alto):
    """Dónde la pantalla escribe el nombre de la escuelita (tres esquinas del renglón en cada cartel) y dónde se para el entrenador."""
    x, y, largo, z = medidas_del_cartel(v); alto_ = largo * .4; carteles = {}
    for nombre, ry in (('gastado', .07), ('nuevo', 0)):
        m = Euler((-.6, ry, 0), 'XYZ').to_matrix(); en = lambda u, w: donde_se_ve(camara_, Vector((x, y, z)) + m @ Vector((u * largo, -.036, w * alto_)), ancho, alto)
        carteles[nombre] = [en(-.46, -.08), en(.46, -.08), en(-.46, -.40)]   # arriba a la izquierda, arriba a la derecha y abajo a la izquierda
    ex, ey = lugar_del_entrenador(v)
    return dict(carteles=carteles, entrenador=dict(frente=round(ey - .25, 3), pies=donde_se_ve(camara_, (ex, ey, 0), ancho, alto), medio_metro=donde_se_ve(camara_, (ex + .5, ey, 0), ancho, alto)))


def dibujar_el_patio(vista, ancho, muestras, pedidas=None):
    v = VISTAS[vista]; alto = round(ancho / v['razon']); s = bpy.context.scene; s.render.resolution_x, s.render.resolution_y = ancho, alto
    gente.preparar(); c = catalogo(v); manifiesto = f'piezas-{vista}.json'
    nombres = list(c) if pedidas is None else [n for n in c if n in pedidas or any(n.startswith(p[:-1]) for p in pedidas if p.endswith('*'))]
    propias = list(nombres); nombres = list(dict.fromkeys(nombres + [c[n].sobre for n in nombres if c[n].sobre]))
    nombres.sort(key=lambda n: not n.startswith(('chico-', 'vecinos', 'merienda')))   # la gente primero: con el patio ya armado, cada persona tarda mucho más
    objetos = construir(c, list(dict.fromkeys(nombres + ['base-cuidada']))); cam = S.camara_que_lo_encuadra(v, v['frente'], lejos=2.8); S.encender(v, True)
    for base in ('base-gastada', 'base-cuidada'):
        if base in propias: mostrar(objetos, {base}); sacar(f'p-{vista}-{base}.png', ancho, alto, muestras)
    donde = dibujar(c, objetos, cam, vista, [n for n in propias if not n.startswith('base-')], 'base-cuidada', ancho, alto, muestras)
    if os.path.exists(manifiesto):
        with open(manifiesto) as f: donde = {**json.load(f)['piezas'], **donde}
    with open(manifiesto, 'w') as f: json.dump(dict(ancho=ancho, alto=alto, piezas=donde, **para_la_pantalla(v, cam, ancho, alto)), f)


if __name__ == '__main__':
    vista, ancho, muestras = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); limpiar()
    dibujar_el_patio(vista, ancho, muestras, sys.argv[4].split(',') if len(sys.argv) > 4 else None)
