"""Resuelve el peloteo de un golpe o una secuencia con la misma física de la prueba 1 y escribe sitio/datos/<nombre>.{bin,json}.

Un saque lleva su propia pelota (pelota_del_saque.py) y el rival espera en posición. En un punto, además, la devuelve con el mismo golpe.
En una recepción el que saca es el rival, con el movimiento del saque. En un punto corto el rival hace la recepción, así que esa se arma antes.

Uso: python3 armar.py nombre   (después de movimiento.py)
"""

import json, subprocess, sys
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.spatial.transform import Rotation as Ro
from golpes import GESTOS, PUNTOS, PUNTOS_CORTOS, RECEPCIONES, SAQUES, SECUENCIAS
from medidas import *
from pelota_del_saque import LARGO, al_lugar, de_recepcion, del_punto, del_punto_corto, del_saque
from rutas import FISICA, SITIO, TRABAJO

NOMBRE = sys.argv[1]
m, compuesto = np.load(TRABAJO / f"movimiento-{NOMBRE}.npz"), np.load(TRABAJO / f"compuesto-{NOMBRE}.npz")
K, FPS = int(m["K"]), int(m["FPS"])
ev = compuesto["toques"] % K
VE = int(compuesto["corte"]) // 2 * 2 if "corte" in compuesto else K  # lo que se ve: un punto se corta antes de la vuelta al lugar
secuencia, punto, corto = SECUENCIAS.get(NOMBRE), PUNTOS.get(NOMBRE), PUNTOS_CORTOS.get(NOMBRE)
saque, recepcion = SAQUES.get((punto or corto)["saque"] if punto or corto else NOMBRE), RECEPCIONES.get(NOMBRE)
lugar = compuesto["lugar"] if recepcion else (secuencia or saque or GESTOS[NOMBRE])["lugar"]
en = lambda a, t: np.stack([np.interp(t % K, np.arange(K + 1), np.r_[a[:, c], a[:1, c]]) for c in range(3)], -1)
toca = np.array(
    [en(m["pal"], t) * ESCALA + en(m["cara"], t) * l * (GOMA + PELOTA) for t, l in zip(ev, compuesto["lado"])]
)
ref = toca[:1] if saque else toca  # en un saque manda dónde saca
corre = np.array([lugar[0] - (ref[:, 0].max() + ref[:, 0].min()) / 2, 0, lugar[1] - ref[:, 2].mean()])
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


def devuelve(k_rival, pega):
    """El rival espera moviéndose apenas, pega cuando le llega y vuelve a quedar en posición. pega: en qué muestra de lo suyo toca la pelota."""
    k = np.linspace(0, VE, 641)
    quieto = ev[0] + punto["rival"]["espera"] * FPS
    arranca = k_rival - (pega - quieto)
    vaiven = -0.05 * FPS * (1 - np.cos(2 * np.pi * (k - arranca) / FPS / 0.9))
    return np.where(k < arranca, quieto + vaiven, np.minimum(quieto + k - arranca, VE - 2)) / VE


def saca_el_rival():
    """La pelota desde la mano del rival, y él: saca y se queda en posición."""
    d = SAQUES[recepcion["saque"]]
    if "cae" in recepcion:
        d = al_lugar(d, recepcion["cae"])
    s, c = (np.load(TRABAJO / f"{que}-{recepcion['saque']}.npz") for que in ("movimiento", "compuesto"))
    pega = float(c["toques"][0])
    en_s = lambda a, t: np.stack([np.interp(t, np.arange(len(a)), a[:, i]) for i in range(3)], -1)
    suya = en_s(s["pal"], pega) * ESCALA + en_s(s["cara"], pega) * d["cara"] * (GOMA + PELOTA)
    va = np.array([d["lugar"][0] - suya[0], 0, d["lugar"][1] - suya[2]])
    pelota = de_recepcion(recepcion, d, en_s(s["palma"], np.arange(0, len(s["pal"]) - 1, 0.5)) * ESCALA + va, suya + va, pega, float(c["suelta"]), toca[0], ev[0], VE, FPS, PELOTA)
    k, (a, b) = np.linspace(0, VE, 641), c["espera"]
    espera_ = a + (b - a) * (0.5 - 0.5 * np.cos(np.maximum(k - a, 0) / FPS * 2 * np.pi / 1.4))
    return pelota, np.where(k < a, k, espera_) / int(s["K"])


def recibe_el_rival():
    """El punto corto: el rival hace la recepción ya armada. Su saque es el nuestro, así que los dos movimientos van juntos desde el principio."""
    d = json.load(open(SITIO / f"datos/{corto['recibe']}.json"))
    print("el rival toca", ((d["impactos"][0] - (ev[1] - corto["despues"] * FPS)) / FPS * 1000).round(1), "ms corrido")
    pelota = del_punto_corto(corto, (d["pelota"]["pts"], d["impactos"][0]), toca[1], ev[1], float(compuesto["suelta"]), VE, FPS, PELOTA)
    # cuando vuelve a la posición se queda moviéndose apenas
    k, a, b = np.linspace(0, VE, 641), d["impactos"][0] + 1.02 * FPS, d["total"] - 4
    espera_ = a + (b - a) * (0.5 - 0.5 * np.cos(np.maximum(k - a, 0) / FPS * 2 * np.pi / 1.4))
    return pelota, np.where(k < a, k, espera_) / d["total"]


corrido = [0, 0]
if corto:
    pelota, rival = recibe_el_rival()
    mueve = [0, 0, 0]
elif recepcion:
    pelota, rival = saca_el_rival()
    mueve = [0, 0, 0]
elif punto:
    pelota, k_rival, p = del_punto(punto, saque, en(m["palma"], np.arange(0, K, 0.5)) * ESCALA + corre, toca, ev, float(compuesto["suelta"]), K, VE, FPS, PELOTA)
    # la mano sube mientras pega: toca un poco antes o después que el que saca, según la altura a la que le llega
    cerca = ev[1] + np.arange(-10, 10, 0.25)
    suya = en(m["pal"], cerca) * ESCALA + corre + en(m["cara"], cerca) * compuesto["lado"][1] * (GOMA + PELOTA)
    i = np.abs(suya[:, 1] - p[1]).argmin()
    print("el rival toca", ((cerca[i] - ev[1]) / FPS * 1000).round(), "ms corrido, a", (np.abs(suya[i, 1] - p[1]) * 100).round(1), "cm de altura")
    rival, mueve = devuelve(k_rival, cerca[i]), [0, 0, 0]
    corrido = [p[0] + suya[i, 0], p[2] + LARGO + suya[i, 2]]  # cuánto se corre el rival para que la pelota le llegue a la paleta
    print("rival corrido cm", (np.array(corrido) * 100).round())
elif saque:
    pelota = del_saque(saque, en(m["palma"], np.arange(0, K, 0.5)) * ESCALA + corre, toca[0], ev[0], float(compuesto["suelta"]), K, FPS, PELOTA)
    rival, mueve = espera(), [0, 0, 0]
else:
    pelota, rival, mueve = peloteo()
corre += mueve
P = m["P"][:VE:2] * ESCALA + corre
Q = Ro.from_matrix(m["R"][:VE:2].reshape(-1, 3, 3)).as_quat().reshape(len(P), -1, 4)
for k in range(1, len(Q)):
    Q[k][(Q[k] * Q[k - 1]).sum(1) < 0] *= -1
lo, hi = P.min((0, 1)), P.max((0, 1))
bin_ = ((P - lo) / (hi - lo) * 65535).round().astype(np.uint16).tobytes()
bin_ += b"\0" * (-len(bin_) % 4) + (Q * 32767).round().astype(np.int16).tobytes()
open(SITIO / f"datos/{NOMBRE}.bin", "wb").write(bin_)
hojas = m["pal"][:VE:2] * ESCALA + corre
agarres = dict(agarres=[[0, "juego"]], mov_del_rival=recepcion["saque"]) if recepcion else {}
if saque:
    manos = ["juego", "comun", "juego"] if punto else ["juego"] if corto else ["juego", "saque"]
    agarres = dict(agarres=[[0, "saque"]] + [[float(k / VE), mano] for k, mano in zip(compuesto["agarres"], manos)])
    if corto:
        agarres |= dict(mov_del_rival=corto["recibe"])
json.dump(
    dict(
        K=len(P),
        FPS=FPS // 2,
        total=VE,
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
    | agarres
    | (dict(corrido=corrido, corta=True) if punto or recepcion or corto else {}),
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
