"""Pone el cuarto sobre su fondo y dibuja los bordes: claro en lo que se toca, dorado en lo que tiene algo pendiente. python3 componer.py <vista> <pendiente,pendiente>"""
import sys, numpy as np, cv2
from PIL import Image, ImageChops, ImageDraw, ImageFilter
def fondo(w,h):
    c=Image.new('RGB',(w//8,h//8),'#1c0a05'); ImageDraw.Draw(c).ellipse([-w//40,h//8*.12,w//8+w//40,h//8*.92],fill='#6a3218'); return c.filter(ImageFilter.GaussianBlur(w//60)).resize((w,h),Image.BICUBIC)
v, pend = sys.argv[1], sys.argv[2].split(',')
c = Image.open(f'c-{v}.png').convert('RGBA'); w, h = c.size; baja = 0; c = ImageChops.offset(c, 0, baja); f = fondo(w, h); f.paste(c, (0, 0), c); a = np.asarray(f).astype(np.float32)
Y, X = np.mgrid[0:h, 0:w]; o = np.clip(np.hypot((X / w - .5) * 1.25, (Y / h - .52) * 1.15) - .42, 0, 1) * .85; a = a * (1 - o[..., None]) + np.array((28, 10, 5), np.float32) * o[..., None]   # las esquinas, apenas más oscuras
u = (w / 1366 if v == 'pc' else w / 393)   # un píxel de pantalla
def la_parte_grande(m):
    """Lo que asoma suelto del placard por debajo del escritorio no lleva borde."""
    _, e, d, _ = cv2.connectedComponentsWithStats((m > 20).astype(np.uint8)); return np.where(e == 1 + d[1:, 4].argmax(), m, 0).astype(np.uint8)
def capa(a, alfa, color): return a * (1 - alfa[..., None]) + np.array(color, np.float32) * alfa[..., None]
for n in ('placard', 'album', 'laptop', 'cuaderno', 'lata', 'celular'):
    m = np.asarray(ImageChops.offset(Image.open(f'b-{v}-{n}.png').convert('RGBA'), 0, baja))[..., 3]; m = la_parte_grande(m) if n == 'placard' else m; E = 3; g = cv2.GaussianBlur(cv2.resize(m, (w * E, h * E), interpolation=cv2.INTER_CUBIC), (0, 0), E * .55); d = cv2.distanceTransform((g < 128).astype(np.uint8), cv2.DIST_L2, 5) / E; d = cv2.resize(d, (w, h), interpolation=cv2.INTER_AREA)
    p = n in pend; r = (2.6 if p else 1.9) * u; afuera = np.clip(1 - m.astype(np.float32) / 255, 0, 1)
    if p: a = capa(a, np.exp(-(d / (9 * u)) ** 2) * .75 * afuera, (255, 170, 40))
    else: a = capa(a, np.exp(-(d / (3.6 * u)) ** 2) * .45 * afuera, (30, 10, 4))
    a = capa(a, np.clip(r + .5 - d, 0, 1) * afuera, (255, 190, 50) if p else (255, 246, 224))
Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(f'f-{v}.png')
