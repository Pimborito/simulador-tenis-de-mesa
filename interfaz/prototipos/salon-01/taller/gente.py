"""La gente del salón: los mismos personajes del juego (el cuerpo, la cabeza y los peinados de crear-01/taller), parados o sentados, achicados a metros.

    preparar()                      después de limpiar la escena
    parado(x, y, giro, ...)         `giro`: hacia dónde mira (0: hacia adelante, -y; pi/2: hacia +x)
    sentado_en(x, y, giro, ...)     en una silla o banco de `asiento` metros de alto
"""
import math, random
import bpy
import formas as F
import cuerpo as K, cabeza as Cb, pelos, sentado as S
from formas import V, rad

ESCALA = .66   # de las unidades del personaje a metros
DETALLE = dict(pelo=.10, cuerpo=.30)   # cuánto queda de cada malla: para un acercamiento se sube
PIELES = ('f4b48a', 'eba474', 'dc9562', 'bf7443', '9a5533', '6b3a24')
OREJAS = ('da9168', 'd08455', 'b86e40', 'a15c30', '7d4226', '542c19')
PELOS = dict(negro='2a2026', castanio='6a3420', claro='a8693a', rubio='e0a448', pelirrojo='94401f', canas='c9c6d2')
PEINADOS = dict(m=('corto', 'costado', 'copete', 'rulos', 'flequillo', 'rapado', 'puntas', 'rulosDegrade'), f=('colaDeCaballo', 'rodete', 'melena', 'trenzas', 'largo'))


def preparar():
    """El taller del personaje guarda la escena y sus materiales: hay que darle la nueva."""
    F.ESCENA = pelos.ESCENA = S.ESCENA = bpy.context.scene; F._materiales.clear(); F._padre[0] = None


def _al_azar(semilla, sexo, pedido):
    r = random.Random(semilla); tono = pedido.pop('tono', r.choice((0, 1, 2, 2, 3, 3, 4)))
    color = pedido.pop('pelo_color', r.choice(('negro', 'castanio', 'castanio', 'claro', 'rubio', 'negro', 'pelirrojo')))
    peinados = [p for p in PEINADOS[sexo] if p in pelos.PELOS]
    return tono, color, pedido.pop('peinado', r.choice(peinados)), r.choice(('fina', 'media', 'ancha')), r.choice(('neutral', 'sonriente', 'concentrado' if pedido.get('manos', 'paleta') == 'paleta' else 'sonriente'))


def _vestir(tono, color, remera, vivo, short):
    F.TINTES.update(piel=PIELES[tono], oreja=OREJAS[tono], remera=remera, vivo=vivo, short=short, pelo=PELOS[color], casquete=PELOS[color], ceja=PELOS[color]); F._materiales.clear()
    for m in bpy.data.materials:   # los tonos de pelo de la persona anterior quedan con otro nombre
        if m.name.startswith('pelo '): m.name = 'usado ' + m.name


def _cerrar(nuevos, color):
    """Pinta el pelo de esta persona y le cambia el nombre, para que el siguiente peinado no la toque."""
    mios = {m for o in nuevos if o.type == 'MESH' for m in o.data.materials if m and m.name.startswith('pelo ')}
    if mios: pelos.pintar_pelo(PELOS[color], list(mios))
    for o in nuevos:
        if o.name.split('.')[0] == 'Pelo': o.name = 'Cabello'


def _en_una_sola(nuevos):
    """Junta las cientos de partes de una persona en una sola malla. En el salón se ven chicas: se les bajan las caras, sobre todo al pelo,
    y así entran muchas en memoria y armar cada una no tarda más que la anterior."""
    partes = [o for o in nuevos if o.type in ('MESH', 'CURVE', 'SURFACE', 'FONT', 'META')]; vacios = [o for o in nuevos if o.type == 'EMPTY']
    entera = bpy.data.objects.new('Alguien', bpy.data.meshes.new('alguien')); bpy.context.scene.collection.objects.link(entera)
    bpy.ops.object.select_all(action='DESELECT')
    for o in partes: o.select_set(True)
    bpy.context.view_layer.objects.active = partes[0]
    bpy.ops.object.convert(target='MESH')   # las curvas pasan a mallas y los modificadores quedan aplicados
    mallas = list(bpy.context.selected_objects)
    for o in mallas:
        if len(o.data.polygons) >= 600: o.modifiers.new('menos', 'DECIMATE').ratio = DETALLE['pelo' if o.name.startswith('Cabello') else 'cuerpo']
    bpy.ops.object.convert(target='MESH')
    entera.select_set(True); bpy.context.view_layer.objects.active = entera
    bpy.ops.object.join()
    for o in vacios: bpy.data.objects.remove(o)
    return entera


def parado(x, y, giro, semilla=0, sexo='m', edad='joven', cuerpo='normal', manos='paleta', largo=False, remera='7a1f3d', vivo='f4b52e', short='1b2f52', z=0, **pedido):
    pedido['manos'] = manos; tono, color, peinado, cara, gesto = _al_azar(semilla, sexo, pedido)
    antes = set(bpy.context.scene.objects); _vestir(tono, color, remera, vivo, short); F._padre[0] = None
    raiz = F.objeto('Persona', None)
    with F.dentro_de(raiz):
        lugar, gira = K.cuerpo(cuerpo, edad, largo, manos); c, filas = Cb.cabeza(lugar, gira, cara, gesto, sexo, edad)
        with F.dentro_de(c): pelos.pelo(peinado)
    nuevos = [o for o in bpy.context.scene.objects if o not in antes]; _cerrar(nuevos, color); raiz = _en_una_sola(nuevos)
    raiz.location = (x, y, z); raiz.scale = (ESCALA,) * 3; raiz.rotation_euler = (0, 0, giro); return raiz


def sentado_en(x, y, giro, semilla=0, sexo='m', edad='joven', cuerpo='normal', asiento=.46, remera='7a1f3d', vivo='f4b52e', short='1b2f52', **pedido):
    pedido['manos'] = 'libres'; tono, color, peinado, cara, gesto = _al_azar(semilla, sexo, pedido)
    antes = set(bpy.context.scene.objects); _vestir(tono, color, remera, vivo, short); F._padre[0] = None
    raiz, (tronco, _, _), _ = S.sentado(cuerpo=cuerpo, cara=cara, gesto=gesto, sexo=sexo, pelo=peinado, edad=edad, giro=rad(0), mirada=4)
    alto_del_tronco = tronco.scale.z
    nuevos = [o for o in bpy.context.scene.objects if o not in antes]; _cerrar(nuevos, color); raiz = _en_una_sola(nuevos)
    raiz.location = (x, y, asiento - ESCALA * (S.CADERA - .150) * alto_del_tronco); raiz.scale = (ESCALA,) * 3; raiz.rotation_euler = (0, 0, giro); return raiz
