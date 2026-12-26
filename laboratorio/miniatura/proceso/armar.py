"""Resuelve el peloteo de un golpe con la misma física de la prueba 1 y escribe sitio/datos/<golpe>.{bin,json}.

Uso: python3 armar.py golpe   (los de golpes.py)
"""

import json, subprocess, sys
import numpy as np
from scipy.spatial.transform import Rotation as Ro
from golpes import GOLPES
from medidas import *
from rutas import FISICA, SITIO, TRABAJO

GOLPE = sys.argv[1]
g = GOLPES[GOLPE]
m = np.load(TRABAJO / f"movimiento-{GOLPE}.npz")
K, FPS = int(m["K"]), int(m["FPS"])
PELOTA = 0.034  # radio en metros: grande, como en las ilustraciones; vuela con las medidas reales
ev = (m["EV"] - g["antes"]) % K
en = lambda a, t: np.stack([np.interp(t % K, np.arange(K + 1), np.r_[a[:, c], a[:1, c]]) for c in range(3)])
toca = np.array([en(m["pal"], t) * ESCALA + en(m["cara"], t) * g["cara"] * (0.024 * ESCALA + PELOTA) for t in ev])
corre = np.array([g["lugar"][0] - (toca[:, 0].max() + toca[:, 0].min()) / 2, 0, g["lugar"][1] - toca[:, 2].mean()])
toca += corre
json.dump(
    dict(K=K, FPS=FPS, medio=float(np.median(np.diff(ev)) / 2), A=[dict(t=float(t), p=p.tolist()) for t, p in zip(ev, toca)]),
    open(TRABAJO / "contactos.json", "w"),
)
r = subprocess.run(["node", str(FISICA), str(TRABAJO)], capture_output=True, text=True)
print(r.stderr[-1700:])
pel = json.load(open(TRABAJO / "pelota.json"))
corre += [pel["dx"], 0, pel["dz"]]
P = m["P"][::2] * ESCALA + corre
Q = Ro.from_matrix(m["R"][::2].reshape(-1, 3, 3)).as_quat().reshape(len(P), -1, 4)
for k in range(1, len(Q)):
    Q[k][(Q[k] * Q[k - 1]).sum(1) < 0] *= -1
lo, hi = P.min((0, 1)), P.max((0, 1))
bin_ = ((P - lo) / (hi - lo) * 65535).round().astype(np.uint16).tobytes()
bin_ += b"\0" * (-len(bin_) % 4) + (Q * 32767).round().astype(np.int16).tobytes()
open(SITIO / f"datos/{GOLPE}.bin", "wb").write(bin_)
hojas = m["pal"][::2] * ESCALA + corre
json.dump(
    dict(
        K=len(P),
        FPS=FPS // 2,
        total=K,
        huesos=P.shape[1],
        lo=lo.tolist(),
        hi=hi.tolist(),
        escala=ESCALA,
        impactos=[float(t) for t in ev],
        tau=pel["tau"],
        radio=PELOTA,
        pelota=dict(pts=pel["pts"], golpes=pel["golpes"]),
    ),
    open(SITIO / f"datos/{GOLPE}.json", "w"),
    separators=(",", ":"),
)
print(
    "contactos",
    (toca + [pel["dx"], 0, pel["dz"]]).round(2).tolist(),
    "cadera z",
    P[:, 0, 2].min().round(2),
    P[:, 0, 2].max().round(2),
)
cerca = hojas[(hojas[:, 2] < 0.17) & (np.abs(hojas[:, 0]) < 0.9)]
print("paleta más baja sobre la mesa cm", ((cerca[:, 1].min() - 0.76) * 100).round() if len(cerca) else "no llega")
