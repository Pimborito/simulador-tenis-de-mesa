"""Limpia el grano de la luz calculada y la guarda como imagen: sitio/datos/luz.webp, con su tope en club.json."""

import json
import cv2
import numpy as np
from rutas import SITIO, TRABAJO

z = np.load(TRABAJO / "luz.npz")
L, hay = z["luz"].astype(np.float32), z["hay"].astype(np.float32)
L = np.minimum(L, np.percentile(L[hay > 0], 99.9))
for s in (1.6, 1.2):  # solo se promedia con lo que tiene luz calculada: no se mezclan islas con el vacío
    w = cv2.GaussianBlur(hay, (0, 0), s)
    L = cv2.GaussianBlur(L * hay[..., None], (0, 0), s) / np.maximum(w, 1e-4)[..., None]
    L *= (hay > 0)[..., None]
lleno, m = L.copy(), hay.copy()
for _ in range(10):  # se extiende hacia afuera de cada isla para que el borde no tome negro
    k = np.ones((3, 3), np.float32)
    n = cv2.filter2D(m, -1, k, borderType=cv2.BORDER_CONSTANT)
    v = cv2.filter2D(lleno * m[..., None], -1, k, borderType=cv2.BORDER_CONSTANT) / np.maximum(n, 1)[..., None]
    f = (m == 0) & (n > 0)
    lleno[f] = v[f]
    m[f] = 1
tope = float(lleno.max())
c = lleno / tope
c = np.where(c <= 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - 0.055)
im = (np.flipud(c)[..., ::-1] * 255).round().clip(0, 255).astype(np.uint8)
cv2.imwrite(str(SITIO / "datos/luz.webp"), im, [cv2.IMWRITE_WEBP_QUALITY, 93])
j = json.load(open(SITIO / "datos/club.json"))
j["luz"] = tope
json.dump(j, open(SITIO / "datos/club.json", "w"), separators=(",", ":"))
print("tope", round(tope, 3), "media", L[hay > 0].mean(0).round(3), "ocupado", hay.mean().round(3))
