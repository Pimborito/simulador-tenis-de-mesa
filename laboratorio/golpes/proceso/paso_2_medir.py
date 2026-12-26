"""Junta en datos/ lo que se midió en cada tramo: el cuerpo, el movimiento de la cámara y la goma de la paleta. Es el último paso con video.

Lee de trabajo/<golpe>/, por cada vista: <vista>.avi, <vista>-detector.npz y <vista>-cuerpo.npz.
"""

import cv2
from comun import *


def cuadros(v):
    c = cv2.VideoCapture(str(TRABAJO / f"{v}.avi"))
    while True:
        ok, x = c.read()
        if not ok:
            return
        yield x


def fondo(v, P, fijos):
    """Cuánto se corre el fondo respecto del primer cuadro: x, y, escala, giro y cuántos puntos coinciden."""
    s, bf, uno, sale = cv2.SIFT_create(1500), cv2.BFMatcher(), None, []
    for i, x in enumerate(cuadros(v)):
        h, w = x.shape[:2]
        m = np.full((h, w), 255, np.uint8)
        lo, hi = P[i, :, :2].min(0), P[i, :, :2].max(0)
        m[max(0, int(lo[1] - 120)) :, max(0, int(lo[0] - 160)) : int(hi[0] + 160)] = 0
        for a, b, c, d in fijos:  # lo que está pegado a la imagen y no al lugar
            m[b:d, a:c] = 0
        k, e = s.detectAndCompute(cv2.cvtColor(x, cv2.COLOR_BGR2GRAY), m)
        k = np.array([q.pt for q in k])
        uno = uno or (k, e)
        M = [q[0] for q in bf.knnMatch(uno[1], e, k=2) if len(q) == 2 and q[0].distance < 0.75 * q[1].distance]
        A, ok = cv2.estimateAffinePartial2D(
            uno[0][[q.queryIdx for q in M]], k[[q.trainIdx for q in M]], method=cv2.RANSAC, ransacReprojThreshold=2
        )
        cx, cy = w / 2, h / 2
        sale.append(
            [
                A[0] @ [cx, cy, 1] - cx,
                A[1] @ [cx, cy, 1] - cy,
                np.hypot(A[0, 0], A[1, 0]),
                np.degrees(np.arctan2(A[1, 0], A[0, 0])),
                ok.sum(),
            ]
        )
    return np.array(sale)


def goma(v, P, s, rojo):
    """La elipse roja más parecida a una goma cerca de la muñeca: centro, ejes, ángulo y parecido. NaN si no hay."""
    sale = []
    for i, x in enumerate(cuadros(v)):
        x = cv2.copyMakeBorder(x, s, s, s, s, cv2.BORDER_REPLICATE)
        a, b = (P[i, 16, :2] + s - s / 2).astype(int)  # 16: la muñeca derecha del detector
        q = cv2.GaussianBlur(x[b : b + s, a : a + s], (3, 3), 0)
        H, S, V = cv2.split(cv2.cvtColor(q, cv2.COLOR_BGR2HSV).astype(int))
        m = ((H < 9) | (H > 168)) & (S > rojo["saturacion"]) & (V > rojo["brillo"][0]) & (V < rojo["brillo"][1])
        m = (m & (q[..., 0].astype(int) - q[..., 1] < rojo["azul"])).astype(np.uint8)
        m = cv2.morphologyEx(cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3))), cv2.MORPH_CLOSE, np.ones((7, 7)))
        n, l, st, _ = cv2.connectedComponentsWithStats(m)
        mejor = (-9, [np.nan] * 6)
        for c in range(1, n):
            if st[c, 4] < (s * 0.05) ** 2:
                continue
            C = max(cv2.findContours((l == c).astype(np.uint8), 0, 2)[0], key=len)
            hu = cv2.convexHull(C)
            if len(hu) < 6:
                continue
            e = cv2.fitEllipse(hu)
            u = np.zeros_like(m)
            cv2.ellipse(u, e, 1, -1)
            igual = ((l == c) & (u > 0)).sum() / max(((l == c) | (u > 0)).sum(), 1)
            nota = igual - 0.8 * abs(np.linalg.norm(np.array(e[0]) - s / 2) / s - 0.17)
            if max(e[1]) < s * 0.6 and igual > 0.7 and nota > mejor[0]:
                mejor = (nota, [e[0][0] + a - s, e[0][1] + b - s, *e[1], e[2], igual])
        sale.append(mejor[1])
    return np.array(sale)


DATOS.mkdir(exist_ok=True)
for v, d in VISTAS.items():
    z, P = np.load(TRABAJO / f"{v}-cuerpo.npz"), np.load(TRABAJO / f"{v}-detector.npz")["P"]
    t = np.isfinite(P[:, 0, 0])  # donde el detector lo perdió, entre los cuadros vecinos
    P = np.apply_along_axis(lambda y: np.interp(np.arange(len(P)), np.flatnonzero(t), y[t]), 0, P)
    sale = dict(J=(z["joints3d_nonparam"] / 1000).astype(np.float32), giros=z["pose"].astype(np.float32))
    if "fijos" in d:
        sale["fondo"] = fondo(v, P, d["fijos"])
    if "rojo" in d:
        sale["goma"] = goma(v, P, d["recorte"], d["rojo"])
        print(v, "goma detectada en", round(100 * np.isfinite(sale["goma"][:, 0]).mean()), "% de los cuadros")
    np.savez_compressed(DATOS / f"{v}.npz", **sale)
