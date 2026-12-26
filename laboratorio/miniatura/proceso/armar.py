"""Resuelve el peloteo de un golpe o una secuencia con la misma física de la prueba 1 y escribe sitio/datos/<nombre>.{bin,json}.

Un saque lleva su propia pelota (pelota_del_saque.py) y el rival espera en posición.

Uso: python3 armar.py nombre   (después de movimiento.py)
"""

import json, subprocess, sys
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.spatial.transform import Rotation as Ro
from golpes import GESTOS, SAQUES, SECUENCIAS
from medidas import *
from pelota_del_saque import del_saque
from rutas import FISICA, SITIO, TRABAJO

NOMBRE = sys.argv[1]
m, compuesto = np.load(TRABAJO / f"movimiento-{NOMBRE}.npz"), np.load(TRABAJO / f"compuesto-{NOMBRE}.npz")
K, FPS = int(m["K"]), int(m["FPS"])
PELOTA = 0.034  # radio en metros: grande, como en las ilustraciones; vuela con las medidas reales
ev = compuesto["toques"] % K
secuencia, saque = SECUENCIAS.get(NOMBRE), SAQUES.get(NOMBRE)
lugar = (secuencia or saque or GESTOS[NOMBRE])["lugar"]
en = lambda a, t: np.stack([np.interp(t % K, np.arange(K + 1), np.r_[a[:, c], a[:1, c]]) for c in range(3)], -1)
toca = np.array(
    [en(m["pal"], t) * ESCALA + en(m["cara"], t) * l * (0.024 * ESCALA + PELOTA) for t, l in zip(ev, compuesto["lado"])]
)
corre = np.array([lugar[0] - (toca[:, 0].max() + toca[:, 0].min()) / 2, 0, lugar[1] - toca[:, 2].mean()])
toca += corre


def peloteo():
    """Todos los tiros de un ciclo, de los dos jugadores, y en qué momento de su propio ciclo está el rival."""
    extra = {}
    if secuencia:
        # el rival hace la misma secuencia, un tiro después; en cada uno pega cuando le llega la pelota
        extra = dict(rival=((ev + compuesto["vuelo"]) % K).tolist(), giros=[d.get("giros") for d in secuencia["golpes"]])
    json.dump(
        dict(K=K, FPS=FPS, medio=float(np.median(np.diff(ev)) / 2), A=[dict(t=float(t), p=p.tolist()) for t, p in zip(ev, toca)])
        | extra,
        open(TRABAJO / "contactos.json", "w"),
    )
    r = subprocess.run(["node", str(FISICA), str(TRABAJO)], capture_output=True, text=True)
    print(r.stderr[-1700:])
    pel = json.load(open(TRABAJO / "pelota.json"))
    # en qué momento de su propio ciclo está el rival en cada momento del nuestro, sin tirones
    pares = (
        sorted(((t + v) % K, t) for t, v in zip(ev, compuesto["vuelo"])) if secuencia else [((t + pel["tau"]) % K, t) for t in ev]
    )
    x, y = (np.array(q, float) for q in zip(*sorted(pares)))
    y = np.unwrap(y, period=K)
    largo = np.r_[x[-2:] - K, x, x[:2] + K], np.r_[y[-2:] - K, y, y[:2] + K]
    return dict(pts=pel["pts"], golpes=pel["golpes"]), PchipInterpolator(*largo)(np.linspace(0, K, 129)) / K, [pel["dx"], 0, pel["dz"]]


def espera():
    """El rival se queda en posición: va y viene por el rato en que el que saca ya está listo."""
    a, b = compuesto["espera"] / K
    vueltas = round(K / FPS / (2 * (b - a) * K / FPS))
    return a + (b - a) * (0.5 - 0.5 * np.cos(np.linspace(0, 2 * np.pi * max(1, vueltas), 129)))


if saque:
    pelota = del_saque(saque, en(m["palma"], np.arange(0, K, 0.5)) * ESCALA + corre, toca[0], ev[0], float(compuesto["suelta"]), K, FPS, PELOTA)
    rival, mueve = espera(), [0, 0, 0]
else:
    pelota, rival, mueve = peloteo()
corre += mueve
P = m["P"][::2] * ESCALA + corre
Q = Ro.from_matrix(m["R"][::2].reshape(-1, 3, 3)).as_quat().reshape(len(P), -1, 4)
for k in range(1, len(Q)):
    Q[k][(Q[k] * Q[k - 1]).sum(1) < 0] *= -1
lo, hi = P.min((0, 1)), P.max((0, 1))
bin_ = ((P - lo) / (hi - lo) * 65535).round().astype(np.uint16).tobytes()
bin_ += b"\0" * (-len(bin_) % 4) + (Q * 32767).round().astype(np.int16).tobytes()
open(SITIO / f"datos/{NOMBRE}.bin", "wb").write(bin_)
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
        rival=rival.round(5).tolist(),
        nombres=compuesto["nombres"].tolist(),
        radio=PELOTA,
        pelota=pelota,
    )
    | (dict(agarre="saque") if saque else {}),
    open(SITIO / f"datos/{NOMBRE}.json", "w"),
    separators=(",", ":"),
)
print(
    "contactos",
    (toca + mueve).round(2).tolist(),
    "cadera z",
    P[:, 0, 2].min().round(2),
    P[:, 0, 2].max().round(2),
)
cerca = hojas[(hojas[:, 2] < 0.17) & (np.abs(hojas[:, 0]) < 0.9)]
print("paleta más baja sobre la mesa cm", ((cerca[:, 1].min() - 0.76) * 100).round() if len(cerca) else "no llega")
