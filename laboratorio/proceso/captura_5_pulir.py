"""Fija el largo de los huesos y quita el temblor sin aplanar los golpes. Al final compara la velocidad con otro detector."""

import numpy as np
from scipy.ndimage import gaussian_filter1d as G
from rutas import DATOS, TRABAJO
from toma import TOMA

z = dict(np.load(TRABAJO / "cuerpo-en-el-piso.npz"))
Q = z["Q"].copy()
n = len(Q)
HF = lambda q: (np.linalg.norm(q - G(q, 1.5, axis=0), axis=-1).mean(0) * 1000).round(1)
print("temblor mm antes", dict(cadera=HF(Q)[0], cabeza=HF(Q)[15], munD=HF(Q)[21], munI=HF(Q)[20], rodI=HF(Q)[4], rodD=HF(Q)[5]))
PA = [-1, 0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 9, 9, 12, 13, 14, 16, 17, 18, 19, 20, 21]
Lm = [0] + [np.median(np.linalg.norm(Q[:, j] - Q[:, PA[j]], axis=1)) for j in range(1, 24)]
for a, b in ((1, 2), (4, 5), (7, 8), (10, 11), (13, 14), (16, 17), (18, 19), (20, 21), (22, 23)):
    Lm[a] = Lm[b] = (Lm[a] + Lm[b]) / 2
F = Q.copy()
for j in (0, 3, 6, 9, 12, 15, 13, 14, 16, 17, 1, 2):
    F[:, j] = G(Q[:, j], 0.8, axis=0)
for j in (3, 6, 9, 12, 15, 13, 14, 16, 17, 18, 19, 20, 21, 22, 23):  # piernas quedan como salieron del apoyo
    p = PA[j]
    d = Q[:, j] - Q[:, p]
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    F[:, j] = F[:, p] + d * Lm[j]
print("desvio por largos fijos cm", {j: (np.linalg.norm(F[:, j] - Q[:, j], axis=1).mean() * 100).round(1) for j in (15, 20, 21)})
print("temblor mm despues", dict(cadera=HF(F)[0], cabeza=HF(F)[15], munD=HF(F)[21], munI=HF(F)[20]))
# contraste independiente: velocidad en imagen contra el otro detector
c = np.load(DATOS / "camara-de-frente.npz")
P = np.load(DATOS / "detector-de-frente.npz")["P"][TOMA["desde"] : TOMA["desde"] + n, :, :2]


def im(q):  # mundo piso -> imagen
    X = (q - np.array([0, z["dy"], 0])) @ z["B"] + z["ce"]
    X = np.einsum("nij,nkj->nki", c["R"][:n], X)
    return X[..., :2] / X[..., 2:] * TOMA["lente"] + TOMA["centro_de_imagen"]


u = im(F)
for nm, j, k in (
    ("cadera", 2, 24),
    ("hombro d", 17, 12),
    ("hombro i", 16, 11),
    ("rodilla d", 5, 26),
    ("rodilla i", 4, 25),
    ("tobillo d", 8, 28),
    ("codo i", 18, 13),
    ("muneca i", 20, 15),
    ("muneca d", 21, 16),
):
    a, b = u[:, j], G(P[:, k], 0.7, axis=0)
    v = lambda x: np.linalg.norm(np.gradient(G(x, 0.7, axis=0), axis=0), axis=1) * TOMA["cuadros_por_segundo"]
    print(
        f"{nm:10s} error px {np.nanmedian(np.linalg.norm(a-b,axis=1)):5.0f}  velocidad p95 real {np.nanpercentile(v(b),95):5.0f} modelo {np.nanpercentile(v(a),95):5.0f}  media {np.nanmean(v(b)):4.0f} {np.nanmean(v(a)):4.0f}"
    )
z["Q"] = F
np.savez(TRABAJO / "cuerpo-pulido.npz", **z)
