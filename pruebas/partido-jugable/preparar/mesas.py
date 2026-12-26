"""Saca de las fotos de la portada lo que está apoyado en la mesa y de la foto del placard la paleta. Uso: python3 preparar/mesas.py (desde esta carpeta)."""
import cv2, numpy as np
from PIL import Image
P = '../../interfaz/prototipos/'
rs = np.random.default_rng(3)

def limpiar(im, x0, y0, x1, y1):
    """Rellena un recuadro del paño con lo que tiene a los costados, fila por fila."""
    izq, der = im[y0:y1, x0 - 12:x0].mean(1), im[y0:y1, x1:x1 + 12].mean(1); t = np.linspace(0, 1, x1 - x0).reshape(1, -1, 1)
    im[y0:y1, x0:x1] = izq[:, None] * (1 - t) + der[:, None] * t + rs.normal(0, .6, (y1 - y0, x1 - x0, 3))

def sin_tanteador(im, x0, y0, x1, y1, borde):
    """Tapa el tanteador con el mismo pedazo del otro lado de la mesa dado vuelta. Afuera de la mesa los colores no son los mismos: ahí se estira lo que hay a la derecha."""
    h, w, _ = im.shape; tapa = im[:, ::-1].copy(); (ax, ay), (bx, by) = borde; yy, xx = np.mgrid[0:h, 0:w]
    afuera = xx > ax + (yy - ay) * (bx - ax) / (by - ay); fila = im[:, x1 + 40:x1 + 70].mean(1, keepdims=True); tapa[afuera] = np.broadcast_to(fila, im.shape)[afuera]
    m = np.zeros((h, w)); m[y0:y1, x0:x1] = 1; m = cv2.GaussianBlur(m, (0, 0), 4)[..., None]; im[:] = im * (1 - m) + tapa * m

def mesa(vista, cosas, medida, tanteador):
    im = np.array(Image.open(f'{P}portada-01/imagenes/torneo-{vista}.webp').convert('RGB')).astype(float)
    for c in cosas: limpiar(im, *c)
    sin_tanteador(im, *tanteador)
    Image.fromarray(np.clip(im, 0, 255).astype('uint8')).resize(medida, Image.LANCZOS).save(f'imagenes/torneo-{vista}.webp', quality=86)

mesa('pc', [(653, 400, 1041, 538), (1366, 416, 1508, 538), (1030, 743, 1193, 908), (1625, 743, 2000, 933)], (1920, 1080), (1640, 340, 2190, 547, ((1962, 291), (2183, 569))))
mesa('celular', [(318, 770, 590, 890), (530, 895, 616, 975)], (1290, 2400), (720, 785, 1096, 1000, ((1036, 538), (1119, 1027))))

a = np.array(Image.open(P + 'placard-01/imagenes/paleta.webp')); n, l, st, _ = cv2.connectedComponentsWithStats((a[..., 3] > 30).astype('uint8')); a[l != 1 + np.argmax(st[1:, 4])] = 0
o = Image.fromarray(a); o = o.crop(o.getbbox()); o.resize((round(o.width * .8), round(o.height * .8)), Image.LANCZOS).save('imagenes/paleta-roja.webp', quality=90)
b = np.array(o).astype(float); r, g, z = b[..., 0], b[..., 1], b[..., 2]; goma = ((r > 95) & (g < r * .36) & (z < r * .42)).astype('uint8'); goma[548:] = 0
goma = cv2.GaussianBlur(cv2.morphologyEx(goma, cv2.MORPH_CLOSE, np.ones((9, 9))).astype(float), (0, 0), 1.2)[..., None]; gris = (r * .2 + 6)[..., None] * np.array([.92, .97, 1.08]); letras = ((r + g + z) / 3 > 120)[..., None] & (goma > .5)
b[..., :3] = np.where(letras, b[..., :3] * .8, b[..., :3] * (1 - goma) + gris * goma); o = Image.fromarray(np.clip(b, 0, 255).astype('uint8'), 'RGBA'); o.resize((round(o.width * .8), round(o.height * .8)), Image.LANCZOS).save('imagenes/paleta-negra.webp', quality=90)
