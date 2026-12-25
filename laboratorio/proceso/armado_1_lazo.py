"""Elige el tramo de golpes que se repite sin salto y lo lleva a ejes de mesa (x derecha, y arriba, -z hacia el rival)."""

import numpy as np
from scipy.interpolate import CubicSpline as CS
from rutas import TRABAJO
from toma import TOMA

D = np.load(TRABAJO / "toma-completa.npz")
FI = int(D["FI"])
n = (len(D["Q"]) - 1) // FI + 1
t = np.arange(len(D["Q"])) / FI
en = D["en"]
ap = np.load(TRABAJO / "cuerpo-en-el-piso.npz")["ap"][:, :n].astype(float)
az = np.radians(TOMA["direccion_de_camara"])
rt = np.array([np.cos(az), 0, np.sin(az)])
fw = np.array([np.sin(az), 0, -np.cos(az)])
B = np.stack([rt, [0, 1, 0], -fw])
tr = lambda v: v @ B
Q = tr(D["Q"])
V = {k: tr(D[k]) for k in ("mano", "hoja", "cara", "cen")}
SQ = CS(t, Q)
SV = {k: CS(t, v) for k, v in V.items()}
print(
    "eventos",
    en,
    "direccion del golpe (paleta en impacto)",
    [(SV["cen"](e, 1) * TOMA["cuadros_por_segundo"]).round(1).tolist() for e in en[1:4]],
)
best = []
for i in range(1, len(en)):
    for j in range(i + 4, len(en)):
        if en[i] < 22:
            continue
        o = np.arange(-20, 1, 2.0)
        a, b = SQ(en[i] + o), SQ(en[j] + o)
        r = (a[:, :1] - b[:, :1]) * [1, 0, 1]
        best.append((np.linalg.norm(a - b, axis=2).mean(), np.linalg.norm(r[:, 0], axis=1).mean(), i, j))
print([(round(a, 3), round(b, 3), i, j) for a, b, i, j in sorted(best)])
_, _, i, j = min(best)
L = en[j] - en[i]
FPS = 200
K = int(round(L / TOMA["cuadros_por_segundo"] * FPS))
tt = en[i] + np.arange(K) / K * L
W = 20.0
w = np.clip((tt - (en[j] - W)) / W, 0, 1)
w = w**3 * (w * (6 * w - 15) + 10)
mz = lambda S: (1 - w).reshape((-1,) + (1,) * (S(0.0).ndim)) * S(tt) + w.reshape((-1,) + (1,) * (S(0.0).ndim)) * S(tt - L)
q = mz(SQ)
v = {k: mz(S) for k, S in SV.items()}
A = np.stack([(1 - w) * np.interp(tt, np.arange(n), a) + w * np.interp(tt - L, np.arange(n), a) for a in ap]) > 0.75
U = lambda x: x / np.linalg.norm(x, axis=-1, keepdims=True)
v = {k: (U(x) if k != "cen" else x) for k, x in v.items()}
con = np.array([(e - en[i]) / L * K for e in en[i:j]])
print("lazo golpes", i, j, "segundos", L / TOMA["cuadros_por_segundo"], "K", K, "eventos", con.round(1))
np.savez(TRABAJO / "lazo.npz", q=q, ap=A, ev=con, K=K, FPS=FPS, **v)
print("recorrido cadera", np.ptp(q[:, 0], 0).round(2), "cen en eventos", v["cen"][con.round().astype(int) % K].round(2).tolist())
