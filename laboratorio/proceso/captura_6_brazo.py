"""Brazo del golpe, mano y paleta: salen del video en cámara lenta, donde se ven completos, puestos al ritmo del cuerpo."""

import numpy as np
from scipy.ndimage import gaussian_filter1d as G
from scipy.signal import find_peaks
from scipy.interpolate import PchipInterpolator as Pc, CubicSpline as CS
from comun import marco, eventos, U
import torch
from paleta_medida import curvas
from rutas import DATOS, TRABAJO
from toma import TOMA

F = np.load(TRABAJO / "cuerpo-pulido.npz")
Q = F["Q"].copy()
n = len(Q)
# ---- fuente: video a 240 cuadros/s (muestras cada 2)
J = np.load(DATOS / "cuerpo-en-camara-lenta.npz")["joints3d_nonparam"] / 1000
Js = G(J, 2.0, axis=0)
JT = G(J, 5.0, axis=0)  # el tronco cambia lento: menos temblor heredado
e, _ = eventos(G(J, 1.0, axis=0), np.array([0, -1.0, 0]), TOMA["muestras_lentas_por_segundo"], 2.0)
print("eventos fuente", e)
M = marco(JT)
a = np.einsum("nji,nj->ni", M, Js[:, 19] - Js[:, 17])
b = np.einsum("nji,nj->ni", M, Js[:, 21] - Js[:, 19])
a, b = U(a), U(b)
# filtro adaptable: firme en lo lento (saca los frenos), suelto en el latigazo
tj = np.arange(len(J))
lat = np.max([np.exp(-(((tj - k + 2) / 11.0) ** 4)) for k in e], 0)[:, None]
lat = G(lat, 3, axis=0)
a, b = (U(G(v, 2.0, axis=0) * lat + G(v, 6.0, axis=0) * (1 - lat)) for v in (a, b))


def cuadro(a, b):  # ejes del antebrazo: dirección, normal del codo, tercero
    e2 = U(np.cross(a, b))
    return np.stack([b, e2, np.cross(b, e2)], -1)


# ---- mano y paleta medidas en ese mismo video
m = np.load(DATOS / "agarre-y-camara-lenta.npz")
N = list(m["N"])
p = m["p"]
K = 210
y = p[:, N.index("hand_r"), 1] - m["root"][:, 1]
kp = int(np.argmax(np.gradient(G(y, 2, mode="wrap"))))
H = m["Q"][:, N.index("hand_r")]
Ec = np.einsum("nij,njk->nik", M, cuadro(a, b))
t = np.arange(K)
dd = ((t - kp + K // 2) % K - K // 2) / K
Es = []
for i in range(1, len(e) - 1):
    tt = e[i] + np.where(dd < 0, dd * (e[i] - e[i - 1]), dd * (e[i + 1] - e[i]))
    Es.append(np.stack([np.stack([np.interp(tt, tj, Ec[:, r, c]) for c in range(3)], -1) for r in range(3)], 1))
E0 = np.mean(Es, 0)
f_ = U(E0[..., 0])
n_ = U(E0[..., 1] - f_ * (E0[..., 1] * f_).sum(1, keepdims=True))
E0 = np.stack(
    [f_, n_, U(E0[..., 2] - f_ * (E0[..., 2] * f_).sum(1, keepdims=True) - n_ * (E0[..., 2] * n_).sum(1, keepdims=True))], -1
)
# muñeca: pronación libre, desvío y flexión con limites reales; ajusta hacia donde apunta la hoja y su cara en la imagen
X = m["X"]
fas = lambda q: ((q - X[2]) / (X[3] - X[2])) if q < X[3] else (q - X[3]) / (X[4] - X[3])
cv, cf = curvas(fas, K)
nb = []
for x_, y_, as_, th, _ in cv:
    z_ = U(np.array([(x_ - 240) / 762, (y_ - 240) / 762, 1.0]))
    ex = U(np.array([1, 0, 0]) - z_ * z_[0])
    ey = np.cross(z_, ex)
    q = (1 - min(as_**2, 0.98)) ** 0.5
    h_ = np.radians(th)
    nb.append(q * (np.cos(h_) * ex + np.sin(h_) * ey) - as_ * z_)
T_ = lambda x: torch.tensor(np.asarray(x), dtype=torch.float32)
nb = T_(np.array(nb))
d2 = T_(np.c_[np.cos(np.radians(cv[:, 4])), np.sin(np.radians(cv[:, 4]))])
cf = T_(cf)
E_ = T_(E0)
# mano en ejes propios: hr dedos, rad pulgar, pal palma
hr, rad, pal = m["hr"], m["rad"], m["palma"]
g = np.radians(47.4)
sgn = float(np.sign(np.linalg.det(np.stack([hr, rad, pal]))))
HMN = 14
fb = T_(
    np.concatenate(
        [
            np.ones((K, 1)),
            *[
                np.stack([np.cos(2 * np.pi * q * t / K), np.sin(2 * np.pi * q * t / K)], 1) / (1 + (q / 6) ** 2)
                for q in range(1, HMN + 1)
            ],
        ],
        1,
    )
)
best = None
for p0 in (0, 1.57, 3.14, -1.57):
    co = torch.zeros(fb.shape[1], 3)
    co[0, 0] = p0
    co.requires_grad_()
    op = torch.optim.Adam([co], lr=0.03)
    for it in range(1500):
        pr, dv, fl = (fb @ co).T
        cp, sp = pr.cos(), pr.sin()
        f, u_, w_ = E_[..., 0], E_[..., 1], E_[..., 2]
        r0 = u_ * cp[:, None] + w_ * sp[:, None]
        p0_ = torch.linalg.cross(f, r0) * sgn  # pulgar y palma antes de la muñeca
        h1 = f * dv.cos()[:, None] + r0 * dv.sin()[:, None]
        r1 = r0 * dv.cos()[:, None] - f * dv.sin()[:, None]
        h2 = h1 * fl.cos()[:, None] + p0_ * fl.sin()[:, None]
        p2 = p0_ * fl.cos()[:, None] - h1 * fl.sin()[:, None]
        bl = h2 * np.cos(g) + r1 * np.sin(g)
        l2 = bl[:, :2].norm(dim=1)
        L = (
            2.0 * (cf * (1 - (-p2 * nb).sum(1))).mean()
            + 1.2 * (cf * l2 * (1 - (bl[:, :2] / (l2[:, None] + 1e-6) * d2).sum(1))).mean()
        )
        L = (
            L
            + 0.10 * ((dv + 0.35) ** 2).mean()
            + 0.16 * (fl**2).mean()
            + 6 * (torch.relu(-dv - 0.65) ** 2 + torch.relu(dv - 0.30) ** 2 + torch.relu(fl.abs() - 0.75) ** 2).mean()
            + 30 * ((pr.roll(1) - pr) ** 2).mean() * 0.1
        )
        op.zero_grad()
        L.backward()
        op.step()
    if best is None or L.item() < best[0]:
        best = (L.item(), [q.detach().numpy() for q in (h2, bl, p2, pr, dv, fl)])
    print("inicio", p0, "costo", round(L.item(), 3))
h2, bl, p2, pr, dv, fl = best[1]
deg = lambda q: (np.degrees(q).min().round(), np.degrees(q).max().round())
print("desvio", deg(dv), "flexion", deg(fl), "pronacion", deg(pr))
print(
    "error cara gr",
    np.degrees(np.arccos(np.clip((-p2 * nb.numpy()).sum(1), -1, 1)))[::21].round(),
    "hoja gr",
    np.degrees(np.arccos(np.clip((U(bl[:, :2]) * d2.numpy()).sum(1), -1, 1)))[::21].round(),
)
vec = dict(mano=h2, hoja=bl, cara=p2)
ac = {k_: U(np.einsum("nji,nj->ni", E0, v)) for k_, v in vec.items()}
print(
    "mano respecto del antebrazo gr",
    np.degrees(np.arccos(np.clip(ac["mano"][:, 0], -1, 1))).min().round(),
    np.degrees(np.arccos(np.clip(ac["mano"][:, 0], -1, 1))).max().round(),
)
# ---- destino: cada golpe nuevo usa una repetición distinta del video lento
en, _ = eventos(Q, np.array([0, 1.0, 0]), 50.0, 2.0)
print("eventos destino", en)
FI = 8
fps = TOMA["cuadros_por_segundo"] * FI
tf = np.arange((n - 1) * FI + 1) / FI  # salida fina: 400 por segundo
# compás del latigazo: estira el brazo alrededor del impacto y recupera ese tiempo en la vuelta
compas = TOMA["compas"]
wp = Pc(
    np.array([-0.60, -0.36, -0.15, 0, 0.16, 0.34, 0.60]) * 50, np.array([-0.60, -0.36, -compas[0], 0, compas[1], 0.34, 0.60]) * 50
)


def armar(en_):
    seq = TOMA["repeticiones"]
    A = np.zeros((len(tf), 3))
    B_ = np.zeros((len(tf), 3))
    W = np.zeros(len(tf))
    V = {k_: np.zeros((len(tf), 3)) for k_ in vec}
    ca, cb = CS(np.arange(len(J)), a), CS(np.arange(len(J)), b)
    ev = {k_: CS(np.arange(K + 1), np.r_[v, v[:1]], bc_type="periodic") for k_, v in ac.items()}
    Lm = np.median(np.diff(en))
    for i, c in enumerate(en_):
        s = seq[i]
        pre = en_[i - 1] if i else c - Lm
        pos = en_[i + 1] if i + 1 < len(en_) else c + Lm
        x = tf - c
        x = np.where(np.abs(x) < 30, wp(np.clip(x, -30, 30)), x)
        u = np.where(x < 0, x / (c - pre), x / (pos - c))  # fase -1..1
        ea = e[s] - e[s - 1]
        ep = (e[s + 1] - e[s]) if s + 1 < len(e) else ea
        ti = e[s] + np.where(u < 0, u * ea, u * ep)
        ok = (u > -0.62) & (u < 0.46) & (ti > 0) & (ti < len(J) - 1)
        sm = lambda q: np.clip(q, 0, 1) ** 2 * (3 - 2 * np.clip(q, 0, 1))
        w = sm((u + 0.62) / 0.16) * sm((0.46 - u) / 0.16) * ok
        ti = np.clip(ti, 0, len(J) - 1)
        A += w[:, None] * ca(ti)
        B_ += w[:, None] * cb(ti)
        W += w
        E = cuadro(U(ca(ti)), U(cb(ti)))
        for k_ in vec:
            V[k_] += w[:, None] * np.einsum("nij,nj->ni", E, ev[k_]((kp + u * K) % K))
    bad = W < 0.05

    def rell(X):
        X = X / np.maximum(W, 1e-6)[:, None]
        g = np.where(~bad)[0]
        return U(np.stack([np.interp(np.arange(len(X)), g, X[g, c]) for c in range(3)], 1))

    A, B_ = rell(A), rell(B_)
    V = {k_: rell(v) for k_, v in V.items()}
    Qf = CS(np.arange(n), Q)(tf)
    MT = marco(G(Qf, 18.0, axis=0))
    l1 = np.median(np.linalg.norm(Q[:, 19] - Q[:, 17], axis=1))
    l2 = np.median(np.linalg.norm(Q[:, 21] - Q[:, 19], axis=1))
    sh = G(Qf[:, 17], 14.0, axis=0)
    r = lambda v: np.einsum("nij,nj->ni", MT, v)
    Qf[:, 17] = sh
    Qf[:, 19] = sh + r(A) * l1
    Qf[:, 21] = Qf[:, 19] + r(B_) * l2
    return Qf, V, r, W


# sincronía: en cada golpe se corre el brazo hasta que la mano coincide en la imagen con la mano real cuando esta a la vista
P = np.load(DATOS / "detector-de-frente.npz")["P"][TOMA["desde"] : TOMA["desde"] + n, :, :2]
z = F
cam = np.load(DATOS / "camara-de-frente.npz")["R"][:n]


def im(q, i):
    X_ = (q - np.array([0, z["dy"], 0])) @ z["B"] + z["ce"]
    X_ = np.einsum("nij,nj->ni", cam[i], X_)
    return X_[:, :2] / X_[:, 2:] * TOMA["lente"] + TOMA["centro_de_imagen"]


real = G(P[:, 16], 0.5, axis=0)
ds = np.arange(-5, 2.01, 0.5)
C = []
for dl in ds:
    Qx = armar(en + dl)[0]
    C.append(
        [
            np.mean(
                [
                    np.linalg.norm(
                        np.diff(
                            im(
                                Qx[(np.arange(c - 3, c + 7) * FI).clip(0, len(Qx) - 1), 21],
                                np.arange(c - 3, c + 7).clip(0, n - 1),
                            ),
                            axis=0,
                        )
                        - np.diff(real[np.arange(c - 3, c + 7).clip(0, n - 1)], axis=0),
                        axis=1,
                    )
                ]
            )
            for c in en
        ]
    )
C = np.array(C)
de = np.array(TOMA["sincronia"])
print("corrimiento por golpe (cuadros)", de, "error antes/despues px", C[ds.tolist().index(0)].round(), C.min(0).round())
de = np.clip(de, np.median(de) - 1, np.median(de) + 1)
en = en + de
Qf, V, r, W = armar(en)
print("cobertura minima", W.min().round(2))
mano, hoja, cara = (r(V[k_]) for k_ in ("mano", "hoja", "cara"))
Qf[:, 23] = Qf[:, 21] + mano * 0.085
cen = Qf[:, 21] + mano * 0.075 + hoja * 0.15


# ---- frenos: mínimos locales de velocidad de la mano por golpe
def frenos(X, f):
    v = np.linalg.norm(np.gradient(X, axis=0), axis=1) * f
    q, _ = find_peaks(-v, prominence=0.35)
    return round(len(q) / (len(X) / f / 0.835), 1), v.max().round(1)


print(
    "frenos por golpe / vel max: antes",
    frenos(CS(np.arange(n), Q[:, 21])(tf), fps),
    "ahora",
    frenos(Qf[:, 21], fps),
    "video lento",
    frenos(CS(np.arange(len(J)), Js[:, 21])(np.arange(0, len(J) - 1, 0.3)), 400),
)
print("paleta vel max m/s", (np.linalg.norm(np.gradient(cen, axis=0), axis=1) * fps).max().round(1))
np.savez(TRABAJO / "toma-completa.npz", Q=Qf, mano=mano, hoja=hoja, cara=cara, cen=cen, FI=FI, en=en)
R = marco(Qf)
T = [-0.28, -0.22, -0.16, -0.1, -0.05, 0, 0.05, 0.1, 0.2]
fr = lambda v, t: U(
    np.mean([np.einsum("ji,j->i", R[int((k + t * 50) * FI)], v[int((k + t * 50) * FI)]) for k in en[1:-1]], 0)
).round(2)
print("t  antebrazo | mano | hoja  (derecha, arriba, adelante)")
[print(t, fr(Qf[:, 21] - Qf[:, 19], t), fr(mano, t), fr(hoja, t)) for t in T]
