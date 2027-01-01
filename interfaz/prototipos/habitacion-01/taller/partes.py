"""Saca todo lo que la pieza necesita, por partes, para que la página la arme con la partida de cada uno. Lo que ya está hecho no se repite.

    python3 partes.py <vista> <ancho> <muestras> cuarto     el cuarto vacío, lo que se gana, las latas, los contornos, la sombra y la ventana
    python3 partes.py <vista> <ancho> <muestras> personas   los cuerpos, las cabezas, los pelos y sus sombras
    python3 partes.py celular <ancho> <muestras> colores    de qué color queda cada luz con cada piel, pelo y club (una sola vez, sirve para las dos vistas)
    python3 partes.py <vista> <ancho> <muestras> retrato    solo el portarretratos (también sale con `cuarto`)

`ancho` es el de lo que se compone (1290 en el celular, 1920 en la PC); la foto sale con su aire alrededor. Todo queda en partes/<vista>/ y `a_la_pagina.py` lo pasa al juego.
"""
import json, re, sys, time
import cuarto as Q
import escena; escena.CLUB = Q.CLUB = 'neutra'
import pieza as Z
from cuarto import *
from pathlib import Path
import pelos, cabeza as Cb, cuerpo as K
from curvas_de import curva_de_color
from fotos import *
import fotos
from partes_comunes import *

GRIS = dict(remera='8c8c8c', vivo='8c8c8c', pelo='6a3420', ceja='351a10', casquete='6a3420', piel='dc9562', oreja='b86e40', short='1b2f52')
PIELES = dict(tono1='f4b48a', tono2='eba474', tono3='dc9562', tono4='bf7443', tono5='9a5533', tono6='6b3a24')
BASE = dict(cuerpo='normal', cara='media', gesto='sonriente', sexo='m', pelo='corto')
VISTA, ANCHO, M, QUE = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
W_, H_, X0, Y0_ = Z.tamano(VISTA, ANCHO); D_ = Path('partes') / VISTA; s = bpy.context.scene


P_ = lambda *n: [o for k in n for o in Q.PARTES.get(k, [])]


def personas():
    s.render.film_transparent = True; hay = lambda **k: Z.sentar(VISTA, {**BASE, **k}, GRIS)
    def sombra(n, de, con):
        """`de` con la sombra que le hace el pelo (o sin ella): la página usa la diferencia."""
        if not falta(n): return
        for o in P_('pelo'): o.hide_render = not con
        ver(P_(de)); recuadro(P_(de)); foto(n, M, .5)
        for o in P_('pelo'): o.hide_render = False
    sin_pelo = lambda si: [setattr(o, 'hide_render', si) for o in P_('pelo')]
    for c in K.CUERPOS:
        if not falta(f'celular-{c}'): continue
        hay(cuerpo=c); sin_pelo(True); parte(f'cuerpo-{c}', P_('cuerpo')); sin_pelo(False); sombra(f'sombra-cuerpo-sin-{c}', 'cuerpo', False)
        t = [o for o in familia(FICHA['celular'])]; ver(t, [o for o in P_('cuerpo') if o not in t]); recuadro(t); foto(f'celular-{c}', 16)
    for x in 'mf':
        for c in Cb.CARAS:
            n = f'{x}-{c}'
            if not falta(f'cerrados-{n}-clases'): continue
            hay(sexo=x, cara=c); sin_pelo(True); parte(f'cabeza-{n}', P_('cabeza'))
            for o in P_('cabeza'):   # los ojos cerrados, para el parpadeo
                a = o.name.split('.')[0]
                if a == 'Ojo': o.scale = (.056, .017, .0105); o.location.z -= .022
                if a in ('Párpado', 'Pestaña') or (o.active_material and o.active_material.name == 'brillo'): o.hide_render = True
            parte(f'cerrados-{n}', [o for o in P_('cabeza') if not o.hide_render])
    if falta('anteojos'): hay(anteojos=True); ver(P_('anteojos'), P_('cabeza')); recuadro(P_('anteojos')); foto('anteojos')
    if falta('sombra-cabeza-sin'): hay(); sombra('sombra-cabeza-sin', 'cabeza', False)
    for q in pelos.PELOS:
        for c in K.CUERPOS if q in pelos.LARGOS else ['normal']:
            fin = f'-{c}' if q in pelos.LARGOS else ''
            if not falta(f'sombra-cuerpo-{q}{fin}'): continue
            hay(pelo=q, cuerpo=c)
            if c == 'normal': parte(f'pelo-{q}-atras', P_('pelo')); sombra(f'sombra-cabeza-{q}', 'cabeza', True)
            parte(f'pelo-{q}-adelante{fin}', P_('pelo'), P_('cuerpo', 'cabeza')); sombra(f'sombra-cuerpo-{q}{fin}', 'cuerpo', True)


def cuarto_vacio():
    bpy.context.view_layer.update(); b = FICHA_CLUB['bandera']; g, par, parche = bolso_para_pintar(FICHA_CLUB['bolso']); pan = next(o for o in familia(FICHA['laptop']) if o.name.startswith('lamina')); ci = next(o for o in s.objects if o.name.split('.')[0] == 'cielo')
    # dónde caen las cosas planas: la bandera del club, el parche del bolso, la pantalla de la laptop y lo que se ve por la ventana
    anotar_lugares(VISTA, ANCHO, dict(bandera=de_frente(b), parche=parche, pantalla=de_frente(pan, .655, .41), afuera=(ci, [ci.data.vertices[k].co for k in (3, 2, 1, 0)])))
    g.remove(par); bpy.data.objects.remove(par); bpy.data.materials['lona2'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = lin(0xe7e7e7); med, copa, arg = Q.EXTRA['medallas'], familia(Q.EXTRA['copa']), Q.EXTRA['argentina']; lat = FICHA['lata']
    def tener(si): [setattr(o, 'hide_render', not si) for o in med + copa]
    [setattr(o, 'hide_render', True) for o in arg]; s.render.film_transparent = False; tener(False); poner_lata(lat, 0); recuadro()
    if falta('cuarto'): foto('cuarto')
    if '--solo-cuarto' in sys.argv: return
    tener(True)
    if falta('ganado'): recuadro(med + copa, .02); foto('ganado')
    tener(False)
    if falta('argentina'): [setattr(o, 'hide_render', False) for o in arg]; recuadro(arg, .02); foto('argentina'); [setattr(o, 'hide_render', True) for o in arg]
    fotos_de_las_latas(lat); foto_de_la_sombra(VISTA, BASE, GRIS, lat)
    s.render.film_transparent = True; tener(True); todo = [o for o in mallas() if o.name.split('.')[0] != 'tapasol']
    mascara_de('bolsillo', 'lona2', g[:1] + [o for o in g if o.name.startswith('cinta')], todo); mascara_de('tela', 'tela-c', [b], todo)
    if falta('ventana'):
        a = bpy.data.materials['cielo'].node_tree; e = next(x for x in a.nodes if x.type == 'EMISSION'); [a.links.remove(l) for l in list(e.inputs[0].links)]; e.inputs[0].default_value = (1, 1, 1, 1); e.inputs[1].default_value = 1; ver([ci], [o for o in todo if o is not ci]); recuadro([ci]); revelado(True); foto('ventana', 24); revelado(False)
    recuadro(); [setattr(o, 'visible_camera', True) for o in todo]; tener(False)
    fotos_de_bordes(('bandera', 'laptop', 'cuaderno', 'album'), lat); retrato()


def retrato():
    anotar_retrato(VISTA, ANCHO, FICHA['retrato']); s.render.film_transparent = True
    if falta('borde-retrato'): fotos_de_bordes(('retrato',), FICHA['lata'], latas=False)


def colores():
    aca = Path('.'); t = (aca / 'clubes.py').read_text(); C_ = {}
    for m in re.finditer(r"(?:'([\w-]+)': |\b(\w+)=)dict\(lamina=.*?base='#(\w{6})'.*?remate=0x(\w{6})", t): C_[m[1] or m[2]] = [m[3].lower(), m[4].lower()]
    del C_['neutra']; C_['tmr'] = ['7a1532', 'd9a441']; paleta = re.findall(r"'#(\w{6})'\]", (aca / 'colores.js').read_text()); telas = sorted({c for par in C_.values() for c in par} | set(paleta)); print(len(telas), 'telas')
    s.render.film_transparent = True; Z.sentar(VISTA, BASE, GRIS); J = P_('cuerpo', 'cabeza', 'pelo'); poner = lambda n, c: setattr(F.material(n).node_tree.nodes['Principled BSDF'].inputs['Base Color'], 'default_value', F.rgb(c) + (1,)); abrir = lambda n: np.asarray(Image.open(D_ / f'{n}.png').convert('RGBA')).astype(np.float32) / 255; luz = lambda x: x[..., 0] * .3 + x[..., 1] * .59 + x[..., 2] * .11
    from PIL import Image
    parte('k-base', J); parte('k-pelo', P_('pelo'), P_('cuerpo', 'cabeza')); b, c, pe = abrir('k-base'), abrir('k-base-clases'), abrir('k-pelo-clases'); l = luz(b); ys = np.nonzero(c[..., 3] > .5)[0]; cor = ys.min() + (ys.max() - ys.min()) * .36; alto = np.arange(H_)[:, None]; nada = pe[..., 3] < .02
    zonas = dict(pelo=pe[..., 0] * pe[..., 3] > .97, piel=nada & (c[..., 0] > .97) & (c[..., 3] > .97), ceja=nada & (c[..., 1] > .9) & (alto < cor), tela=nada & (c[..., 1] > .97) & (alto >= cor)); print({k: int(v.sum()) for k, v in zonas.items()}); sal = dict(piel={}, pelo={}, ceja={}, tela={}, clubes=C_, original={k: curva_de_color(l, b, v) for k, v in zonas.items()}); pi_, ca = list(PIELES.items()), list(pelos.COLORES.items())
    ver(J); recuadro(J)
    for i in range(max(len(telas), 6)):
        if i < 6: poner('piel', pi_[i][1]); poner('oreja', '%02x%02x%02x' % tuple(int(int(pi_[i][1][j:j + 2], 16) * f) for j, f in ((0, .84), (2, .74), (4, .65)))); pelos.pintar_pelo(ca[i][1])
        poner('remera', telas[i]); poner('vivo', telas[i])
        if falta(f'k-{i}'): foto(f'k-{i}')
        d = abrir(f'k-{i}'); sal['tela'][telas[i]] = curva_de_color(l, d, zonas['tela'])
        if i < 6: sal['piel'][pi_[i][0]] = curva_de_color(l, d, zonas['piel']); sal['pelo'][ca[i][0]] = curva_de_color(l, d, zonas['pelo']); sal['ceja'][ca[i][0]] = curva_de_color(l, d, zonas['ceja'])
    (Path('partes') / 'curvas.json').write_text(json.dumps(sal, separators=(',', ':')))


preparar(); fotos.donde(D_, W_, H_, M); Z.armar(VISTA); dict(cuarto=cuarto_vacio, personas=personas, colores=colores, retrato=retrato)[QUE](); print('FIN', round(time.time() - T0))
