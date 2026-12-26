"""Dibuja la paleta calculada sobre los cuadros reales, a lo largo de un golpe y en cada vista. Necesita los videos y los pasos 1 a 4.

Uso: python3 paleta_en_video.py golpe   ->  trabajo/<golpe>/paleta-<vista>.jpg
Está bien si el borde cae sobre la goma en todas las fases y el color coincide: rojo si se ve el lado de revés, negro si se ve el de derecha.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "proceso"))
import cv2
from comun import *

LADO, COLUMNAS = 230, 8
Z, Q = np.load(TRABAJO / "ciclo.npz"), np.load(TRABAJO / "paleta.npz")
eje, cara, medio = (periodica(Q[k]) for k in ("hoja", "cara", "centro"))
vuelta = np.linspace(0, 2 * np.pi, 48)

for v in VISTAS:
    f, R, J = Z[f"{v}_fase"], Z[f"{v}_R"], leer(v)["J"].astype(float)
    R = R @ paneo(v)  # del cuerpo a la imagen de cada cuadro, con el paneo de la cámara
    golpe = np.floor(f)
    cual = np.unique(golpe)[len(np.unique(golpe)) // 2] if v in continuas else None
    elegidos = np.flatnonzero(golpe == cual) if cual is not None else np.arange(len(f))
    elegidos = elegidos[np.unique(np.linspace(0, len(elegidos) - 1, 32).astype(int))]
    c, fotos, i = cv2.VideoCapture(str(TRABAJO / f"{v}.avi")), [], -1
    ver = lambda X: X[..., :2] / X[..., 2:] * LENTE + centro(v)
    while True:
        ok, x = c.read()
        i += 1
        if not ok:
            break
        if i not in elegidos:
            continue
        h, n = U(eje(f[i] % 1)), U(cara(f[i] % 1))
        goma = J[i, MUN_D] + medio(f[i] % 1) @ R[i]
        borde = goma + RADIO * (np.cos(vuelta)[:, None] * h + np.sin(vuelta)[:, None] * np.cross(n, h)) @ R[i]
        de_reves = (-n @ R[i]) @ goma < 0
        lado = int(LENTE / J[i, MUN_D, 2] * 0.62)
        x = cv2.copyMakeBorder(x, lado, lado, lado, lado, cv2.BORDER_REPLICATE)
        a, b = (ver(J[i, MUN_D]) + lado / 2).astype(int)
        k = LADO / lado
        x = cv2.resize(x[b : b + lado, a : a + lado], (LADO, LADO), interpolation=cv2.INTER_AREA)
        p = ((ver(borde) + lado - [a, b]) * k * 16).astype(int)
        for color, ancho in (((255, 255, 255), 4), ((0, 0, 255) if de_reves else (0, 0, 0), 2)):
            cv2.polylines(x, [p], True, color, ancho, cv2.LINE_AA, 4)
        cv2.putText(x, f"{i}  fase {f[i] % 1:.2f}", (6, 20), 0, 0.5, (0, 0, 0), 3, cv2.LINE_AA)
        cv2.putText(x, f"{i}  fase {f[i] % 1:.2f}", (6, 20), 0, 0.5, (255, 255, 255), 1, cv2.LINE_AA)
        fotos.append(x)
    fotos += [np.zeros_like(fotos[0])] * (-len(fotos) % COLUMNAS)
    hoja = np.vstack([np.hstack(fotos[k : k + COLUMNAS]) for k in range(0, len(fotos), COLUMNAS)])
    cv2.imwrite(str(TRABAJO / f"paleta-{v}.jpg"), hoja, [cv2.IMWRITE_JPEG_QUALITY, 90])
    print("escrito", TRABAJO / f"paleta-{v}.jpg")
