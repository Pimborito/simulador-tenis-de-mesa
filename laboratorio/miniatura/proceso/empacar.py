"""Junta el modelo y el movimiento para la página: a qué hueso sigue cada punto, la sombra propia y los archivos de sitio/datos/."""

import json
import numpy as np
import bpy  # tiene que ir antes que mathutils
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from scipy.sparse import coo_matrix
from medidas import *
from rutas import SITIO, TRABAJO

lista = json.load(open(TRABAJO / "modelo.json"))
D = np.load(TRABAJO / "modelo.npz")
mov = np.load(TRABAJO / "movimiento.npz")
sm = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
nH = len(HUESOS)
# el lugar de cada hueso en reposo
MARCO = {n: np.eye(3) for n in HUESOS}
SITIO_DE = {"cadera": CADERA, "lomo": CADERA + [0, 0.30, 0], "pecho": CADERA + [0, 0.60, 0], "cabeza": CABEZA}
for s in "DI":
    SITIO_DE["pie" + s] = extremo("pierna" + s)
    SITIO_DE["mano" + s] = np.zeros(3)  # las manos vienen en sus propios ejes
    for m in ("brazo" + s, "pierna" + s):
        for k, l in enumerate(lugares(m)):
            SITIO_DE[f"{m}{k}"], MARCO[f"{m}{k}"] = MIEMBROS[m]["nace"] + MIEMBROS[m]["va"] * l, eje(m)
for n, d in SUELTOS.items():
    SITIO_DE[n], MARCO[n] = SITIO_DE[d["de"]], MARCO[d["de"]]


def pesos(n):
    return np.zeros((n, nH), np.float32)


def en_cadena(P, m):
    """Cada punto sigue a los dos huesos entre los que cae, a lo largo del miembro."""
    s = (P - MIEMBROS[m]["nace"]) @ MIEMBROS[m]["va"]
    L = lugares(m)
    k = np.clip(np.searchsorted(L, s) - 1, 0, PASOS - 2)
    f = np.clip((s - L[k]) / (L[k + 1] - L[k]), 0, 1)
    W = pesos(len(P))
    i = np.arange(len(P))
    W[i, NUMERO[f"{m}0"] + k] = 1 - f
    W[i, NUMERO[f"{m}0"] + k + 1] = f
    return W, s


def vecinos(T, n):
    e = np.r_[T[:, :2], T[:, 1:], T[:, [0, 2]]]
    S = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr()
    S.data[:] = 1
    return S.multiply(1 / np.maximum(S.sum(1), 1)).tocsr()


def tronco(P):
    y = P[:, 1] - CADERA[1]
    W = pesos(len(P))
    a, b = sm(y, 0.0, 0.36), sm(y, 0.30, 0.66)
    W[:, NUMERO["cadera"]] = 1 - a
    W[:, NUMERO["lomo"]] = a * (1 - b)
    W[:, NUMERO["pecho"]] = a * b
    return W


def suelto(W, n, w):
    """Una parte del peso pasa a un hueso que cuelga."""
    W *= 1 - w[:, None]
    W[:, NUMERO[n]] += w


def remera(P, T):
    W = tronco(P)
    y = P[:, 1] - CADERA[1]
    f = 0.85 * (1 - sm(y, -0.08, 0.22))
    base = W * (1 - f[:, None])
    base[:, NUMERO["faldon"]] = f
    W = base
    for s, sg in (("D", 1), ("I", -1)):
        m = "brazo" + s
        A, d = en_cadena(P, m)
        r = np.linalg.norm(P - MIEMBROS[m]["nace"] - np.outer(d, MIEMBROS[m]["va"]), axis=1)
        k = sm(d, -0.10, 0.16) * sm(P[:, 0] * sg, 0.20, 0.40) * (1 - sm(r, 0.24, 0.34))
        W = W * (1 - k[:, None]) + A * k[:, None]
        suelto(W, "manga" + s, 0.8 * k * sm(d, 0.12, 0.33))
    S = vecinos(T, len(P))
    for _ in range(14):
        W = 0.4 * W + 0.6 * (S @ W)
    return W


def short(P, T):
    W = tronco(P)
    for s, sg in (("D", 1), ("I", -1)):
        m = "pierna" + s
        A, d = en_cadena(P, m)
        k = sm(d, -0.08, 0.15) * sm(P[:, 0] * sg, -0.012, 0.035)
        W = W * (1 - k[:, None]) + A * k[:, None]
        suelto(W, "ruedo" + s, 0.75 * k * sm(d, 0.12, 0.36))
    S = vecinos(T, len(P))
    for _ in range(5):
        W = 0.4 * W + 0.6 * (S @ W)
    return W


rng = np.random.RandomState(3)
rayos = rng.normal(size=(40, 3))
rayos /= np.linalg.norm(rayos, axis=1, keepdims=True)


def sombra_propia(piezas, alcance):
    """Cuánta luz llega a cada punto entre las piezas que se mueven juntas: oscurece los surcos del pelo y las juntas."""
    P = np.concatenate([D[f"{i}_P"] for i in piezas])
    N = np.concatenate([D[f"{i}_N"] for i in piezas])
    T, n = [], 0
    for i in piezas:
        T.append(D[f"{i}_T"] + n)
        n += len(D[f"{i}_P"])
    arbol = BVHTree.FromPolygons(P.tolist(), np.concatenate(T).tolist())
    luz = np.zeros(len(P))
    for k in range(len(P)):
        nn = N[k]
        o = Vector(P[k] + nn * 0.004)
        c = rayos @ nn
        a = b = 0.0
        for r, w in zip(rayos, c):
            if w < 0.05:
                continue
            h = arbol.ray_cast(o, Vector(r), alcance)[3]
            a += w * (1 if h is None else (h / alcance) ** 0.7)
            b += w
        luz[k] = a / b if b else 1
    sale, n = {}, 0
    for i in piezas:
        m = len(D[f"{i}_P"])
        sale[i] = luz[n : n + m]
        n += m
    return sale


de = lambda *ns: [i for i, x in enumerate(lista) if x["parte"] in ns]
CARA = ("rostro", "ojos", "cejas", "parpados", "boca", "pelo")
LUZ = {}
for quien in ("jugador", "rival"):
    LUZ |= sombra_propia(de(*[f"{quien}/{c}" for c in CARA]), 0.22)
LUZ |= sombra_propia(de("mano/paleta"), 0.12)
LUZ |= sombra_propia(de("mano/libre"), 0.12)
for h in ("pieD", "pieI"):
    LUZ |= sombra_propia([i for i in de("zapatilla") if lista[i]["hueso"] == h], 0.12)


def pieza(i):
    x = lista[i]
    P, N, T = D[f"{i}_P"], D[f"{i}_N"], D[f"{i}_T"]
    n = len(P)
    parte = x["parte"].split("/")[-1]
    if parte == "remera":
        W = remera(P, T)
    elif parte == "short":
        W = short(P, T)
    elif "miembro" in x:
        W, _ = en_cadena(P, x["miembro"])
    else:
        W = pesos(n)
        W[:, NUMERO[x["hueso"]]] = 1
        if parte == "pelo":
            r = np.linalg.norm((P - CABEZA) / [1, 1, 0.95], axis=1)
            suelto(W, "puntas", 0.95 * sm(r, 0.54, 0.80))
    k = np.argsort(-W, 1)[:, :4]
    w = np.take_along_axis(W, k, 1)
    w /= w.sum(1, keepdims=True)
    q = np.floor(w * 255 + 0.5)
    q[:, 0] += 255 - q.sum(1)
    tono = np.full(n, np.clip(x.get("tono", 1), 0, 2) / 2)
    pinta = D[f"{i}_pinta"].min(1) if f"{i}_pinta" in D else np.ones(n)
    tinte = x["tinte"].split()[0]
    if parte == "media" or (parte == "zapatilla" and tinte in ("remera", "marfil")):
        tinte = {"remera": "franja", "marfil": "cordon"}.get(tinte, tinte) if parte == "zapatilla" else "media"
    return dict(
        P=P,
        N=N,
        T=T,
        k=k,
        w=q,
        luz=LUZ.get(i, np.ones(n)),
        tono=tono,
        pinta=np.clip(pinta, 0, 1),
        tinte=tinte,
        parte=parte,
        lado=x.get("lado", 0),
    )


def grupo(nombre, piezas, bin_):
    """Un dibujo por tejido: todas las piezas del mismo material van juntas."""
    sale = {}
    for i in piezas:
        p = pieza(i)
        clave = p["tinte"] + ({-1: "I", 1: "D"}[p["lado"]] if p["parte"] in ("ojos", "cejas", "parpados") else "")
        sale.setdefault(clave, []).append(p)
    meta = []
    for clave, ps in sale.items():
        P = np.concatenate([p["P"] for p in ps])
        lo, hi = P.min(0), P.max(0)
        hi = np.maximum(hi, lo + 1e-5)
        T, n = [], 0
        for p in ps:
            T.append(p["T"] + n)
            n += len(p["P"])
        T = np.concatenate(T)
        N = np.concatenate([p["N"] for p in ps])
        extra = np.stack([np.concatenate([p[c] for p in ps]) for c in ("luz", "tono", "pinta")] + [np.ones(n)], 1)
        m = dict(
            tejido=clave.rstrip("DI") if clave[-1] in "DI" else clave,
            clave=clave,
            n=n,
            lo=lo.round(6).tolist(),
            hi=hi.round(6).tolist(),
            partes=sorted({p["parte"] for p in ps}),
        )
        for c, a in (
            ("pos", ((P - lo) / (hi - lo) * 65535).round().astype(np.uint16)),
            ("nor", np.c_[(N * 127).round(), np.zeros(n)].astype(np.int8)),
            ("extra", (extra * 255).round().clip(0, 255).astype(np.uint8)),
            ("huesos", np.concatenate([p["k"] for p in ps]).astype(np.uint8)),
            ("pesos", np.concatenate([p["w"] for p in ps]).astype(np.uint8)),
            ("caras", T.ravel().astype(np.uint32)),
        ):
            while len(bin_) % 4:
                bin_.append(0)
            m[c] = [len(bin_), int(a.size)]
            bin_.extend(a.tobytes())
        meta.append(m)
    return meta


bin_ = bytearray()
meta = dict(huesos=HUESOS, cabeza=CABEZA.tolist(), grupos={})
comunes = de("remera", "short", "piel", "media", "zapatilla", "munequera", "mano/paleta", "mano/libre")
meta["grupos"]["cuerpo"] = grupo("cuerpo", comunes, bin_)
for quien in ("jugador", "rival"):
    meta["grupos"][quien] = grupo(quien, de(*[f"{quien}/{c}" for c in CARA]), bin_)
meta["reposo"] = [np.r_[MARCO[n].T.ravel(), SITIO_DE[n]].round(6).tolist() for n in HUESOS]
open(SITIO / "datos/modelo.bin", "wb").write(bin_)
json.dump(meta, open(SITIO / "datos/modelo.json", "w"), separators=(",", ":"))
for g, ms in meta["grupos"].items():
    print(g, {m["clave"]: m["n"] for m in ms})
print("modelo MB", round(len(bin_) / 1e6, 2))
