"""El afiche del equipo sin el escudo de Berazategui, para poner encima el del club que toque: python3 afiche_sin_escudo.py
Rehace la goma y el canto de la paleta que tapaba el escudo. Sale de `afiche-equipos.webp` (GPT), que no se toca."""
from pathlib import Path
import cv2, numpy as np
from PIL import Image

IMAGENES = Path(__file__).parents[3] / 'torneos-01' / 'imagenes'
f = np.array(Image.open(IMAGENES / 'afiche-equipos.webp').convert('RGB')); alto, ancho = f.shape[:2]
AQUI = lambda puntos: np.array([(280 + x / 3, 470 + y / 3) for x, y in puntos], np.float32) # medido sobre un recorte al triple
escudo = np.zeros((alto, ancho), np.uint8)
cv2.fillPoly(escudo, [np.int32(AQUI([(98, 130), (345, 138), (510, 48), (680, 128), (924, 130), (924, 540), (905, 640), (840, 760), (720, 860), (510, 982), (300, 860), (180, 760), (115, 640), (98, 540)]))], 255)
con_sombra = cv2.dilate(escudo, np.ones((3, 3)), iterations=22); con_sombra[:640] = cv2.dilate(escudo, np.ones((3, 3)), iterations=9)[:640]
# el canto de la paleta: la elipse que pasa por lo que se ve
canto = AQUI([(6, 217), (45, 188), (80, 165), (120, 143), (160, 126), (230, 96), (300, 76), (360, 66), (420, 61), (600, 72), (650, 84), (940, 208), (980, 230), (1015, 254)])
x, y = (canto - canto.mean(0)).T / 100; a, b, c, d, e = np.linalg.lstsq(np.stack([x * x, x * y, y * y, x, y], 1), np.ones(len(x)), rcond=None)[0]
Y, X = np.mgrid[0:alto, 0:ancho]; X, Y = [(m - q) / 100 for m, q in zip((X, Y), canto.mean(0))]; F = a * X * X + b * X * Y + c * Y * Y + d * X + e * Y - 1
gx, gy = 2 * a * X + b * Y + d, b * X + 2 * c * Y + e; dentro = -np.sign(a) * F / (np.hypot(gx, gy) + 1e-6) * 100  # píxeles hacia adentro del canto
fondo = cv2.inpaint(f, cv2.dilate(((con_sombra > 0) & (dentro < 6)).astype(np.uint8), np.ones((3, 3))), 5, cv2.INPAINT_TELEA).astype(np.float32)
goma = np.array([31, 31, 32], np.float32) + np.random.default_rng(2).normal(0, 2.2, (alto, ancho, 1)) + np.clip((600 - np.mgrid[0:alto, 0:ancho][0]) / 26, -5, 6)[..., None]
suave = lambda desde, hasta: np.clip((dentro - desde) / (hasta - desde), 0, 1)[..., None]
paleta = fondo * (1 - suave(-3.5, -2.2)) + np.array([24, 22, 26]) * suave(-3.5, -2.2); paleta = paleta * (1 - suave(-1.6, -.6)) + np.array([226, 196, 150]) * suave(-1.6, -.6); paleta = paleta * (1 - suave(1.4, 2.6)) + goma * suave(1.4, 2.6)
m = cv2.GaussianBlur(con_sombra, (0, 0), 3).astype(np.float32)[..., None] / 255; m = np.maximum(m, (escudo > 0)[..., None])
Image.fromarray(np.clip(f * (1 - m) + paleta * m, 0, 255).astype(np.uint8)).save(IMAGENES / 'afiche-equipos-liso.webp', quality=88)
