"""Saca todo lo que la oficina necesita, por partes, para que la página la arme con la partida de cada uno. Lo que ya está hecho no se repite.

    python3 partes.py <vista> <ancho> <muestras> [principal]
    python3 partes.py <vista> <ancho> <muestras> [principal] retrato    solo el portarretratos

`ancho` es el de lo que se compone (1290 en el celular, 1920 en la PC). Todo queda en partes/<vista>/ (la de principal, en partes/<vista>-p/) y `a_la_pagina.py` lo pasa al juego. La persona sale de `personas.py`.
"""
import sys, time
import cuarto as Q
import escena
import oficina as O
from cuarto import *
from fotos import *
import fotos
from partes_comunes import *

GRIS = dict(remera='8c8c8c', vivo='8c8c8c', pelo='6a3420', ceja='351a10', casquete='6a3420', piel='dc9562', oreja='b86e40', short='1b2f52')
BASE = dict(cuerpo='normal', cara='media', gesto='sonriente', sexo='m', pelo='corto', edad='adulto', silbato=True)
VISTA, ANCHO, M = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); PRINCIPAL = 'principal' in sys.argv; s = bpy.context.scene


def en_gris(o):
    """Lo que después pinta la página sale en gris claro, entero."""
    for t in o.material_slots:
        a = t.material.node_tree; b = next(x for x in a.nodes if x.type == 'BSDF_PRINCIPLED')
        for entrada in ('Base Color', 'Alpha'): [a.links.remove(l) for l in list(b.inputs[entrada].links)]
        b.inputs['Base Color'].default_value = lin(0xe7e7e7); b.inputs['Alpha'].default_value = 1


def retrato():
    """El portarretratos sobre el escritorio: el mismo recuadro sin él y con él, su contorno y las puntas de su foto."""
    g = FICHA['retrato']; suyo = familia(g); tener(suyo, True); recuadro(suyo, .09); anotar_retrato(VISTA, ANCHO, g); s.render.film_transparent = False
    if falta('retrato'): foto('retrato')
    tener(suyo, False)
    if falta('sin-retrato'): foto('sin-retrato')
    tener(suyo, True); s.render.film_transparent = True
    if falta('borde-retrato'): fotos_de_bordes(('retrato',), FICHA['lata'], latas=False)


def tener(cosas, si): [setattr(o, 'hide_render', not si) for o in cosas]


def oficina():
    bpy.context.view_layer.update(); tela, hoja, calco, arg, lat = FICHA_CLUB['bandera'], Q.EXTRA['hoja'], Q.EXTRA['calco'], Q.EXTRA['argentina'], FICHA['lata']
    puntas = dict(bandera=de_frente(tela), pizarra=de_frente(hoja), calco=de_frente(calco, .23, .27))
    if not PRINCIPAL: bolso_, parche, puntas['parche'] = bolso_para_pintar(FICHA_CLUB['bolso'])
    anotar_lugares(VISTA, ANCHO, puntas)   # dónde caen las cosas planas
    if not PRINCIPAL: bolso_.remove(parche); bpy.data.objects.remove(parche); bpy.data.materials['lona2'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = lin(0xe7e7e7)
    for o in (tela, hoja, calco): en_gris(o)
    tener(arg, False); tener(familia(FICHA['retrato']), False); tener([calco], False); s.render.film_transparent = False; poner_lata(lat, 0); recuadro()
    if falta('cuarto'): foto('cuarto')
    if falta('argentina'): tener(arg, True); recuadro(arg, .02); foto('argentina'); tener(arg, False)
    fotos_de_las_latas(lat); foto_de_la_sombra(VISTA, BASE, GRIS, lat)
    s.render.film_transparent = True; tener([calco], True); todo = [o for o in mallas() if o.name.split('.')[0] != 'tapasol' and o not in arg and o not in familia(FICHA['retrato'])]
    mascara_de('tela', 'tela-c', [tela], todo); mascara_de('hoja', 'hoja-p', [hoja], todo); mascara_de('calco', 'calco', [calco], todo)
    if not PRINCIPAL: mascara_de('bolsillo', 'lona2', bolso_[:1] + [o for o in bolso_ if o.name.startswith('cinta')], todo)
    if falta('luz'): recuadro([calco]); ver(todo); revelado(False); foto('luz')   # con qué luz le llega a lo que se pinta encima de la laptop
    recuadro(); [setattr(o, 'visible_camera', True) for o in todo]
    fotos_de_bordes(('bandera', 'pizarra', 'laptop', 'tablilla', 'album'), lat); retrato()


T0 = time.time(); preparar(); cual = VISTA + ('-p' if PRINCIPAL else ''); W, H, _, _ = O.Z.tamano(VISTA, ANCHO); fotos.donde(f'partes/{cual}', W, H, M); s.camera = O.armar(VISTA, PRINCIPAL, tecnico=True); (retrato if 'retrato' in sys.argv else oficina)(); print('FIN', round(time.time() - T0))
