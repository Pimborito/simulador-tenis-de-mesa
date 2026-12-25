"""Calcula el paneo de la cámara con el fondo, para poder llevar al jugador a un piso quieto.

Uso: python3 captura_3_camara.py video detector.npz desde hasta salida.npz
"""

import cv2, numpy as np, sys
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as Ro
from scipy.sparse import lil_matrix
from toma import TOMA

vid, npz, a, b, out = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
P = np.load(npz)["P"]
c = cv2.VideoCapture(vid)
c.set(1, a)
sift = cv2.SIFT_create(2500)
D = []
for i in range(b - a):
    f = c.read()[1]
    g = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY)
    h, w = g.shape
    m = np.full((h, w), 255, np.uint8)
    q = P[a + i]
    lo, hi = np.nanmin(q[:, :2], 0), np.nanmax(q[:, :2], 0)
    d = hi - lo
    m[max(0, int(lo[1] - d[1] * 0.2)) : int(hi[1] + 40), max(0, int(lo[0] - d[0] * 0.35)) : int(hi[0] + d[0] * 0.35)] = 0
    m[1200:] = 0
    k, e = sift.detectAndCompute(g, m)
    D.append((np.array([x.pt for x in k]), e))
bf = cv2.BFMatcher()
pares = []
for s in (1, 12, 45, 100):
    for i in range(0, len(D) - s, 1 if s == 1 else 4):
        A, B = D[i], D[i + s]
        M = [x[0] for x in bf.knnMatch(A[1], B[1], k=2) if len(x) == 2 and x[0].distance < 0.72 * x[1].distance]
        if len(M) < 25:
            continue
        p, q = A[0][[x.queryIdx for x in M]], B[0][[x.trainIdx for x in M]]
        H, ms = cv2.findHomography(p, q, cv2.RANSAC, 2.5)
        if H is None or ms.sum() < 20:
            continue
        ok = np.where(ms.ravel())[0]
        ok = np.random.RandomState(0).permutation(ok)[:40]
        pares.append((i, i + s, p[ok], q[ok]))
print("pares", len(pares), "saltos", {s: sum(x[1] - x[0] == s for x in pares) for s in (1, 12, 45, 100)})
n = len(D)
I = np.concatenate([np.full(len(x[2]), x[0]) for x in pares])
J = np.concatenate([np.full(len(x[2]), x[1]) for x in pares])
p = np.concatenate([x[2] for x in pares]) - [w / 2, h / 2]
q = np.concatenate([x[3] for x in pares]) - [w / 2, h / 2]


def res(x):
    f = np.exp(x[0])
    R = Ro.from_rotvec(np.r_[np.zeros((1, 3)), x[1:].reshape(-1, 3)])
    v = R[I].inv().apply(np.c_[p / f, np.ones(len(p))])
    v = R[J].apply(v)
    return ((v[:, :2] / v[:, 2:] * f - q)).ravel()


S = lil_matrix((2 * len(p), 1 + 3 * (n - 1)), dtype=int)
S[:, 0] = 1
for r in range(len(p)):
    for k in (I[r], J[r]):
        if k > 0:
            S[2 * r : 2 * r + 2, 1 + 3 * (k - 1) : 1 + 3 * k] = 1
f0 = TOMA["lente"]
o = least_squares(
    lambda y: res(np.r_[np.log(f0), y]), np.zeros(3 * (n - 1)), jac_sparsity=S[:, 1:], loss="soft_l1", f_scale=1.0, max_nfev=60
)
R = Ro.from_rotvec(np.r_[np.zeros((1, 3)), o.x.reshape(-1, 3)])
print("error px mediana", np.median(np.abs(o.fun)).round(3), "paneo gr", np.ptp(R.as_rotvec(degrees=True), 0).round(1))
np.savez(out, f=f0, R=R.as_matrix())
