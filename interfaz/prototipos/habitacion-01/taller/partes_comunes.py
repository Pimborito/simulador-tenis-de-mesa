"""Lo que comparten las partes de las piezas (la habitación y la oficina): dónde cae cada cosa, la lata con cada cantidad, la sombra de la persona, lo que después pinta la página y los bordes."""
import json
from pathlib import Path
import cuarto as Q
import pieza as Z
from cuarto import *
from fotos import *
import fotos


def anotar_lugares(vista, ancho, puntas):
    """`lugares.json`: el tamaño de la foto, lo que se compone y las puntas de lo plano, `{ nombre: (objeto, sus puntos) }`."""
    W, H, X, Y = Z.tamano(vista, ancho); bpy.context.view_layer.update()
    def punto(q): k = pantalla(s, s.camera, q); return [round(k.x * W, 2), round((1 - k.y) * H, 2)]
    lug = dict(foto=[W, H], compuesto=[X, Y, ancho, round(ancho / Z.VISTAS[vista]['razon'])], **{n: [punto(o.matrix_world @ Vector(q)) for q in L] for n, (o, L) in puntas.items()}); (fotos.D_ / 'lugares.json').write_text(json.dumps(lug)); print(lug)


def de_frente(o, ancho=None, alto=None):
    """Las cuatro puntas de una hoja de frente (arriba a la izquierda y siguiendo las agujas), en sus coordenadas."""
    an, al = (o.dimensions.x / 2, o.dimensions.z / 2) if ancho is None else (ancho / 2, alto / 2)
    return o, [(x, 0, z) for x, z in ((-an, al), (an, al), (an, -al), (-an, -al))]


def bolso_para_pintar(bolso_):
    """El bolso sin su parche y en gris claro: el escudo lo pinta la página donde estaba. Devuelve dónde y con qué se hace su máscara."""
    g = familia(bolso_); par = next(o for o in g if o.name.startswith('parche')); v = par.data.vertices; n = 16; donde = (par, [v[k].co.copy() for k in (n - 1, 12 * n - 1, 11 * n, 0)])
    return g, par, donde


def anotar_retrato(vista, ancho, retrato):
    """`retrato.json`: las puntas de la foto del portarretratos, donde la página pinta a la familia."""
    W, H = Z.tamano(vista, ancho)[:2]; bpy.context.view_layer.update(); hoja = next(o for o in familia(retrato) if o.active_material and o.active_material.name.startswith('porta-f'))
    if not (fotos.D_ / 'lugares.json').exists(): anotar_lugares(vista, ancho, {})   # pasando solo el portarretratos, no hay otras
    o, puntos = de_frente(hoja, .19, .23); en_la_foto = lambda q: pantalla(s, s.camera, o.matrix_world @ Vector(q))
    (fotos.D_ / 'retrato.json').write_text(json.dumps([[round(k.x * W, 2), round((1 - k.y) * H, 2)] for k in map(en_la_foto, puntos)]))


def poner_lata(lat, nivel):
    c = next(o for o in lat.children if o.name.split('.')[0] == 'cont'); [bpy.data.objects.remove(o) for o in escena.hijos(c) + [c]]; Lt.contenido(nivel, vacio('cont', padre=lat), json.load(open(f'caida-{nivel}.json')) if nivel else None)


def fotos_de_las_latas(lat):
    for k in range(1, 6):
        if falta(f'lata-{k}'): poner_lata(lat, k); recuadro(familia(lat), .025); foto(f'lata-{k}')
    poner_lata(lat, 3)


def foto_de_la_sombra(vista, persona, colores, lat):
    """El cuarto con la sombra de la persona, que no se ve."""
    if not falta('sombra'): return
    Z.sentar(vista, persona, colores); suyos = [o for o in Q.SENTADOS if o.type in ('MESH', 'CURVE')]
    for o in suyos: o.visible_camera = o.visible_glossy = False
    poner_lata(lat, 0); recuadro(suyos, .06); foto('sombra'); poner_lata(lat, 3)
    for o in list(Q.SENTADOS): bpy.data.objects.remove(o)
    Q.SENTADOS.clear(); FICHA.pop('celular', None)


def mascara_de(n, material, objetos, todo):
    """Dónde se ve el material que pinta la página."""
    if not falta(n): return
    antes = dict(CLASES); CLASES.clear(); CLASES[material] = (1, 1, 1); ver(todo); recuadro(objetos); clases(n, todo); CLASES.clear(); CLASES.update(antes)


def fotos_de_bordes(nombres, lat, latas=True):
    """El contorno de cada cosa que se toca, ella sola; la lata, con cada cantidad."""
    W, H = s.render.resolution_x, s.render.resolution_y
    for n in nombres:
        if falta(f'borde-{n}'): recuadro(familia(FICHA[n]), .01); bordes('x', W, H, [n]); Path(f'b-x-{n}.png').rename(fotos.D_ / f'borde-{n}.png')
    for k in range(6 if latas else 0):
        if falta(f'borde-lata-{k}'): poner_lata(lat, k); recuadro(familia(lat), .01); bordes('x', W, H, ['lata']); Path('b-x-lata.png').rename(fotos.D_ / f'borde-lata-{k}.png')
