"""Sigue la pelota en los videos. Va después de paso_2_medir.py y es el último paso con video. Escribe datos/<vista>-pelota.npy: cuadro, x, y."""

import cv2
from comun import *

LADO = 40  # cuánto se busca alrededor de donde tendría que estar, en píxeles


def seguir(cuadros, k, p, fin):
    sale, p, va = [], np.array(p, float), None
    paso = 1 if fin > k else -1
    while k != fin + paso and 0 <= k < len(cuadros):
        q = p if va is None else p + va
        a, b = np.maximum((q - LADO).astype(int), 0)
        h = cv2.cvtColor(cuadros[k][b : b + 2 * LADO, a : a + 2 * LADO], cv2.COLOR_BGR2HSV).astype(int)
        _, _, s, c = cv2.connectedComponentsWithStats(((h[..., 2] > 150) & (h[..., 1] < 75)).astype(np.uint8))
        c = [c[i] + [a, b] for i in range(1, len(s)) if 60 < s[i, 4] < 2500]
        c = min(c, key=lambda x: np.linalg.norm(x - q), default=None)
        if c is None or np.linalg.norm(c - q) > LADO * 0.8:
            p = q  # tapada: sigue de largo
        else:
            va, p = (np.zeros(2) if va is None else c - p), c
            sale.append([k, *c])
        k += paso
    return sale


for v, d in toma.PELOTA.items():
    c, F = cv2.VideoCapture(str(TRABAJO / f"{v}.avi")), []
    while (x := c.read())[0]:
        F.append(x[1])
    puntos = {q[0]: q for k, x, y, a, b in d["semillas"] for fin in (a, b) for q in seguir(F, k, (x, y), fin)}
    np.save(DATOS / f"{v}-pelota.npy", np.array([puntos[k] for k in sorted(puntos)]))
    print(v, "pelota en", len(puntos), "cuadros")
