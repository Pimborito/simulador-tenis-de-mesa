"""Lo que comparten las piezas (la habitación y la oficina) al pasar sus fotos al juego: recortar lo que cambia, las máscaras de lo que pinta la página, los contornos y las zonas que se tocan."""
import json
from pathlib import Path
import cv2, numpy as np
from PIL import Image
from contorno import caja_de, contorno_de

GRIS = 214   # el gris con que sale lo que después pinta la página
poner = lambda a, c, al: a * (1 - al[..., None]) + c * al[..., None]
imagen = lambda a: Image.fromarray(a.astype(np.uint8))


class Fotos:
    """Las fotos de una vista (`D`, lo que sacó el taller) que van a `S`, la carpeta de imágenes de la pantalla."""

    def __init__(self, D, S, vista):
        self.D, self.S, self.vista = Path(D), Path(S), vista; self.S.mkdir(parents=True, exist_ok=True); self.L = json.loads((self.D / 'lugares.json').read_text()); self.W, self.H = self.L['foto']; self.X, self.Y, self.CW, self.CH = self.L['compuesto']; self.u = self.CW / (393 if vista == 'celular' else 1366); self.parches = {}   # `u`: un punto de la pantalla

    def A(self, n): return np.asarray(Image.open(self.D / f'{n}.png').convert('RGBA')).astype(np.float32)

    def al(self, n): return np.asarray(Image.open(self.D / f'{n}.png').convert('RGBA'))[..., 3]

    def vineta(self):
        """Cuánto se oscurece cada punto, lejos del centro de lo que se compone."""
        yy, xx = np.mgrid[0:self.H, 0:self.W].astype(np.float32); return np.clip(np.hypot(((xx - self.X) / self.CW - .5) * 1.25, ((yy - self.Y) / self.CH - .52) * 1.15) - .42, 0, .5) * .85

    def oscurecer(self, a, o): return np.clip(poner(a, np.array((28, 10, 5), np.float32), o), 0, 255)

    def con_la_sombra(self, co, so):
        """El cuarto `co` con la sombra que le hace la persona (`so`): se apaga antes del borde de su recuadro."""
        u = self.u; razon = np.where(so[..., 3:] > 200, np.clip((so[..., :3] + 2) / (co[..., :3] + 2), 0, 1.02), 1).astype(np.float32); razon = cv2.GaussianBlur(razon, (0, 0), .27 * u); llega = cv2.GaussianBlur(cv2.erode((so[..., 3] > 200).astype(np.float32), np.ones((3, 3)), iterations=int(17 * u)), (0, 0), 6 * u)[..., None]
        return co[..., :3] * (1 + (razon - 1) * llega)

    def parche(self, n, a, caja, borde=5, cerca=None):
        x, y, x2, y2 = caja; al = np.zeros((y2 - y, x2 - x), np.float32); al[borde:-borde, borde:-borde] = 255; al = cv2.GaussianBlur(al, (0, 0), borde * .45); al = al if cerca is None else al * np.clip(1.25 - cv2.distanceTransform((~cerca[y:y2, x:x2]).astype(np.uint8), cv2.DIST_L2, 5) / (9 * self.u), 0, 1); imagen(np.dstack([a[y:y2, x:x2], al])).save(self.S / f'{n}.webp', quality=88, method=6); self.parches[n] = [x, y, x2 - x, y2 - y]

    def distinto(self, a, co, minimo=7):
        d = np.abs(a[..., :3] - co[..., :3]).max(-1) * (a[..., 3] > 200); return cv2.morphologyEx((cv2.GaussianBlur(d, (0, 0), self.u * .5) > minimo).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3)))

    def entera(self, q, co): return np.where(cv2.erode((q[..., 3] > 200).astype(np.uint8), np.ones((7, 7)))[..., None] > 0, q, co)   # afuera de su recuadro sigue el cuarto vacío

    def lo_que_cambia(self, n, q, co, terminar, minimo=7, aire=8):
        """El parche con lo que `q` tiene distinto del cuarto `co`."""
        z = np.argwhere(self.distinto(q, co, minimo)); (y, x), (y2, x2) = z.min(0), z.max(0); self.parche(n, terminar(self.entera(q, co)), (int(x) - aire, int(y) - aire, int(x2) + aire, int(y2) + aire))

    def mascara(self, n, m):
        z = np.argwhere(m > .02); (y, x), (y2, x2) = z.min(0), z.max(0) + 1; imagen(np.dstack([np.full((y2 - y, x2 - x, 3), 255.), m[y:y2, x:x2] * 255])).save(self.S / f'{n}.webp', quality=90, method=6); self.parches[n] = [int(x), int(y), int(x2 - x), int(y2 - y)]

    def gris_de(self, n):
        """Dónde está una superficie que sale en gris y después pinta la página: de 0 a 1."""
        q = self.A(n); return q[..., 0] / 255 * (q[..., 3] / 255)

    def contorno(self, n): return contorno_de(self.al(n), self.u)

    def caja(self, n, aire): return caja_de(self.al(n), aire * self.u)

    def en(self, q): return [round(float(q[0]) / self.W, 4), round(float(q[1]) / self.H, 4), round(float(q[2]) / self.W, 4), round(float(q[3]) / self.H, 4)]


UN_DEDO = .13   # lo que mide de ancho una zona tocable en una foto parada, para llegar a 40 px en el teléfono más chico


def zona_del_retrato(zona, parada, vecina=None):
    """El portarretratos es angosto: en la foto parada su zona se ensancha hasta lo de un dedo, sin meterse en la de `vecina`, la cosa que tiene a la izquierda."""
    if not parada: return zona
    x, y, ancho, alto = zona; nuevo = max(ancho, UN_DEDO)
    return [round(max(x - (nuevo - ancho) / 2, vecina[0] + vecina[2] if vecina else 0), 4), y, round(nuevo, 4), alto]


def sumar_retrato(f, medida, vecina=None):
    """El contorno y la zona del portarretratos, y las puntas de su foto, en las medidas de una vista. `vecina` es el nombre de la cosa que queda a su izquierda."""
    medida['puntas']['retrato'] = json.loads((f.D / 'retrato.json').read_text()); medida['contornos']['retrato'] = f.contorno('borde-retrato')
    medida['zonas']['retrato'] = zona_del_retrato(f.en(f.caja('borde-retrato', 8)), f.H > f.W, medida['zonas'].get(vecina))


def escribir_medidas(donde, medidas):
    donde.write_text('// Dónde cae cada cosa en las fotos de la pieza, en sus puntos (`zonas`, de 0 a 1), los contornos y las zonas que se tocan. Lo escribe taller/a_la_pagina.py.\nexport const MEDIDAS = ' + json.dumps(medidas, separators=(',', ':'), default=lambda v: v.item()) + ';\n')
