"""Cuando arranca y cuando termina cada parte del cuerpo, en el video y en el personaje (milesimas respecto del golpe)."""

import acceso
import numpy as np
from scipy.ndimage import gaussian_filter1d as G
from scipy.interpolate import CubicSpline as CS
from comun import marco, eventos, U
from rutas import DATOS, TRABAJO

up = np.array([0, -1.0, 0])
S = {}
for n, f in (("camara lenta", 120.0),):
    S[n] = (np.load(DATOS / "cuerpo-en-camara-lenta.npz")["joints3d_nonparam"] / 1000, up, f)
S["frente crudo"] = (np.load(TRABAJO / "cuerpo-en-el-piso.npz")["Q"], -up, 50.0)
D = np.load(TRABAJO / "toma-completa.npz")
S["NUESTRO"] = (D["Q"], -up, 50.0 * int(D["FI"]))
R = {}
for n, (J, u, f) in S.items():
    J = CS(np.arange(len(J)) / f, J)(np.arange(0, (len(J) - 1) / f, 0.0025))
    J = G(J, 0.014 / 0.0025, axis=0)
    e, _ = eventos(J, u, 400.0, 2.0)
    x = J[:, 17] - J[:, 16]
    h = J[:, 2] - J[:, 1]
    g = lambda v: np.degrees(np.unwrap(np.arctan2(v @ np.cross(u, [0, 0, 1.0]), v[:, 2])))
    ys, yh = g(x), g(h)
    M = marco(G(J, 8, axis=0))
    b = np.einsum("nji,nj->ni", M, U(J[:, 21] - J[:, 17]))
    o = []
    for k in e:
        if k < 120 or k + 150 > len(J):
            continue
        w = np.arange(k - 110, k + 150)

        def t(y, p):
            z = y[w]
            s = np.sign(z[150] - z[60])
            z = z * s
            a = z[20:110].argmin() + 20
            b_ = z[110:].argmax() + 110
            q = (z - z[a]) / (z[b_] - z[a])
            i = np.where(q[a:] >= p)[0][0] + a
            return (i - 110) * 2.5

        hh = (J[:, 21] - J[:, 0]) @ u
        o.append(
            [
                t(ys, 0.1),
                t(ys, 0.5),
                t(ys, 0.9),
                t(yh, 0.1),
                t(yh, 0.5),
                t(yh, 0.9),
                t(hh, 0.1),
                t(hh, 0.5),
                t(hh, 0.9),
                t(b @ np.array([-1, 1, 0.0]), 0.1),
                t(b @ np.array([-1, 1, 0.0]), 0.5),
                t(b @ np.array([-1, 1, 0.0]), 0.9),
            ]
        )
    o = np.array(o)
    R[n] = o
    m = np.median(o, 0).round().astype(int)
    print(
        f"{n:13s} n={len(o)} hombros10/50/90 {m[:3]} cadera {m[3:6]} altura mano {m[6:9]} brazo/torso {m[9:]} | fin mano - fin hombros {np.median(o[:,8]-o[:,2]).round():.0f} ms"
    )
