"""La pieza por capas, para el celular o la PC: el cuarto vacío y las partes de cada persona sentada, en gris, para que la página las pinte.

    python3 capas.py cuarto <vista> <ancho> <muestras>
    python3 capas.py persona <vista> <ancho> <muestras> <nombre>…     (los de PERSONAS)
    python3 capas.py curvas <vista> <ancho> <muestras>
"""
import json, sys
import cuarto as Q; Q.NEUTRO = True
import escena; escena.CLUB = Q.CLUB = 'neutra'
import pieza as Z
from cuarto import *
from pathlib import Path
import pelos
from curvas_de import curva_de_color

GRIS = dict(remera='8c8c8c', vivo='8c8c8c', pelo='6a3420', ceja='351a10', casquete='6a3420', piel='dc9562', oreja='b86e40', short='1b2f52')
CLASES = dict(piel=(1, 0, 0), oreja=(1, 0, 0), pelo=(1, 0, 0), casquete=(1, 0, 0), remera=(0, 1, 0), ceja=(0, 1, 0), vivo=(0, 0, 1))
BASE = dict(cuerpo='normal', cara='media', gesto='sonriente', sexo='m', pelo='corto')
PERSONAS = dict(uno=dict(cuerpo='normal', cara='media', gesto='sonriente', sexo='m', pelo='rulos'), dos=dict(cuerpo='delgado', cara='fina', gesto='sonriente', sexo='f', pelo='colaDeCaballo', anteojos=True))
PIELES = dict(tono1='f4b48a', tono2='eba474', tono3='dc9562', tono4='bf7443', tono5='9a5533', tono6='6b3a24')
s = bpy.context.scene; C_ = Path('capas'); C_.mkdir(exist_ok=True)


def revelado(crudo):
    s.view_settings.view_transform = 'Raw' if crudo else 'Khronos PBR Neutral'; s.cycles.max_bounces = 0 if crudo else 7; s.cycles.use_denoising = not crudo
def ver(objetos, tapan=()):
    """Solo se ve `objetos`; `tapan` los recorta y el resto sigue dando luz y sombra."""
    a, b = set(objetos), set(tapan)
    for o in s.objects:
        if o.type in ('MESH', 'CURVE'): o.visible_camera = o in a or o in b; o.is_holdout = o in b
def recuadro(objetos, aire=.012):
    bpy.context.view_layer.update(); r = s.render; P = [pantalla(s, s.camera, o.matrix_world @ Vector(c)) for o in objetos for c in o.bound_box]; r.use_border = True; r.use_crop_to_border = False
    r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = max(0, min(q.x for q in P) - aire), min(1, max(q.x for q in P) + aire), max(0, min(q.y for q in P) - aire), min(1, max(q.y for q in P) + aire)
def clases(ruta, objetos, w, h):
    planos, antes = {}, []
    for o in objetos:
        for t in o.material_slots:
            m = t.material
            if m.name not in planos and not any(x.type == 'BSDF_PRINCIPLED' for x in m.node_tree.nodes): continue
            if m.name not in planos: q = planos[m.name] = m.copy(); n = q.node_tree; pr = next(x for x in n.nodes if x.type == 'BSDF_PRINCIPLED'); e = n.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = CLASES.get(m.name.split()[0], (0, 0, 0)) + (1,); [n.links.new(e.outputs[0], l.to_socket) for l in list(pr.outputs[0].links)]
            antes.append((t, t.link, m)); t.link = 'OBJECT'; t.material = planos[m.name]
    revelado(True); sacar(ruta, w, h, 12); revelado(False)
    for t, l, m in antes: t.link = l; t.material = m


def sacar_persona(nombre, vista, w, h, m):
    P = Q.PARTES; ju = lambda *n: [o for k in n for o in P.get(k, [])]
    for parte, objetos, tapan in (('cuerpo', ju('cuerpo'), []), ('cabeza', ju('cabeza'), []), ('pelo-atras', ju('pelo'), []), ('pelo-adelante', ju('pelo'), ju('cuerpo', 'cabeza')), ('anteojos', ju('anteojos'), ju('cabeza'))):
        if not objetos: continue
        ver(objetos, tapan); recuadro(objetos); ruta = str(C_ / f'{vista}-{nombre}-{parte}'); sacar(f'{ruta}.png', w, h, m); clases(f'{ruta}-clases.png', objetos, w, h); print('lista', nombre, parte, flush=True)


if __name__ == '__main__':
    que, vista, w, m = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); h = round(w / Z.VISTAS[vista]['razon']); preparar(); s.render.resolution_x, s.render.resolution_y = w, h
    from PIL import Image
    a = Image.open('t-banderin.png').convert('RGBA'); g = Image.new('RGBA', a.size, (231, 231, 231, 255)); g.putalpha(a.getchannel('A')); g.save('t-banderin-gris.png')
    for i, nombre in enumerate(sys.argv[5:] if que in ('persona', 'cerrados') else ['base']):
        if i: raise SystemExit('de a una persona por corrida')
        Z.armar(vista, {**(PERSONAS[nombre] if que in ('persona', 'cerrados') else BASE)}, GRIS); s.render.film_transparent = True; todos = [o for o in s.objects if o.type in ('MESH', 'CURVE')]; suyos = [o for q in Q.PARTES.values() for o in q]; resto = [o for o in todos if o not in suyos and o.name.split('.')[0] != 'tapasol']; celu = familia(FICHA.pop('celular'))
        if que == 'ventana':   # dónde se ve el afuera, ya sin el marco, la persiana ni lo que tape, y las cuatro puntas de esa imagen
            n = bpy.data.materials['cielo'].node_tree; e = next(x for x in n.nodes if x.type == 'EMISSION'); [n.links.remove(l) for l in list(e.inputs[0].links)]; e.inputs[0].default_value = (1, 1, 1, 1); e.inputs[1].default_value = 1; bpy.context.view_layer.update()
            c = next(o for o in resto if o.name.split('.')[0] == 'cielo'); P = lambda q: (lambda k: [round(k.x * w, 2), round((1 - k.y) * h, 2)])(pantalla(s, s.camera, q)); lug = json.loads((C_ / f'{vista}-lugares.json').read_text()); lug['afuera'] = [P(c.matrix_world @ c.data.vertices[k].co) for k in (3, 2, 1, 0)]; (C_ / f'{vista}-lugares.json').write_text(json.dumps(lug)); print(lug['afuera'])
            for o in suyos: o.hide_render = True
            ver([c], [o for o in resto if o is not c]); recuadro([c]); revelado(True); sacar(str(C_ / f'{vista}-ventana.png'), w, h, 24); revelado(False)
        if que == 'cerrados':   # la misma cabeza con los ojos cerrados, para el parpadeo
            for o in Q.PARTES['cabeza']:
                n = o.name.split('.')[0]
                if n == 'Ojo': o.scale = (.056, .017, .0105); o.location.z -= .022
                if n in ('Párpado', 'Pestaña') or (o.active_material and o.active_material.name == 'brillo'): o.hide_render = True
            ver(Q.PARTES['cabeza']); recuadro(Q.PARTES['cabeza']); ruta = str(C_ / f'{vista}-{nombre}-cerrados'); sacar(f'{ruta}.png', w, h, m); clases(f'{ruta}-clases.png', Q.PARTES['cabeza'], w, h)
        if que == 'persona':
            sacar_persona(nombre, vista, w, h, m); ver(celu, [o for o in suyos if o not in celu]); recuadro(celu); sacar(str(C_ / f'{vista}-{nombre}-celular.png'), w, h, 16)
        if que == 'cuarto':
            r = s.render; bol = [o for o in familia(FICHA_CLUB['bolso']) if any(t.material and t.material.name.startswith('lona2') for t in o.material_slots)]; gris = bpy.data.materials['lona2'].node_tree.nodes['Principled BSDF']; gris.inputs['Base Color'].default_value = lin(0xe7e7e7)
            # dónde caen el banderín, el parche del bolso y la pantalla
            s.render.resolution_x, s.render.resolution_y = w, h; bpy.context.view_layer.update(); P = lambda q: (lambda k: [round(k.x * w, 2), round((1 - k.y) * h, 2)])(pantalla(s, s.camera, q)); lug = {}
            b = FICHA_CLUB['banderin']; lug['banderin'] = [P(b.matrix_world @ Vector((x, 0, z))) for x, z in ((-.21, .28), (.21, .28), (.21, -.28), (-.21, -.28))]
            par = next(o for o in familia(FICHA_CLUB['bolso']) if o.name.startswith('parche')); V_ = par.data.vertices; n = 16; lug['parche'] = [P(par.matrix_world @ V_[k].co) for k in (n - 1, 12 * n - 1, 11 * n, 0)]
            pan = next(o for o in familia(FICHA['laptop']) if o.name.startswith('lamina')); lug['pantalla'] = [P(pan.matrix_world @ Vector((x, 0, z))) for x, z in ((-.3275, .205), (.3275, .205), (.3275, -.205), (-.3275, -.205))]; (C_ / f'{vista}-lugares.json').write_text(json.dumps(lug)); print(lug)
            resto.remove(par); bpy.data.objects.remove(par)
            for o in suyos: o.visible_camera = o.visible_shadow = o.visible_diffuse = o.visible_glossy = False
            s.render.film_transparent = False; sacar(str(C_ / f'{vista}-cuarto.png'), w, h, m)
            for o in suyos: o.visible_shadow = o.visible_diffuse = True
            recuadro(suyos, .05); s.render.use_crop_to_border = False; sacar(str(C_ / f'{vista}-sombra.png'), w, h, m)
            r.use_border = False; s.render.film_transparent = True
            for o in suyos: o.hide_render = True
            clases_bol = {**CLASES}; CLASES.clear(); CLASES['lona2'] = (1, 1, 1); ver(resto); recuadro(familia(FICHA_CLUB['bolso'])); clases(str(C_ / f'{vista}-bolsillo.png'), resto, w, h); CLASES.update(clases_bol); r.use_border = False
            for o in resto: o.visible_camera = True
            bordes(f'capas-{vista}', w, h)
        if que == 'curvas':
            J = suyos; ver(J); recuadro(J); poner = lambda n, c: setattr(F.material(n).node_tree.nodes['Principled BSDF'].inputs['Base Color'], 'default_value', F.rgb(c) + (1,)); abrir = lambda q: np.asarray(Image.open(q).convert('RGBA')).astype(np.float32) / 255; luz = lambda x: x[..., 0] * .3 + x[..., 1] * .59 + x[..., 2] * .11
            sacar(str(C_ / 'k-base.png'), w, h, m); clases(str(C_ / 'k-base-clases.png'), J, w, h); ver(Q.PARTES['pelo'], Q.PARTES['cuerpo'] + Q.PARTES['cabeza']); clases(str(C_ / 'k-pelo.png'), Q.PARTES['pelo'], w, h); ver(J); b, c, pe = abrir(C_ / 'k-base.png'), abrir(C_ / 'k-base-clases.png'), abrir(C_ / 'k-pelo.png'); t = luz(b); ys = np.nonzero(c[..., 3] > .5)[0]; cor = ys.min() + (ys.max() - ys.min()) * .36; alto = np.arange(h)[:, None]; nada = pe[..., 3] < .02
            zonas = dict(pelo=pe[..., 0] * pe[..., 3] > .97, piel=nada & (c[..., 0] > .97) & (c[..., 3] > .97), ceja=nada & (c[..., 1] > .9) & (alto < cor), tela=nada & (c[..., 1] > .97) & (alto >= cor)); print({k: int(v.sum()) for k, v in zonas.items()}); sal = {k: {'original': curva_de_color(t, b, v)} for k, v in zonas.items()}
            for piel, pelo, tela in (('tono2', 'castanio', '7a1532'), ('tono5', 'negro', 'd9a441'), (None, None, '1c3596'), (None, None, 'e6b04a')):
                if piel: poner('piel', PIELES[piel]); poner('oreja', '%02x%02x%02x' % tuple(int(int(PIELES[piel][j:j + 2], 16) * f) for j, f in ((0, .84), (2, .74), (4, .65)))); pelos.pintar_pelo(pelos.COLORES[pelo])
                poner('remera', tela); poner('vivo', tela); sacar(str(C_ / 'k.png'), w, h, m); d = abrir(C_ / 'k.png'); sal['tela'][tela] = curva_de_color(t, d, zonas['tela'])
                if piel: sal['piel'][piel] = curva_de_color(t, d, zonas['piel']); sal['pelo'][pelo] = curva_de_color(t, d, zonas['pelo']); sal['ceja'][pelo] = curva_de_color(t, d, zonas['ceja'])
            (C_ / 'curvas.json').write_text(json.dumps(sal))
