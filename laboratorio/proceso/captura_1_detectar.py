"""Ubica al jugador en cada cuadro de un video (recorte para el modelo de cuerpo).

Uso: python3 captura_1_detectar.py video salida.npz centro_x centro_y lado [lado máximo: 1050; más en un video 4K]
"""

import cv2, numpy as np, mediapipe as mp, sys
from mediapipe.tasks.python import vision, BaseOptions
from rutas import TRABAJO

f_, out, x, y, s = sys.argv[1], sys.argv[2], *map(float, sys.argv[3:6])
tope = float(sys.argv[6]) if len(sys.argv) > 6 else 1050.0
mk = lambda: vision.PoseLandmarker.create_from_options(
    vision.PoseLandmarkerOptions(
        base_options=BaseOptions(model_asset_path=str(TRABAJO / "pose_landmarker_heavy.task")),
        running_mode=vision.RunningMode.IMAGE,
        num_poses=1,
        min_pose_detection_confidence=0.3,
    )
)
L = mk()
c = cv2.VideoCapture(f_)
P = []
W = []
cx, cy, sz = x, y, s
perd = 0
while 1:
    ok, f = c.read()
    if not ok:
        break
    H, Wd = f.shape[:2]
    sz = float(np.clip(sz, 300, tope))
    cx = float(np.clip(cx, 150, Wd - 150))
    cy = float(np.clip(cy, 300, H - 500))
    x0, y0 = int(cx - sz / 2), int(cy - sz / 2)
    g = cv2.copyMakeBorder(f, 400, 400, 400, 400, cv2.BORDER_CONSTANT)[
        y0 + 400 : y0 + 400 + int(sz), x0 + 400 : x0 + 400 + int(sz)
    ]
    g = cv2.cvtColor(cv2.resize(g, (900, 900), interpolation=cv2.INTER_CUBIC), cv2.COLOR_BGR2RGB)
    r = L.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=g))
    if r.pose_landmarks:
        p = np.array([[q.x * sz + x0, q.y * sz + y0, q.z * sz, q.visibility] for q in r.pose_landmarks[0]])
        P.append(p)
        W.append([[q.x, q.y, q.z] for q in r.pose_world_landmarks[0]])
        lo, hi = p[:, :2].min(0), p[:, :2].max(0)
        m = (lo + hi) / 2
        z = max(hi - lo) * 1.45
        cx += 0.4 * (m[0] - cx)
        cy += 0.4 * (m[1] - cy)
        sz += 0.2 * (z - sz)
        perd = 0
    else:
        P.append(np.full((33, 4), np.nan))
        W.append(np.full((33, 3), np.nan))
        perd += 1
        if perd > 4:
            sz = min(sz * 1.15, tope)
            cx += 0.1 * (Wd / 2 - cx)
            cy += 0.1 * (750 - cy)
np.savez(out, P=np.array(P, float), W=np.array(W, float))
P = np.array(P)
print(out, len(P), "perdidos", np.isnan(P[:, 0, 0]).sum(), "vis brazo izq", np.nanmean(P[:, [13, 15], 3], 0).round(2))
