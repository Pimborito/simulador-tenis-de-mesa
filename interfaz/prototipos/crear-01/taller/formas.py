"""Las formas con que se modela: colores, objetos, tornos (aros apilados), tubos (un aro que recorre una curva), bolas y volúmenes fundidos."""
import math, random
from math import cos, exp, pi, sin, sqrt, radians as rad
import bpy  # tiene que ir antes que bmesh
import bmesh, numpy as np
from mathutils import Euler, Matrix, Vector as V

bpy.ops.wm.read_factory_settings(use_empty=True)
ESCENA = bpy.context.scene

# Cuánto cambia el cuerpo con la edad. `cabeza`: su tamaño; `alto` y `ancho`: los del cuerpo; `panza`: cuánto se suma a la cintura; `mandibula`: cuánto baja y se marca; `ojos`, `cejas` y `nariz`: su tamaño.
EDADES = dict(
    chico=dict(cabeza=.95, alto=.74, ancho=.80, panza=0, mandibula=-.05, ojos=1.10, cejas=.80, nariz=.85),
    joven=dict(cabeza=1, alto=1, ancho=1, panza=0, mandibula=0, ojos=1, cejas=1, nariz=1),
    adulto=dict(cabeza=.90, alto=1.13, ancho=1.04, panza=.12, mandibula=.07, ojos=.90, cejas=1.20, nariz=1.28),
    marcado=dict(cabeza=.80, alto=1.22, ancho=1.06, panza=.12, mandibula=.09, ojos=.86, cejas=1.20, nariz=1.36),
    mayor=dict(cabeza=.91, alto=1.07, ancho=1.05, panza=.55, mandibula=.08, ojos=.84, cejas=1.25, nariz=1.42),
)
# Los que cambian con la persona van por nombre; en las piezas, la remera y el vivo salen en gris y la página los pinta.
TINTES = dict(piel='dc9562', oreja='b86e40', remera='8c8c8c', vivo='8c8c8c', pelo='6a3420', ceja='351a10', casquete='6a3420', marfil='fff1d9', ojo='2d1c22', brillo='fff3e0', pestania='351b1a', boca='783322', short='162542', suela='ece6d8', calzado='fff9ef',
              mango='245265', taco='e2b078', madera='e5b06e', cuello_de_madera='d59b61', goma_roja='c32229', goma_negra='24202a', gomita='ffb735', gomita_rosa='ed5360', gomita_naranja='ed9853', vincha='ffedce', marco='172539')
SATINADOS = {'remera', 'vivo', 'short', 'marfil'}
_materiales, _bolas = {}, {}
_padre = [None]


def rgb(codigo): return tuple((int(codigo[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4))


def material(nombre):
    if nombre not in _materiales:
        m = _materiales[nombre] = bpy.data.materials.new(nombre); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']; c = rgb(TINTES[nombre]) + (1,); m.diffuse_color = c
        p.inputs['Base Color'].default_value = c; p.inputs['Roughness'].default_value = .58
        if nombre in SATINADOS: p.inputs['Sheen Weight'].default_value = .2
    return _materiales[nombre]


def limpiar():
    for o in list(ESCENA.objects): bpy.data.objects.remove(o, do_unlink=True)
    _padre[0] = None


class dentro_de:
    """Lo que se modela adentro del `with` cuelga de este objeto."""
    def __init__(self, objeto): self.objeto = objeto
    def __enter__(self): self.antes, _padre[0] = _padre[0], self.objeto; return self.objeto
    def __exit__(self, *_): _padre[0] = self.antes


def objeto(nombre, datos, lugar=(0, 0, 0), giro=None):
    o = bpy.data.objects.new(nombre, datos); ESCENA.collection.objects.link(o); o.parent = _padre[0]; o.location = lugar
    if giro is not None:
        if isinstance(giro, tuple): o.rotation_euler = giro
        else: o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = giro
    return o


def malla(nombre, puntos, caras, tinte, suave=True):
    d = bpy.data.meshes.new(nombre); d.from_pydata(puntos, [], caras); d.update(); d.materials.append(material(tinte))
    if suave: d.polygons.foreach_set('use_smooth', [True] * len(d.polygons))
    return d


def suavizar(o, pasos=1):
    if pasos: m = o.modifiers.new('Superficie', 'SUBSURF'); m.levels = m.render_levels = pasos
    return o


def aros(nombre, filas, tinte, pasos=1):
    n = len(filas[0]); C = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(filas) - 1) for j in range(n)]
    C += [tuple(range(n))[::-1], tuple(range((len(filas) - 1) * n, len(filas) * n))]
    return suavizar(objeto(nombre, malla(nombre, [p for f in filas for p in f], C, tinte)), pasos)


def potencia(x, p): return math.copysign(abs(x) ** p, x)


def torno(nombre, perfil, tinte, p=1, pasos=1, n=24, deformar=None):
    """Aros apilados: cada uno (alto, medio ancho, medio fondo, corrido hacia atrás). `p` menor que 1 los vuelve más cuadrados."""
    filas = []
    for z, rx, ry, *corrido in perfil:
        fila = []
        for j in range(n): a = 2 * pi * j / n; q = V((rx * potencia(cos(a), p), (corrido[0] if corrido else 0) + ry * potencia(sin(a), p), z)); fila.append(deformar(q, a) if deformar else q)
        filas.append(fila)
    return aros(nombre, filas, tinte, pasos)


def tubo(nombre, puntos, radios, tinte, normal=(0, -1, 0), n=12, pasos=2, estrias=0):
    puntos = list(map(V, puntos)); u = V(normal); filas = []
    for i, p in enumerate(puntos):
        t = (puntos[min(i + 1, len(puntos) - 1)] - puntos[max(i - 1, 0)]).normalized()
        if abs(t.dot(u)) > .97: u = t.orthogonal().normalized()
        v = t.cross(u).normalized(); u = v.cross(t).normalized(); alto, ancho = radios[i] if isinstance(radios[i], tuple) else (radios[i],) * 2
        filas.append([p + (u * alto * cos(a) + v * ancho * sin(a)) * (1 + estrias * cos(5 * a + .6 * i)) for a in (2 * pi * j / n for j in range(n))])
    return aros(nombre, filas, tinte, pasos)


def linea(puntos, r, tinte, nombre='Costura'): return tubo(nombre, puntos, [r] * len(puntos), tinte, n=8, pasos=1)


def bola(lugar, r, tinte, giro=None, nombre='Detalle', n=16):
    if (n, tinte) not in _bolas:
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=n // 2, radius=1); d = _bolas[n, tinte] = bpy.data.meshes.new(nombre); bm.to_mesh(d); bm.free(); d.materials.append(material(tinte)); d.polygons.foreach_set('use_smooth', [True] * len(d.polygons))
    o = objeto(nombre, _bolas[n, tinte], lugar, giro); o.scale = r if isinstance(r, tuple) else (r,) * 3; return o


def cilindro(a, z, r0, r1, tinte, n=28, nombre='Cuello'):
    a, z = V(a), V(z); g = (z - a).to_track_quat('Z', 'Y').to_matrix(); return aros(nombre, [[p + g @ V((r * cos(q), r * sin(q), 0)) for q in (2 * pi * j / n for j in range(n))] for p, r in ((a, r0), (z, r1))], tinte, 0)


def fijar(o):
    """Aplica los modificadores."""
    bpy.context.view_layer.update()
    if o.modifiers: d = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = d
    return o


def fundir(nombre, partes, grano, alisar=4):
    """Une varias partes en un solo volumen, sin costuras."""
    bpy.context.view_layer.update(); bm = bmesh.new(); m0 = partes[0].data.materials[0]; hacia = _padre[0].matrix_world.inverted()
    for o in partes: fijar(o); d = o.data.copy(); d.transform(hacia @ o.matrix_world); bm.from_mesh(d); bpy.data.meshes.remove(d); bpy.data.objects.remove(o, do_unlink=True)
    d = bpy.data.meshes.new(nombre); bm.to_mesh(d); bm.free(); d.materials.append(m0); o = objeto(nombre, d); bpy.context.view_layer.objects.active = o; o.select_set(True); d.remesh_voxel_size = grano; d.remesh_voxel_adaptivity = 0; bpy.ops.object.voxel_remesh()
    s = o.modifiers.new('Alisar', 'SMOOTH'); s.factor = .70; s.iterations = alisar; o.modifiers.new('Aligerar', 'DECIMATE').ratio = .23
    fijar(o); o.select_set(False); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); return o


def curva(puntos, n):
    """`n` puntos sobre la curva suave que pasa por todos."""
    P = [V(p) for p in puntos]; Q = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]; salida = []
    for i in range(n):
        t = i / (n - 1) * (len(P) - 1); k = min(int(t), len(P) - 2); t -= k; a, b, c, d = Q[k:k + 4]; salida.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return salida


def rumbo(P, i): return (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
