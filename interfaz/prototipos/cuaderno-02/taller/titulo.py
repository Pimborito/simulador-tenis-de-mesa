"""Saca de la libreta aprobada el "Mi semana" dibujado a mano, sin el papel de atrás, para ponerlo en la página izquierda. Uso: python3 titulo.py"""
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

AQUI = Path(__file__).resolve().parent
f = np.array(Image.open(AQUI.parent.parent / 'semana-13/interfaz/inicio/libreta.webp').convert('RGB')).astype(np.float32)[172:311, 208:788]
papel = np.median(f[4:20, 20:300].reshape(-1, 3), 0); r, g, b = f[..., 0], f[..., 1], f[..., 2]
alfa = np.clip(np.maximum((176 - r) / 90, (g - r - 2) / 60), 0, 1)  # la tinta oscura y la raya verde
color = np.clip((f - papel * (1 - alfa[..., None])) / np.maximum(alfa[..., None], .05), 0, 255)
Image.fromarray(np.dstack([color, alfa * 255]).astype(np.uint8), 'RGBA').save(AQUI.parent / 'imagenes/mi-semana.webp', quality=92, method=6)
