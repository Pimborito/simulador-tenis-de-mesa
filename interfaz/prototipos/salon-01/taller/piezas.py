"""El salón por piezas: cada cosa se arma aparte y se dibuja sola, transparente y con su sombra, para ponerla encima del local.

    Pieza(hacer, frente, sobre=None, capa=1)   `hacer()` la construye; `frente`: el y de su borde de adelante (lo de más atrás
                                               se pone primero); `sobre`: la pieza que la puede tapar (quien está detrás de un mueble)
    construir(catalogo, nombres)               → {nombre: sus objetos}
    recorte(camara, objetos, ancho, alto)      el rectángulo de la imagen donde caen la pieza y su sombra
    dibujar(...)                               una imagen por pieza; devuelve dónde va cada una
"""
import time
from dataclasses import dataclass
from typing import Callable, Optional
import bpy
from bpy_extras.object_utils import world_to_camera_view   # recién después de bpy, que lo trae el taller
from mathutils import Vector
from taller import sacar

MARGEN_DE_SOMBRA = .6   # metros alrededor de la pieza donde puede caer su sombra


@dataclass
class Pieza:
    hacer: Callable
    frente: float = 0.0
    sobre: Optional[str] = None
    capa: int = 1          # 0: el piso de afuera, que va debajo de todo lo demás


def _de_molde(o): return o.location.z < -40   # la pelota de la que se copian las demás


def construir(catalogo, nombres):
    objetos = {}
    for nombre in nombres:
        antes = set(bpy.context.scene.objects); inicio = time.time(); catalogo[nombre].hacer()
        print(f'armada {nombre} en {time.time() - inicio:.1f} s', flush=True)
        objetos[nombre] = [o for o in bpy.context.scene.objects if o not in antes and not _de_molde(o)]
    for o in bpy.context.scene.objects:
        if _de_molde(o): o.hide_render = True
    return objetos


def mostrar(objetos, visibles, que_reciben_sombra=()):
    """Deja a la vista solo las piezas pedidas; las que reciben sombra no se dibujan, solo lo que la pieza les hace."""
    for nombre, lista in objetos.items():
        for o in lista:
            o.hide_render = nombre not in visibles and nombre not in que_reciben_sombra
            o.is_shadow_catcher = nombre in que_reciben_sombra


def recorte(camara, objetos, ancho, alto):
    bpy.context.view_layer.update(); xs, ys = [], []
    for o in objetos:
        if o.type not in ('MESH', 'CURVE'): continue
        for esquina in o.bound_box:
            p = o.matrix_world @ Vector(esquina)
            for q in (p, Vector((p.x - MARGEN_DE_SOMBRA, p.y - MARGEN_DE_SOMBRA, 0)), Vector((p.x + MARGEN_DE_SOMBRA, p.y + MARGEN_DE_SOMBRA, 0))):
                c = world_to_camera_view(bpy.context.scene, camara, q); xs.append(c.x * ancho); ys.append((1 - c.y) * alto)
    return [max(0, int(min(xs)) - 2), max(0, int(min(ys)) - 2), min(ancho, int(max(xs)) + 3), min(alto, int(max(ys)) + 3)]


def dibujar(catalogo, objetos, camara, vista, nombres, fondo, ancho, alto, muestras):
    """Cada pieza sola sobre `fondo` (que solo recibe sombras). Devuelve {nombre: dónde va su imagen y qué la ordena}."""
    render = bpy.context.scene.render; donde = {}
    for nombre in nombres:
        p = catalogo[nombre]; mostrar(objetos, {nombre}, {fondo, p.sobre} - {None})
        x0, y0, x1, y1 = recorte(camara, objetos[nombre], ancho, alto)
        render.use_border = render.use_crop_to_border = True
        render.border_min_x, render.border_max_x = (x0 + .5) / ancho, (x1 + .5) / ancho
        render.border_min_y, render.border_max_y = (alto - y1 + .5) / alto, (alto - y0 + .5) / alto
        archivo = f'p-{vista}-{nombre}.png'; inicio = time.time(); sacar(archivo, ancho, alto, muestras)
        print(f'dibujada {nombre} en {time.time() - inicio:.1f} s', flush=True)
        donde[nombre] = dict(archivo=archivo, x=x0, y=y0, frente=p.frente, capa=p.capa, sobre=p.sobre)
    render.use_border = False
    return donde
