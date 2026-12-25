"""Lleva la captura a un piso real: quita el paneo, busca el plano del piso y deja quieto el pie apoyado."""

import numpy as np
from scipy.ndimage import gaussian_filter1d as G
from scipy.optimize import least_squares
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import lsqr
from scipy.signal import find_peaks
from rutas import DATOS, TRABAJO
from toma import TOMA

d = np.load(DATOS / "cuerpo-de-frente.npz")
c = np.load(DATOS / "camara-de-frente.npz")
n = min(len(d["trans"]), len(c["R"]))
J = d["joints3d_nonparam"][:n] / 1000
R = c["R"][:n]
W = np.einsum("nji,nkj->nki", R, J)  # cámara -> mundo (cuadro 0): x der, y abajo, z lejos
fps = TOMA["cuadros_por_segundo"]
S = G(W, 1.0, axis=0)


def vel(a):
    return np.linalg.norm(np.gradient(a, axis=0), axis=-1) * fps


# velocidad de los pies en imagen compensada: no depende de la profundidad
u = S[..., :2] / S[..., 2:]
vz = np.median(S[:, 0, 2])
vf = {
    k: np.linalg.norm(np.gradient(G(u[:, j], 1, axis=0), axis=0), axis=1) * fps * vz
    for k, j in (("i", 10), ("d", 11), ("ti", 7), ("td", 8))
}
ap = {"i": (vf["i"] < 0.35), "d": (vf["d"] < 0.35)}
print(
    "apoyo % izq/der", ap["i"].mean().round(2), ap["d"].mean().round(2), "ambos en el aire", (~ap["i"] & ~ap["d"]).mean().round(2)
)
# piso: plano que pasa por las puntas apoyadas
pts = np.r_[S[ap["i"], 10], S[ap["d"], 11]]
ce = np.median(pts, 0)
o = least_squares(
    lambda q: np.r_[((pts - ce) @ np.array([q[0], 1, q[1]]) - q[2]) * 20, q[:2] * [400, 0.3]], [0, -0.1, 0], loss="soft_l1"
)
nn = np.array([o.x[0], 1, o.x[1]])
nn /= np.linalg.norm(nn)
print(
    "piso inclinacion gr",
    np.degrees(np.arctan(o.x[:2])).round(1),
    "residuo mm",
    np.median(np.abs((pts - ce) @ nn - o.x[2] / np.linalg.norm([o.x[0], 1, o.x[1]]))) * 1000,
)
up = -nn
fw = np.array([0, 0, 1.0])
z = fw - up * (fw @ up)
z /= np.linalg.norm(z)
x = np.cross(up, z)
x = -x if x[0] < 0 else x
B = np.stack([x, up, -z])  # mundo: x derecha de cámara, y arriba, z hacia la cámara
Q = (S - ce) @ B.T
dy = -(np.percentile(np.r_[Q[ap["i"], 10, 1], Q[ap["d"], 11, 1]], 50) - 0.03)
Q[..., 1] += dy
# corrección suave de la traslación para que el pie apoyado no patine
ri, ci, va, rh = [], [], [], []
r = 0


def eq(cs, vs, b, w):
    global r
    for c_, v in zip(cs, vs):
        ri.append(r)
        ci.append(c_)
        va.append(v * w)
    rh.append(b * w)
    r += 1


out = np.zeros((n, 3))
for ax in range(3):
    ri, ci, va, rh = [], [], [], []
    r = 0
    for i in range(n - 1):
        for k, j in (("i", 10), ("d", 11)):
            w = float(np.clip(1 - max(vf[k][i], vf[k][i + 1]) / 0.45, 0, 1))
            if w > 0:
                eq([i + 1, i], [1, -1], -(Q[i + 1, j, ax] - Q[i, j, ax]), 14 * w)
        eq([i + 1, i], [1, -1], 0, 0.25)
    for i in range(1, n - 1):
        eq([i - 1, i, i + 1], [1, -2, 1], 0, 2.5)
    for i in range(n):
        eq([i], [1], 0, 0.03)
    if ax == 1:
        for i in range(n):
            for k, j in (("i", 10), ("d", 11)):
                if ap[k][i]:
                    eq([i], [1], 0.03 - Q[i, j, 1], 0.6)
    out[:, ax] = lsqr(coo_matrix((va, (ri, ci)), shape=(r, n)).tocsr(), np.array(rh))[0]
Q += out[:, None]


# apoyo: durante cada contacto el pie queda quieto; la rodilla se recalcula con largos fijos
def tramos(m, mn=3):
    m = m.copy()
    for i in range(1, n - 1):
        if not m[i] and m[i - 1] and m[i + 1]:
            m[i] = True
    e = np.flatnonzero(np.diff(np.r_[0, m.astype(int), 0]))
    return [(a, b) for a, b in zip(e[::2], e[1::2]) if b - a >= mn]


for k, (hp, kn, an, to) in (("i", (1, 4, 7, 10)), ("d", (2, 5, 8, 11))):
    of = np.zeros((n, 3))
    w = np.zeros(n)
    for a, b in tramos(ap[k]):
        t = np.median(Q[a:b, to], 0)
        t[1] = max(0.025, min(t[1], 0.04))
        for i in range(max(0, a - 6), min(n, b + 6)):
            q = 1.0 if a <= i < b else (lambda x: x * x * (3 - 2 * x))(1 - (a - i if i < a else i - b + 1) / 7)
            i0 = min(max(i, a), b - 1)
            if q > w[i]:
                w[i] = q
                of[i] = (t - Q[i0, to]) * q
    of = G(of, 0.8, axis=0)
    l1 = np.median(np.linalg.norm(Q[:, hp] - Q[:, kn], axis=1))
    l2 = np.median(np.linalg.norm(Q[:, kn] - Q[:, an], axis=1))
    H, K_, A = Q[:, hp], Q[:, kn].copy(), Q[:, an] + of
    d_ = A - H
    L_ = np.linalg.norm(d_, axis=1, keepdims=True)
    A = H + d_ / L_ * np.minimum(L_, (l1 + l2) * 0.998)
    of = A - Q[:, an]
    d_ = A - H
    L_ = np.linalg.norm(d_, axis=1, keepdims=True)
    e = d_ / L_
    x_ = (l1**2 - l2**2 + L_**2) / (2 * L_)
    h_ = np.sqrt(np.maximum(l1**2 - x_**2, 1e-6))
    pl = K_ - H
    pl -= e * (pl * e).sum(1, keepdims=True)
    pl /= np.linalg.norm(pl, axis=1, keepdims=True)
    Q[:, kn] = H + e * x_ + pl * h_
    Q[:, an] = A
    Q[:, to] += of
    print(
        "ajuste pie",
        k,
        "cm medio/max",
        (np.linalg.norm(of, axis=1).mean() * 100).round(1),
        (np.linalg.norm(of, axis=1).max() * 100).round(1),
    )
print("correccion m", np.ptp(out, 0).round(2))
for k, j in (("i", 10), ("d", 11)):
    v = vel(Q[:, j])
    print(
        "pie",
        k,
        "deslizamiento apoyado m/s",
        np.median(v[ap[k]]).round(3),
        "recorrido total m",
        np.ptp(Q[:, j], 0).round(2),
        "altura maxima",
        Q[:, j, 1].max().round(2),
    )
print("cadera recorrido m", np.ptp(Q[:, 0], 0).round(2))
np.savez(TRABAJO / "cuerpo-en-el-piso.npz", Q=Q, B=B, ce=ce, ap=np.stack([ap["i"], ap["d"]]), out=out, dy=dy)
# golpes encontrados
vv = np.gradient(G(Q[:, 21, 1] - Q[:, 0, 1], 1)) * fps
k, _ = find_peaks(vv, height=2.0, distance=22)
print("golpes cuadros", k, np.diff(k) / fps)
