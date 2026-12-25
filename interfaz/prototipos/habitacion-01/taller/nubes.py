"""Tres nubes con volumen para el cielo de la ventana: python3 nubes.py <carpeta> (deja nube-1..3.webp)"""
import sys
import numpy as np, cv2
from PIL import Image
for n, (sem, w, h, k) in enumerate(((3, 520, 200, 46), (8, 420, 150, 34), (21, 340, 130, 26)), 1):
    rs = np.random.RandomState(sem); Y, X = np.mgrid[0:h, 0:w].astype(np.float32); alto = np.full((h, w), -1e3, np.float32); base = h * .74
    for i in range(k):
        t = rs.uniform(-1, 1); lomo = (1 - abs(t) ** 1.7) * (.75 + .25 * np.sin(t * 5 + sem)); r = h * (.09 + .17 * lomo * rs.uniform(.6, 1)); cx = w / 2 + t * (w / 2 - h * .30); cy = base - r * .55 - h * .24 * lomo * rs.uniform(0, 1); d2 = r * r - (X - cx) ** 2 - (Y - cy) ** 2; alto = np.maximum(alto, np.where(d2 > 0, np.sqrt(np.maximum(d2, 0)) + rs.uniform(0, h * .05), -1e3))
    m = (alto > -500).astype(np.float32); z = cv2.GaussianBlur(np.where(m > 0, alto, 0).astype(np.float32), (0, 0), 3); gx, gy = cv2.Sobel(z, cv2.CV_32F, 1, 0, ksize=5) / 40, cv2.Sobel(z, cv2.CV_32F, 0, 1, ksize=5) / 40
    luz = np.clip(.80 - .16 * gx * -1 * .6 + .22 * np.clip(gy, -1.5, 1.5) + .10, .0, 1); luz = np.clip(luz - .30 * np.clip((Y - base + h * .16) / (h * .3), 0, 1), 0, 1); luz = cv2.GaussianBlur(luz.astype(np.float32), (0, 0), 2.5)
    c = np.array((178, 203, 224)) * (1 - luz[..., None]) + np.array((255, 253, 247)) * luz[..., None]; suelo = np.clip((base + h * .05 - Y) / (h * .10), 0, 1); a = cv2.GaussianBlur((m * suelo).astype(np.float32), (0, 0), 3.2)
    Image.fromarray(np.dstack([c, np.clip(a * 255 * .97, 0, 255)]).astype(np.uint8), 'RGBA').save(f'{sys.argv[1]}/nube-{n}.webp', quality=86)
