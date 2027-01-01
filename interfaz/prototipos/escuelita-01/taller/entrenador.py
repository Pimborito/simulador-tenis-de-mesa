"""El entrenador parado en el patio, por capas como la persona de siempre (`comun/persona`), pero mirado desde la cámara del patio:
así sale con la cara, el pelo y la ropa que tiene, a la edad que tiene.

    python3 entrenador.py <pc|celular> <muestras>   → entrenador-<vista>/<pieza>.png (con sus -clases) y lugares.json

Se corre desde una carpeta armada con `sh preparar.sh <carpeta>`. Lo que ya está hecho no se repite. Las piezas son:
cuerpo-<edad>-<cuerpo>, cabeza-<edad>-<sexo>-<cara>, barba-<edad>-<cara>-<barba>, pelo-<pelo>-atras, anteojos y
adelante-<edad>-<pelo>[-<cuerpo>] (qué parte del pelo queda por delante). Los pelos y los anteojos salen sobre la figura joven:
la pantalla los achica y los corre con la cabeza.
"""
import json, math, sys
from pathlib import Path
import numpy as np
import escena_del_personaje as E   # el taller del personaje (crear-01/taller/escena.py)
import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector
import gente, salon as S, taller
from patio import VISTAS
from piezas_del_patio import lugar_del_entrenador
from cabeza import BARBAS, CARAS
from cuerpo import CUERPOS
from pelos import LARGOS, PELOS

EDADES = ('joven', 'adulto', 'mayor')   # un chico no entrena a nadie
DE_ENTRENADOR = dict(largo=True, manos='planilla')
ANCHO = 300                              # la foto de la persona; en el patio se ve a menos de la mitad
GIRO = .18                               # mira apenas hacia las mesas
CAJA = ((-.78, .78), (-.5, .5), (-.05, 2.3))   # el lugar que ocupa cualquiera de las personas, alrededor de sus pies, en metros


def revelado(crudo=False):
    s = bpy.context.scene; s.view_settings.look = 'None'; s.view_settings.view_transform = 'Raw' if crudo else 'Khronos PBR Neutral'; s.view_settings.exposure = 0
    s.cycles.max_bounces = 0 if crudo else 6; s.cycles.use_denoising = not crudo


def recuadro(objetos, aire=.01):
    """Se revela solo donde está la pieza: el resto de la foto queda vacío y tarda menos."""
    bpy.context.view_layer.update(); s = bpy.context.scene; r = s.render; r.use_border = True; r.use_crop_to_border = False
    P = [world_to_camera_view(s, s.camera, o.matrix_world @ Vector(c)) for o in objetos for c in o.bound_box]
    r.border_min_x, r.border_max_x = max(0, min(q.x for q in P) - aire), min(1, max(q.x for q in P) + aire)
    r.border_min_y, r.border_max_y = max(0, min(q.y for q in P) - aire), min(1, max(q.y for q in P) + aire)


E.revelado, E.encuadrar = revelado, recuadro


def encuadrar_la_persona(v, pies):
    """La cámara del patio, sin moverse, cerrada sobre el lugar del entrenador. Devuelve la foto (ancho y alto) y en qué parte del patio cae."""
    camara_ = S.camara_que_lo_encuadra(v, v['frente'], lejos=2.8); bpy.context.view_layer.update(); c = camara_.data; r = v['razon']
    medio = math.tan(c.angle_x / 2); mx, my = c.shift_x * 2 * medio, c.shift_y * 2 * medio   # con el encaje horizontal, el corrimiento se mide en anchos de imagen
    inversa = camara_.matrix_world.inverted(); q = [inversa @ Vector((pies[0] + x, pies[1] + y, z)) for x in CAJA[0] for y in CAJA[1] for z in CAJA[2]]
    tx = [p.x / -p.z for p in q]; ty = [p.y / -p.z for p in q]; x0, x1, y0, y1 = min(tx), max(tx), min(ty), max(ty)
    alto = round(ANCHO * (y1 - y0) / (x1 - x0)); m2 = (x1 - x0) / 2
    c.angle_x = 2 * math.atan(m2); c.shift_x = (x0 + x1) / 2 / (2 * m2); c.shift_y = (y0 + y1) / 2 / (2 * m2)
    parte = [(x0 - (mx - medio)) / (2 * medio), ((my + medio / r) - y1) / (2 * medio / r), (x1 - x0) / (2 * medio), (y1 - y0) / (2 * medio / r)]
    return (ANCHO, alto), [round(n, 5) for n in parte]


def armar(vista, **como):
    """La persona parada en su lugar del patio, con la luz y la cámara del patio."""
    v = VISTAS[vista]; partes = E.persona(**como); s = bpy.context.scene
    for o in [o for o in s.objects if o.type in ('CAMERA', 'LIGHT')]: bpy.data.objects.remove(o)
    sueltos = [o for o in s.objects if o.parent is None]; raiz = bpy.data.objects.new('parado', None); s.collection.objects.link(raiz)
    for o in sueltos: o.parent = raiz
    pies = lugar_del_entrenador(v); raiz.location = (*pies, 0); raiz.scale = (gente.ESCALA,) * 3; raiz.rotation_euler = (0, 0, GIRO)
    foto, parte = encuadrar_la_persona(v, pies); S.encender(v, True); E.ANCHO, E.ALTO = foto; revelado()
    return partes, foto, parte


def lista():
    """Cada pieza: cómo es la persona, qué se ve, qué la tapa y qué le hace sombra. Con `None` en la sombra, solo importa la forma."""
    P = {}
    for e in EDADES:
        como = dict(edad=e, **DE_ENTRENADOR)
        for c in CUERPOS: P[f'cuerpo-{e}-{c}'] = (dict(como, cuerpo=c, sexo='f'), 'cuerpo', '', 'cabeza')   # con el mentón más corto: lo que queda adentro de la cabeza sale negro
        for x in 'mf':
            for c in CARAS: P[f'cabeza-{e}-{x}-{c}'] = (dict(como, sexo=x, cara=c, gesto='sonriente'), 'cabeza', '', 'cuerpo')
        for c in CARAS:
            for b in BARBAS: P[f'barba-{e}-{c}-{b}'] = (dict(como, cara=c, gesto='sonriente', con_barba=b), 'barba', 'cabeza', 'cuerpo')
        for p in PELOS:
            if p in LARGOS:
                for c in CUERPOS: P[f'adelante-{e}-{p}-{c}'] = (dict(como, pelo=p, cuerpo=c), 'pelo', 'cuerpo cabeza', None)
            elif e == 'joven': P[f'adelante-{e}-{p}'] = (dict(como, pelo=p), 'pelo', 'cuerpo cabeza', None)
    for p in PELOS: P[f'pelo-{p}-atras'] = (dict(DE_ENTRENADOR, pelo=p), 'pelo', '', 'cuerpo cabeza')
    P['anteojos'] = (dict(DE_ENTRENADOR, anteojos=True), 'anteojos', 'cabeza', 'cuerpo')
    return P


def lugares_de_la_cabeza(vista, carpeta):
    """Cuánto se achica y se corre la cabeza a cada edad respecto de la joven: x' = achica * x + corre."""
    def puntos(edad):
        _, foto, parte = armar(vista, edad=edad, **DE_ENTRENADOR); bpy.context.view_layer.update(); s = bpy.context.scene
        c = next(o for o in s.objects if o.name.split('.')[0] == 'Cabeza')
        q = [world_to_camera_view(s, s.camera, c.matrix_world @ Vector((x, y, z))) for x in (-.4, 0, .4) for y in (-.35, 0, .3) for z in (-.3, .1, .45)]
        return np.array([(k.x * foto[0], (1 - k.y) * foto[1]) for k in q]), foto, parte
    joven, foto, parte = puntos('joven'); cabeza = {}
    for e in EDADES[1:]:
        a = puntos(e)[0]; m, n = joven.mean(0), a.mean(0); k = float(((joven - m) * (a - n)).sum() / ((joven - m) ** 2).sum())
        cabeza[e] = [round(k, 5), *(round(float(x), 2) for x in n - k * m)]
    (carpeta / 'lugares.json').write_text(json.dumps(dict(foto=foto, parte=parte, cabeza=cabeza)))


def sacar_las_piezas(vista, muestras, pedidas=None):
    carpeta = Path(f'entrenador-{vista}'); carpeta.mkdir(exist_ok=True); P = lista(); antes = None
    if not (carpeta / 'lugares.json').exists(): lugares_de_la_cabeza(vista, carpeta)
    for n in pedidas or P:
        como, ver, tapan, sombra = P[n]; solo_forma = sombra is None
        if (carpeta / (f'{n}.png' if solo_forma or n == 'anteojos' else f'{n}-clases.png')).exists(): continue
        if como != antes: partes, _, _ = armar(vista, **como); antes = como
        juntar = lambda cuales: [o for c in cuales.split() for o in partes[c]]
        if solo_forma: revelado(True); E.silueta(carpeta / n, juntar(ver), juntar(tapan)); recuadro(juntar(ver)); E.foto(carpeta / f'{n}.png', muestras); revelado()
        else: E.pieza(carpeta / n, juntar(ver), juntar(tapan), juntar(sombra), muestras=muestras, clases=n != 'anteojos')
        print('lista', n, flush=True)


if __name__ == '__main__':
    vista, muestras = sys.argv[1], int(sys.argv[2]); taller.limpiar(); gente.preparar(); E.ESCENA = bpy.context.scene   # los dos talleres guardan la escena: hay que darles la nueva
    sacar_las_piezas(vista, muestras, sys.argv[3].split(',') if len(sys.argv) > 3 else None)
