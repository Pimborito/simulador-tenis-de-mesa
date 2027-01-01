"""Lo que comparten las piezas del salón: los colores, los planos con textura, las luces que se ven y las pelotas."""
import math
import numpy as np
from taller import *
from escena import nodo_madera
from paleta import pelota

CLARO, MEDIO = (0x80512f, 0xb27c4e, 0xcd9d6e), (0x5c361f, 0x85552f, 0xa0714a)
BORDO, MOSTAZA, PETROLEO, CREMA = 0x7a1f3d, 0xe0a43c, 0x2b5a6b, 0xf3e7cd
ALTO = 3.0
_balon = []   # la única pelota de la que se copian las demás

def plano(nombre, m, x0, x1, y0, y1, z=0, escala=1.0):
    """Un rectángulo horizontal con la textura repetida: `escala`, cuántos metros cubre la imagen."""
    v = [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)]; uv = [(x / escala, y / escala) for x, y, _ in v]
    return objeto(nombre, v, [(0, 1, 2, 3)], m, uv, suave=False)


def luz_propia(nombre, color, fuerza):
    m = mat(nombre, 0x101010, .4); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = lin(color); b.inputs['Emission Strength'].default_value = fuerza; return m


def bola(x, y, z, r=.075):
    """Las pelotas son copias de una sola, así el archivo no crece."""
    if not _balon:
        pelota((0, 0, -50), 1.0); _balon.append(bpy.context.object)
    o = bpy.data.objects.new('bola', _balon[0].data); o.location = (x, y, z); o.scale = (r,) * 3; o.rotation_euler = (x * 3, y * 2, x + y); bpy.context.scene.collection.objects.link(o)
