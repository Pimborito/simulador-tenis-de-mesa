"""Saca todo lo que la pieza necesita, por partes, para que la página la arme con la partida de cada uno. Lo que ya está hecho no se repite.

    python3 partes.py <vista> <ancho> <muestras> cuarto     el cuarto vacío, lo que se gana, las latas, los contornos, la sombra y la ventana
    python3 partes.py <vista> <ancho> <muestras> personas   los cuerpos, las cabezas, los pelos y sus sombras
    python3 partes.py celular <ancho> <muestras> colores    de qué color queda cada luz con cada piel, pelo y club (una sola vez, sirve para las dos vistas)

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

GRIS = dict(remera='8c8c8c', vivo='8c8c8c', pelo='6a3420', ceja='351a10', casquete='6a3420', piel='dc9562', oreja='b86e40', short='1b2f52')
CLASES = dict(piel=(1, 0, 0), oreja=(1, 0, 0), pelo=(1, 0, 0), casquete=(1, 0, 0), remera=(0, 1, 0), ceja=(0, 1, 0), vivo=(0, 0, 1))   # qué pinta la página en cada parte
PIELES = dict(tono1='f4b48a', tono2='eba474', tono3='dc9562', tono4='bf7443', tono5='9a5533', tono6='6b3a24')
BASE = dict(cuerpo='normal', cara='media', gesto='sonriente', sexo='m', pelo='corto')
VISTA, ANCHO, M, QUE = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
W_, H_, X0, Y0_ = Z.tamano(VISTA, ANCHO); D_ = Path('partes') / VISTA; D_.mkdir(parents=True, exist_ok=True); s = bpy.context.scene; T0 = time.time()
falta = lambda n: not (D_ / f'{n}.png').exists()


def revelado(crudo):
    s.view_settings.view_transform = 'Raw' if crudo else 'Khronos PBR Neutral'; s.cycles.max_bounces = 0 if crudo else 7; s.cycles.use_denoising = not crudo
mallas = lambda: [o for o in s.objects if o.type in ('MESH', 'CURVE')]
def ver(objetos, tapan=()):
    """Solo se ve `objetos`; `tapan` los recorta y el resto sigue dando luz y sombra."""
    a, b = set(objetos), set(tapan)
    for o in mallas(): o.visible_camera = o in a or o in b; o.is_holdout = o in b
def recuadro(objetos=None, aire=.008):
    r = s.render; r.use_border = objetos is not None; r.use_crop_to_border = False
    if objetos is None: return
    bpy.context.view_layer.update(); P = [pantalla(s, s.camera, o.matrix_world @ Vector(c)) for o in objetos for c in o.bound_box]; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = max(0, min(q.x for q in P) - aire), min(1, max(q.x for q in P) + aire), max(0, min(q.y for q in P) - aire), min(1, max(q.y for q in P) + aire)
def foto(n, muestras=M, escala=1): sacar(str(D_ / f'{n}.png'), round(W_ * escala), round(H_ * escala), muestras); print(f'{time.time() - T0:6.0f} s', n, flush=True)
def clases(n, objetos):
    """Qué color pinta la página en cada punto."""
    planos, antes = {}, []
    for o in objetos:
        for t in o.material_slots:
            m = t.material
            if m.name not in planos and not any(x.type == 'BSDF_PRINCIPLED' for x in m.node_tree.nodes): continue
            if m.name not in planos: q = planos[m.name] = m.copy(); a = q.node_tree; pr = next(x for x in a.nodes if x.type == 'BSDF_PRINCIPLED'); e = a.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = CLASES.get(m.name.split()[0], (0, 0, 0)) + (1,); [a.links.new(e.outputs[0], l.to_socket) for l in list(pr.outputs[0].links)]
            antes.append((t, t.link, m)); t.link = 'OBJECT'; t.material = planos[m.name]
    revelado(True); foto(n, 12); revelado(False)
    for t, l, m in antes: t.link = l; t.material = m
    for q in planos.values(): bpy.data.materials.remove(q)
def parte(n, objetos, tapan=()):
    if not falta(f'{n}-clases'): return
    ver(objetos, tapan); recuadro(objetos); foto(n); clases(f'{n}-clases', objetos)
P_ = lambda *n: [o for k in n for o in Q.PARTES.get(k, [])]
punto = lambda q: (lambda k: [round(k.x * W_, 2), round((1 - k.y) * H_, 2)])(pantalla(s, s.camera, q))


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
    # dónde caen las cosas planas: la bandera del club, el parche del bolso, la pantalla de la laptop y lo que se ve por la ventana
    bpy.context.view_layer.update(); b = FICHA_CLUB['bandera']; an, al = b.dimensions.x / 2, b.dimensions.z / 2; g = familia(FICHA_CLUB['bolso']); par = next(o for o in g if o.name.startswith('parche')); v = par.data.vertices; n = 16; pan = next(o for o in familia(FICHA['laptop']) if o.name.startswith('lamina')); ci = next(o for o in s.objects if o.name.split('.')[0] == 'cielo'); en = lambda o, L: [punto(o.matrix_world @ Vector(q)) for q in L]
    lug = dict(foto=[W_, H_], compuesto=[X0, Y0_, ANCHO, round(ANCHO / Z.VISTAS[VISTA]['razon'])], bandera=en(b, [(x, 0, z) for x, z in ((-an, al), (an, al), (an, -al), (-an, -al))]), parche=en(par, [v[k].co for k in (n - 1, 12 * n - 1, 11 * n, 0)]), pantalla=en(pan, [(x, 0, z) for x, z in ((-.3275, .205), (.3275, .205), (.3275, -.205), (-.3275, -.205))]), afuera=en(ci, [ci.data.vertices[k].co for k in (3, 2, 1, 0)])); (D_ / 'lugares.json').write_text(json.dumps(lug)); print(lug)
    g.remove(par); bpy.data.objects.remove(par); bpy.data.materials['lona2'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = lin(0xe7e7e7); med, copa, arg = Q.EXTRA['medallas'], familia(Q.EXTRA['copa']), Q.EXTRA['argentina']; lat = FICHA['lata']
    def lata(nivel):
        c = next(o for o in lat.children if o.name.split('.')[0] == 'cont'); [bpy.data.objects.remove(o) for o in escena.hijos(c) + [c]]; Lt.contenido(nivel, vacio('cont', padre=lat), json.load(open(f'caida-{nivel}.json')) if nivel else None)
    def tener(si): [setattr(o, 'hide_render', not si) for o in med + copa]
    [setattr(o, 'hide_render', True) for o in arg]; s.render.film_transparent = False; tener(False); lata(0); recuadro()
    if falta('cuarto'): foto('cuarto')
    if '--solo-cuarto' in sys.argv: return
    tener(True)
    if falta('ganado'): recuadro(med + copa, .02); foto('ganado')
    tener(False)
    if falta('argentina'): [setattr(o, 'hide_render', False) for o in arg]; recuadro(arg, .02); foto('argentina'); [setattr(o, 'hide_render', True) for o in arg]
    for k in range(1, 6):
        if falta(f'lata-{k}'): lata(k); recuadro(familia(lat), .025); foto(f'lata-{k}')
    lata(3)
    if falta('sombra'):
        Z.sentar(VISTA, BASE, GRIS); suyos = [o for o in Q.SENTADOS if o.type in ('MESH', 'CURVE')]
        for o in suyos: o.visible_camera = o.visible_glossy = False
        lata(0); recuadro(suyos, .06); foto('sombra'); lata(3)
        for o in list(Q.SENTADOS): bpy.data.objects.remove(o)
        Q.SENTADOS.clear(); FICHA.pop('celular', None)
    s.render.film_transparent = True; tener(True); todo = [o for o in mallas() if o.name.split('.')[0] != 'tapasol']
    if falta('bolsillo'): antes = dict(CLASES); CLASES.clear(); CLASES['lona2'] = (1, 1, 1); ver(todo); recuadro(g[:1] + [o for o in g if o.name.startswith('cinta')]); clases('bolsillo', todo); CLASES.update(antes)
    if falta('tela'): antes = dict(CLASES); CLASES.clear(); CLASES['tela-c'] = (1, 1, 1); ver(todo); recuadro([b]); clases('tela', todo); CLASES.update(antes)
    if falta('ventana'):
        a = bpy.data.materials['cielo'].node_tree; e = next(x for x in a.nodes if x.type == 'EMISSION'); [a.links.remove(l) for l in list(e.inputs[0].links)]; e.inputs[0].default_value = (1, 1, 1, 1); e.inputs[1].default_value = 1; ver([ci], [o for o in todo if o is not ci]); recuadro([ci]); revelado(True); foto('ventana', 24); revelado(False)
    recuadro(); [setattr(o, 'visible_camera', True) for o in todo]; tener(False)
    for n in ('bandera', 'laptop', 'cuaderno', 'album'):
        if falta(f'borde-{n}'): recuadro(familia(FICHA[n]), .01); bordes('x', W_, H_, [n]); Path(f'b-x-{n}.png').rename(D_ / f'borde-{n}.png')
    for k in range(6):
        if falta(f'borde-lata-{k}'): lata(k); recuadro(familia(FICHA['lata']), .01); bordes('x', W_, H_, ['lata']); Path('b-x-lata.png').rename(D_ / f'borde-lata-{k}.png')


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


preparar(); s.render.resolution_x, s.render.resolution_y = W_, H_; Z.armar(VISTA); dict(cuarto=cuarto_vacio, personas=personas, colores=colores)[QUE](); print('FIN', round(time.time() - T0))
