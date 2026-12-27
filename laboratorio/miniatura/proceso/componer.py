"""Prepara el movimiento de un golpe o de una secuencia. Uso: python3 componer.py nombre   ->  trabajo/compuesto-<nombre>.npz

Lee los lazos capturados, los lleva al tamaño de la miniatura, corrige la postura, aplica las variantes y engancha un golpe con otro. El
resultado tiene siempre la misma forma: articulaciones, hoja, apoyos y toques, en un ciclo de 200 muestras por segundo.
"""

import sys
import numpy as np
from scipy.interpolate import CubicSpline, PchipInterpolator
from scipy.ndimage import gaussian_filter1d as G
from scipy.spatial.transform import Rotation as Ro
from medidas import *
from golpes import GESTOS, PUNTOS, PUNTOS_CORTOS, RECEPCIONES, SALTO, SAQUES, SECUENCIAS, VARIANTES
from pelota_del_saque import al_lugar, llega_a
from rutas import CAPTURA, TRABAJO

FPS = 200
N = "cadera musloI musloD col1 rodI rodD col2 tobI tobD col3 punI punD cuello clI clD cabeza homI homD codI codD munI munD dedI dedD".split()
J = {n: i for i, n in enumerate(N)}
PIES = [J[n] for n in ("rodI", "rodD", "tobI", "tobD", "punI", "punD")]
CUERPO = [i for i in range(24) if i not in PIES]
BRAZO = [J[n] for n in ("codD", "munD", "dedD")]
un = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True)
sm = lambda x: (lambda t: t**3 * (t * (6 * t - 15) + 10))(np.clip(x, 0, 1))
loma = lambda f, c, a: np.exp(-(((f - c) / a) ** 2))


def girar(v, eje, ang):
    """Gira vectores alrededor de un eje; ang en radianes, uno por muestra."""
    forma = v.shape
    v = v.reshape(len(v), -1, 3)
    r = Ro.from_rotvec(np.broadcast_to(eje, (len(v), 3)) * np.asarray(ang)[:, None]).as_matrix()
    return np.einsum("kij,knj->kni", r, v).reshape(forma)


# ---------------------------------------------------------------- un gesto capturado
def leer(nombre):
    """El lazo en unidades de la miniatura, con el piso en su lugar y la postura corregida."""
    g = GESTOS[nombre]
    z = np.load(CAPTURA / g["lazo"])
    m = a_la_miniatura(z)
    del m["esc"]
    acomodar(m["q"], **g.get("postura", {}))
    return dict(m, K=int(z["K"]), toques=z["ev"] - g["antes"])


def a_la_miniatura(z):
    q, ap = z["q"].astype(float), z["ap"].astype(float)
    largo = lambda a, b: np.median(np.linalg.norm(q[:, J[a]] - q[:, J[b]], axis=1))
    esc = sum(MIEMBROS["piernaD"]["largos"]) / np.mean(
        [largo("muslo" + s, "rod" + s) + largo("rod" + s, "tob" + s) for s in "DI"]
    )
    alto = np.median(np.r_[q[ap[0] > 0.5, J["tobI"], 1], q[ap[1] > 0.5, J["tobD"], 1]])
    lleva = lambda p: (p - [0, alto, 0]) * esc + [0, TOBILLO, 0]
    return dict(q=lleva(q), cen=lleva(z["cen"]), hoja=z["hoja"], cara=z["cara"], ap=ap.T, esc=esc)


def acomodar(q, giro=0, ancho=None, atras=None):
    """Cambia dónde pisa sin tocar el torso ni los brazos. Los pies se corren siempre lo mismo: si estaban apoyados, siguen quietos."""
    medio = (q[:, J["tobI"]] + q[:, J["tobD"]]).mean(0) / 2 * [1, 0, 1]
    r = Ro.from_euler("y", giro, degrees=True).as_matrix()
    q[:, PIES] = (q[:, PIES] - medio) @ r.T + medio
    pelvis = (q[:, [J["musloI"]]] + q[:, [J["musloD"]]]) / 2
    q[:, [J["musloI"], J["musloD"]]] = (q[:, [J["musloI"], J["musloD"]]] - pelvis) @ r.T + pelvis
    d = (q[:, J["tobD"]] - q[:, J["tobI"]]).mean(0)
    falta = np.array([0 if ancho is None else ancho / ESCALA - d[0], 0, 0 if atras is None else atras / ESCALA - d[2]])
    for s, signo in (("D", 0.5), ("I", -0.5)):
        for n, parte in (("tob", 1), ("pun", 1), ("rod", 0.5)):
            q[:, J[n + s]] += falta * signo * parte


# ---------------------------------------------------------------- las variantes
def rumbo(q):
    """Hacia dónde mira el pecho, en radianes."""
    d = q[:, J["homD"]] - q[:, J["homI"]]
    return np.unwrap(np.arctan2(-d[:, 2], d[:, 0]))


def mover_mano(m, d):
    """Corre la mano que pega girando el brazo entero desde el hombro: conserva los largos y el gesto de la muñeca."""
    hom = m["q"][:, J["homD"]]
    a = m["q"][:, J["munD"]] - hom
    b = a + d
    eje = np.cross(a, b)
    s = np.linalg.norm(eje, axis=1)
    ang = np.arctan2(s, (a * b).sum(1))
    eje = eje / np.maximum(s, 1e-9)[:, None]
    m["q"][:, BRAZO] = girar(m["q"][:, BRAZO] - hom[:, None], eje, ang) + hom[:, None]
    m["cen"] = girar(m["cen"] - hom, eje, ang) + hom
    for k in ("hoja", "cara"):
        m[k] = girar(m[k], eje, ang)


def variar(m, f, cara, baja=0, sube=0, toca=0, inclina=0, avanza=0, abre=0, torso=1, brazo=1, **_):
    """f: la fase de cada muestra, 0 en el toque."""
    q, cerca, k0 = m["q"], 1 - sm((abs(f) - 0.28) / 0.17), abs(f).argmin()
    if torso != 1:
        y = rumbo(q)
        mas = (torso - 1) * (y - y[k0 - 45 : k0 + 25].mean()) * cerca
        pie = q[:, J["cadera"]].copy()
        for i in CUERPO:
            parte = {"cadera": 0.3, "musloI": 0.3, "musloD": 0.3, "col1": 0.45, "col2": 0.7}.get(N[i], 1)
            q[:, i] = girar(q[:, i] - pie, [0, 1, 0], mas * parte) + pie
        m["cen"] = girar(m["cen"] - pie, [0, 1, 0], mas) + pie
        for k in ("hoja", "cara"):
            m[k] = girar(m[k], [0, 1, 0], mas)
    if brazo != 1:
        a = q[:, J["munD"]] - q[:, J["homD"]]
        mover_mano(m, (brazo - 1) * (a - a[k0]) * cerca[:, None])
    if inclina:
        a = q[:, J["munD"]] - q[:, J["homD"]]
        r = Ro.from_euler("x", inclina, degrees=True).as_matrix()
        mover_mano(m, (a - a[k0]) @ (r - np.eye(3)).T * cerca[:, None])
    if sube or toca:
        d = sube / ESCALA * (loma(f, 0.17, 0.12) - loma(f, -0.2, 0.13)) + toca / ESCALA * loma(f, -0.05, 0.11)
        mover_mano(m, np.stack([0 * d, d, 0.35 * np.maximum(d, 0)], 1))
    if baja:
        d = -baja / ESCALA * (loma(f, -0.2, 0.16) + 0.45 * loma(f, 0.0, 0.13) - 0.3 * loma(f, 0.2, 0.12))
        q[:, CUERPO, 1] += d[:, None]
        m["cen"][:, 1] += d
    if avanza:
        d = avanza / ESCALA * loma(f, 0.06, 0.2)
        q[:, CUERPO, 2] -= d[:, None]
        m["cen"][:, 2] -= d
    if abre:
        n = m["cara"][k0] * cara
        lado = np.sign(np.cross(m["hoja"][k0], n)[1])  # para qué lado hay que girar para que la cara mire más arriba
        m["cara"] = girar(m["cara"], m["hoja"], np.radians(abre) * lado * loma(f, 0.0, 0.16))


# ---------------------------------------------------------------- el enganche
PASE = (-0.25, 0.25)  # de cuándo a cuándo dura el pase, en partes del tiempo entre toques; 0 es la mitad del camino


def tomar(g, d):
    """Una repetición de la captura con su propio tiempo: función de segundos (en muestras) desde el toque."""
    K, t0 = g["K"], g["toques"][d["toma"]]
    ev = np.r_[g["toques"], g["toques"][0] + K]
    P = np.median(np.diff(ev))
    ciclo = {
        k: CubicSpline(np.arange(K + 1), np.concatenate([v, v[:1]]), bc_type="periodic")
        for k, v in g.items()
        if k in "q cen hoja cara ap".split()
    }
    espera = GESTOS[d["gesto"]].get("espera", 0.5) * P
    var = VARIANTES[d["variante"]][d["gesto"]] if "variante" in d else {}

    def dar(t, antes, despues):
        # al pegar va a su ritmo; lo que sobra o falta de tiempo se reparte en el resto
        v = var.get("apuro", 1)
        x = np.array([-1.4 * antes, -antes / 2, -0.09 * P, 0, 0.09 * P, despues / 2, 1.4 * despues])
        y = np.array(
            [
                -P / 2 - 0.9 * antes,
                -P / 2,
                -0.09 * P * v,
                0,
                0.09 * P * v,
                espera,
                espera + 0.9 * despues * (espera / P if espera < P / 2 else 1),
            ]
        )
        fino = np.arange(x[0], x[-1])
        tau = np.interp(t, fino, G(PchipInterpolator(x, y)(fino), 7, mode="nearest"))
        m = {k: s((t0 + tau) % K) for k, s in ciclo.items()}
        variar(m, tau / P, GESTOS[d["gesto"]]["cara"], **var)
        return m

    return dar, var


def saltar(t, desde, va, dura=SALTO["dura"]):
    """Un salto de costado. t: segundos; va: metros, con signo. Devuelve cuánto avanzó cada pie (0 a 1), cuánto se levanta cada uno, talón y punta, y
    cuánto sube la cadera. El primero de cada par es el pie izquierdo."""
    u = (t - desde) / dura
    avanza, alto = [], []
    for lado in "ID":
        a, b = SALTO["va" if (lado == "D") == (va > 0) else "empuja"]
        x = np.clip((u - a) / (b - a), 0, 1)
        avanza.append(x * x * (3 - 2 * x))
        alto.append(np.stack([np.sin(np.pi * x**0.8), np.sin(np.pi * x**1.2)]) * SALTO["pie"])
    fuerza = np.clip(abs(va) / 0.45, 0.45, 1)  # para correrse poco alcanza con un saltito
    cadera = SALTO["cadera"] * loma(u, 0.52, 0.30) - SALTO["hunde"] * (loma(u, -0.12, 0.22) + loma(u, 1.22, 0.26))
    return avanza, [a * fuerza / ESCALA for a in alto], cadera * fuerza / ESCALA


def correrse(q, cen, toques, lugares, K):
    """Lleva cada golpe a su lugar, saltando de costado entre uno y otro. El tronco y los brazos solo se trasladan. Cambia q y cen y devuelve los
    apoyos."""
    n, k, aca = len(toques), np.arange(K), [1, 0, 1]
    antes = q.copy()
    rod, tob, pun = ([J[c + s] for s in "ID"] for c in ("rod", "tob", "pun"))
    plano = [un(G((antes[:, pun[s]] - antes[:, tob[s]]) * aca, 6, axis=0, mode="wrap")) for s in (0, 1)]
    largo = [np.linalg.norm((antes[:, pun[s]] - antes[:, tob[s]]) * aca, axis=1, keepdims=True) for s in (0, 1)]
    talon = [np.clip(antes[:, tob[s], 1] - antes[:, pun[s], 1] - (TOBILLO - PUNTA), 0, 0.22) for s in (0, 1)]
    bola = [antes[:, tob[s]] * aca + 0.20 * plano[s] for s in (0, 1)]
    pisa = lambda s, i: bola[s][int(toques[i % n] - 0.04 * FPS) % K] + [lugares[i % n], 0, 0]
    donde, alto, ap, sube = np.zeros((2, K, 3)), np.zeros((2, 2, K)), np.ones((K, 2)), np.zeros(K)
    cadera = antes[:, J["cadera"], 1]
    for i in range(n):
        T = (toques[(i + 1) % n] - toques[i]) % K / FPS
        t = ((k - toques[i]) % K) / FPS
        este = t < T
        va = (lugares[(i + 1) % n] - lugares[i]) * ESCALA
        saltos = 1 if abs(va) <= SALTO["largo"] else 2
        cae = T - SALTO["cae"]
        lugar = [np.broadcast_to(pisa(s, i), (K, 3)).copy() for s in (0, 1)]
        # la cadera de la captura ya trae su propio saltito, a otro tiempo: se cambia por el de este salto
        a, b = (cadera[int(toques[i] + x * FPS) % K] for x in (0.14, T - 0.12))
        manda = sm((t - 0.14) / 0.12) * (1 - sm((t - T + 0.24) / 0.12))
        este_sube = (a + (b - a) * np.clip((t - 0.14) / (T - 0.26), 0, 1) - cadera) * manda
        for m in range(saltos):
            avanza, levanta, arriba = saltar(t, cae - (saltos - m) * SALTO["dura"] - (saltos - 1 - m) * 0.04, va / saltos)
            este_sube = este_sube + arriba
            for s in (0, 1):
                lugar[s] += (pisa(s, i + 1) - pisa(s, i)) / saltos * avanza[s][:, None]
                alto[s] += np.where(este, levanta[s], 0)
                ap[este & (avanza[s] > 0) & (avanza[s] < 1), s] = 0
        sube += np.where(este, este_sube, 0)
        for s in (0, 1):
            donde[s][este] = lugar[s][este]
    # el cuerpo va siempre entre los dos pies
    corre = G(np.mean([(donde[s] - bola[s])[:, 0] for s in (0, 1)], 0), 0.03 * FPS, mode="wrap")
    sube = G(sube, 0.015 * FPS, mode="wrap")
    for s in (0, 1):
        q[:, tob[s]] = donde[s] - 0.20 * plano[s]
        q[:, tob[s], 1] = TOBILLO + talon[s] + alto[s][0]
        q[:, pun[s]] = donde[s] + (largo[s] - 0.20) * plano[s]
        q[:, pun[s], 1] = PUNTA + alto[s][1]
        q[:, rod[s]] = antes[:, rod[s]] + (q[:, tob[s]] - antes[:, tob[s]]) * 0.5
        q[:, rod[s], 0] += corre * 0.5
        q[:, rod[s], 1] += sube * 0.5
    q[:, CUERPO, 0] += corre[:, None]
    q[:, CUERPO, 1] += sube[:, None]
    cen[:, 0] += corre
    cen[:, 1] += sube
    return ap


def enganchar(seq):
    golpes = seq["golpes"]
    n = len(golpes)
    entre = np.array([(d["vuelo"] + d["vuelta"]) * FPS for d in golpes])
    toques = np.r_[0, np.cumsum(entre)][:-1]
    K = int(round(entre.sum()))
    toques, entre = toques * K / entre.sum(), entre * K / entre.sum()
    gestos = {g: leer(g) for g in {d["gesto"] for d in golpes}}
    partes = []
    for i, d in enumerate(golpes):
        antes, despues = entre[i - 1], entre[i]
        t = np.arange(np.ceil(-antes * 0.95), np.floor(despues * 0.95) + 1)
        dar, var = tomar(gestos[d["gesto"]], d)
        m = dar(t, antes, despues)
        # todos se paran en el mismo lugar: el medio de los pies mientras pega
        base = m["q"][(t > -0.3 * antes) & (t < 0.3 * despues)][:, [J["tobI"], J["tobD"]]].mean((0, 1)) * [1, 0, 1]
        base[2] += d.get("adelante", 0) / ESCALA
        m["q"] -= base
        m["cen"] -= base
        partes.append(dict(m, t=t, k=(np.round(toques[i]) + t).astype(int), antes=antes, despues=despues, var=var))
    # pesos: el cuerpo pasa de a poco; los pies dan un paso, primero uno y después el otro
    q, ap = np.zeros((K, 24, 3)), np.zeros((K, 2))
    suma = {k: np.zeros((K, 3)) for k in ("cen", "hoja", "cara")}
    alza = np.zeros((K, 2))
    LADO = {**{J[n + "I"]: 0 for n in ("rod", "tob", "pun")}, **{J[n + "D"]: 1 for n in ("rod", "tob", "pun")}}

    pases = [GESTOS[d["gesto"]].get("suelta", PASE) for d in golpes]  # el de cada golpe con el siguiente

    def rampa(x, largo, pase, a=0, b=1):
        """De 0 a 1 en la parte del pase que va de a a b; x son muestras desde la mitad del camino."""
        return sm(((x / largo - pase[0]) / (pase[1] - pase[0]) - a) / (b - a))

    TURNO = {"primero": (0.0, 0.56), "segundo": (0.44, 1.0)}
    va_a_la_derecha = [
        partes[(i + 1) % n]["q"][:, J["cadera"], 0].mean() > partes[i]["q"][:, J["cadera"], 0].mean() for i in range(n)
    ]
    for i, m in enumerate(partes):
        entra, sale = m["t"] + m["antes"] / 2, m["t"] - m["despues"] / 2
        llega, va = pases[i - 1], pases[i]
        w = rampa(entra, m["antes"], llega) * (1 - rampa(sale, m["despues"], va))
        np.add.at(q, (m["k"][:, None] % K, np.array(CUERPO)[None]), m["q"][:, CUERPO] * w[:, None, None])
        for k in suma:
            np.add.at(suma[k], m["k"] % K, m[k] * w[:, None])
        for s in (0, 1):
            turno = lambda derecha: TURNO["primero" if (s == 1) == derecha else "segundo"]
            wp = rampa(entra, m["antes"], llega, *turno(va_a_la_derecha[i - 1])) * (
                1 - rampa(sale, m["despues"], va, *turno(va_a_la_derecha[i]))
            )
            los = [j for j, l in LADO.items() if l == s]
            np.add.at(q, (m["k"][:, None] % K, np.array(los)[None]), m["q"][:, los] * wp[:, None, None])
            np.add.at(ap[:, s], m["k"] % K, np.clip(m["ap"][:, s], 0, 1) * wp)
            # el paso: el pie se levanta según cuánto se tiene que correr
            sig = partes[(i + 1) % n]
            ini, fin = m["despues"] * (0.5 + va[0] + np.array(turno(va_a_la_derecha[i])) * (va[1] - va[0]))
            tob = J["tobI"] if s == 0 else J["tobD"]
            de = m["q"][np.abs(m["t"] - ini).argmin(), tob]
            a = sig["q"][np.abs(sig["t"] - (fin - m["despues"])).argmin(), tob]
            dist = np.linalg.norm((a - de)[[0, 2]])
            x = (m["t"] - ini) / (fin - ini)
            medio = (x > 0) & (x < 1)
            np.maximum.at(alza[:, s], m["k"][medio] % K, min(0.10, 0.28 * dist) * np.sin(np.pi * x[medio]) ** 2)
            if dist > 0.03:
                ap[m["k"][medio] % K, s] = 0
            print(f"  paso {'ID'[s]} después de {golpes[i]['nombre']}: {dist * ESCALA * 100:.0f} cm")
    if any("corrido" in d for d in golpes):
        ap = correrse(q, suma["cen"], toques, [d.get("corrido", 0) / ESCALA for d in golpes], K)
        alza[:] = 0
    for j, s in LADO.items():
        if N[j][:3] != "rod":
            q[:, j, 1] += alza[:, s]
    hoja = un(suma["hoja"])
    cara = un(suma["cara"] - hoja * (suma["cara"] * hoja).sum(1, keepdims=True))
    return dict(
        q=q,
        cen=suma["cen"],
        hoja=hoja,
        cara=cara,
        ap=ap,
        K=K,
        toques=toques,
        lado=[GESTOS[d["gesto"]]["cara"] for d in golpes],
        alto=[p["var"].get("alto", GESTOS[d["gesto"]].get("alto", 0)) for p, d in zip(partes, golpes)],
        justo=[p["var"].get("justo", False) for p in partes],
        nombres=[d["nombre"] for d in golpes],
        vuelo=[d["vuelo"] * FPS for d in golpes],
    ) | (dict(corre=True) if any("corrido" in d for d in golpes) else {})


def repetir(nombre):
    g, n = leer(nombre), None
    n = len(g["toques"])
    entre = np.median(np.diff(g["toques"]))
    return g | dict(
        lado=[GESTOS[nombre]["cara"]] * n, alto=[GESTOS[nombre].get("alto", 0)] * n, justo=[False] * n, nombres=[f"Golpe {i + 1}" for i in range(n)], vuelo=[entre / 2] * n
    )  # fmt: skip


# ---------------------------------------------------------------- un saque
def alejar(m, desde, cuanto):
    """Después de sacar se aparta más de la mesa: cada pie, solo mientras da su paso, y el cuerpo con ellos."""
    avance = []
    for s in "DI":
        v = np.linalg.norm(np.gradient(m["q"][:, J["tob" + s]][:, [0, 2]], axis=0), axis=1)
        v = np.where(np.arange(len(v)) > desde, np.maximum(v - 0.25 * v[desde:].max(), 0), 0)  # lo lento es apoyo
        avance.append(np.cumsum(v) / v.sum())
        for n in ("rod", "tob", "pun"):
            m["q"][:, J[n + s], 2] += cuanto * avance[-1]
    w = cuanto * G(np.mean(avance, 0), 12, mode="nearest")
    m["q"][:, CUERPO, 2] += w[:, None]
    m["cen"][:, 2] += w


def sacar(d):
    """El saque capturado, la espera en posición y la vuelta al lugar, en un ciclo."""
    z = np.load(CAPTURA / d["lazo"])
    m = a_la_miniatura(z)
    alejar(m, int(z["toca"]), d["aleja"] / ESCALA)
    n, quieto, listo, vuelve = len(m["q"]), *(int(d[k] * FPS) for k in ("quieto", "listo", "vuelve"))
    K, fin = quieto + n + listo + vuelve, quieto + n
    toca, suelta = quieto + float(z["toca"]), quieto + float(z["suelta"])
    s = np.arange(K)
    x = np.clip((s - fin - listo) / vuelve, 0, 1)  # la vuelta, de 0 a 1

    # antes y después de lo capturado sigue de largo cada vez más despacio, como si durara unas muestras más
    medio = np.clip(s - quieto, 0, n - 1)
    sigue = lambda x, cuanto: cuanto * (1 - np.exp(-np.maximum(x, 0) / cuanto))
    pasa = sigue(s - fin + 1, 8) - sigue(quieto - s, 6)  # muestras de más, con signo

    def seguir(v):
        """Lo capturado, la espera y la vuelta a como empezó."""
        forma = (-1,) + (1,) * (v.ndim - 1)
        antes, despues = (v[8] - v[0]) / 8, (v[-1] - v[-9]) / 8
        q = v[medio] + pasa.reshape(forma) * np.where((s < quieto).reshape(forma), antes, despues)
        w = sm(x).reshape(forma)
        return q * (1 - w) + q[0] * w

    q, cen = seguir(m["q"]), seguir(m["cen"])
    # la paleta gira por el camino más corto
    M = Ro.from_matrix(np.stack([np.cross(m["cara"], m["hoja"]), m["cara"], m["hoja"]], 2))
    antes, despues = ((M[i].inv() * M[f]).as_rotvec() / 8 for i, f in ((0, 8), (-9, -1)))
    H = M[medio] * Ro.from_rotvec(pasa[:, None] * np.where((s < quieto)[:, None], antes, despues))
    a, b = H[fin + listo - 1], H[0]
    vuelta = a * Ro.from_rotvec((a.inv() * b).as_rotvec() * sm(x)[:, None])
    H = np.where((x > 0)[:, None, None], vuelta.as_matrix(), H.as_matrix())
    # en posición de juego la paleta queda nivelada: en el video ya la bajó para esperar
    hoja = un(np.array(d["en_juego"]["hoja"]))
    cara = np.array(d["en_juego"]["cara"])
    cara = un(cara - hoja * (cara @ hoja))
    juego = Ro.from_matrix(np.stack([np.cross(cara, hoja), cara, hoja], 1))
    agarra = toca + d["agarra"] * FPS
    lista = sm((s - agarra + 10) / 70) * (1 - sm((x - 0.1) / 0.5))
    H = Ro.from_matrix(H)
    H = (H * Ro.from_rotvec((H.inv() * juego).as_rotvec() * lista[:, None])).as_matrix()
    # y vuelve a cerrar la mano sobre el mango; mientras camina la suelta otra vez
    suelta_mano = fin + listo + int(0.45 * vuelve)
    en_mano = sm((s - agarra + 24) / 48) * (1 - sm((s - suelta_mano + 24) / 48))
    puno = MUNECAS["saque"] + (MUNECAS["juego"] - MUNECAS["saque"]) * en_mano[:, None]
    # mientras espera, respira: el peso va de un pie al otro
    vaiven = sm((s - fin + 20) / 60) * (1 - sm(x * 3))
    baja = 0.03 * vaiven * np.sin((s - fin) / FPS * 2 * np.pi * 1.5) ** 2
    q[:, CUERPO, 1] -= baja[:, None]
    cen[:, 1] -= baja
    # vuelve caminando: el derecho da dos pasos y el izquierdo uno en el medio
    ap = np.concatenate([np.repeat(m["ap"][:1], quieto, 0), m["ap"], np.ones((listo + vuelve, 2))])
    for lado, pasos in (("D", ((0.0, 0.36), (0.56, 0.92))), ("I", ((0.28, 0.64),))):
        los = [J[k + lado] for k in ("rod", "tob", "pun")]
        w = sum(sm((x - i) / (f - i)) for i, f in pasos) / len(pasos)
        alza = sum(np.sin(np.pi * np.clip((x - i) / (f - i), 0, 1)) ** 2 for i, f in pasos)
        for k in los:
            ida, vta = q[fin + listo - 1, k], q[0, k]
            nuevo = ida + (vta - ida) * w[:, None]
            nuevo[:, 1] += alza * (0.13 if k != los[0] else 0.07)
            q[:, k] = np.where((x > 0)[:, None], nuevo, q[:, k])
        ap[:, "ID".index(lado)] *= alza < 0.02
    # la pelota, más o menos: para que la siga con la vista y le ponga la palma
    palma = q[:, J["dedI"]] + [0, 0.06, 0]
    k0, k1, r = int(suelta), int(toca), int(toca) + 8  # después de pegar mira un instante el lugar del toque, y recién ahí levanta la vista
    blanco = palma.copy()
    t = np.arange(k1 - k0) / FPS
    T, g = (k1 - k0) / FPS, 9.81 / ESCALA
    blanco[k0:k1] = palma[k0] + np.outer(t, (cen[k1] - palma[k0]) / T) + np.outer(g / 2 * (T * t - t * t), [0, 1, 0])
    ojos = q[k1:, J["cabeza"]]
    cerca, lejos = un(cen[k1] - ojos), un(cen[k1] + [0.5, 0.1, -5.0] - ojos)
    u = sm((s[k1:] - r) / 70)[:, None]
    blanco[k1:] = ojos + (cerca * (1 - u) + lejos * u) * np.linalg.norm(cen[k1] - ojos[0])
    w = sm((x - 0.25) / 0.5)[:, None]
    blanco = blanco * (1 - w) + palma * w
    sostiene = np.where(s < k0 + 10, 1.0, 0) + sm((x - 0.4) / 0.4)
    # la mesa no se achica con el jugador: las manos quedan a la misma altura respecto de ella que en el video
    sube = 0.76 / ESCALA - 0.76 * m["esc"]
    alturas = np.stack([cen[:, 1], q[:, J["dedI"], 1]], 1) + sube
    alturas[:, 0] += (d["en_juego"]["alto"] / ESCALA - alturas[:, 0]) * lista
    # el brazo de la miniatura es más largo: en posición de juego el codo queda detrás del hombro lo mismo que en el video, y no más
    en_juego = sm((s - toca - 40) / 70) * (1 - sm(x * 2.5))
    codo = np.stack([q[:, J["codD"], 2] - q[:, J["homD"], 2], en_juego], 1)
    return dict(
        q=q, cen=cen, alturas=alturas, codo=codo, hoja=H[:, :, 2], cara=H[:, :, 1], ap=ap, K=K, toques=[toca], lado=[d["cara"]], alto=[d["alto"]], justo=[False],
        nombres=[d["nombre"]], vuelo=[K / 2], blanco=blanco, sostiene=G(sostiene, 5, mode="wrap"), suelta=suelta, espera=[fin + 0.15 * listo, fin + 0.95 * listo],
        puno=puno, agarres=[agarra, suelta_mano], lugar=d["lugar"],
    )  # fmt: skip


# ---------------------------------------------------------------- un saque y el ataque
def jugar(d):
    """El saque y, mientras está en posición, el golpe a la devolución. Lo que sigue al corte es la vuelta al lugar: cierra el ciclo y no se ve."""
    s = SAQUES[d["saque"]]
    z = np.load(CAPTURA / s["lazo"])
    ultimo = max(d["sale"][1], *(f for _, f in d["pasos_despues"].values()))
    m = sacar(s | dict(listo=d["pega"] + ultimo + d["queda"] - (len(z["q"]) - float(z["toca"])) / FPS))
    K, toca = m["K"], m["toques"][0]
    pega = toca + d["pega"] * FPS
    corte = pega + (ultimo + d["queda"]) * FPS
    t = np.arange(K) - pega
    entre = lambda a, b: sm((t / FPS - a) / (b - a))

    # el gesto, sin el desplazamiento del peloteo: queda parado donde pega
    dar, _ = tomar(leer(d["gesto"]), d)
    P = 0.82 * FPS
    g = dar(np.clip(t, -P, P), P, P)
    pie = lambda q, s: q[:, J["tob" + s]] * [1, 0, 1]
    medio = G((pie(g["q"], "I") + pie(g["q"], "D")) / 2, 6, axis=0, mode="nearest")
    # y en el lugar donde quedó después de sacar, un poco más cerca de la mesa
    k = int(pega)
    base = (pie(m["q"], "I") + pie(m["q"], "D"))[k] / 2 - [0, 0, d["adelante"] / ESCALA]
    g["q"] += (base - medio)[:, None]
    g["cen"] += base - medio

    w = entre(*d["llega"]) * (1 - entre(*d["sale"]))
    q = m["q"].copy()
    q[:, CUERPO] += (g["q"] - m["q"])[:, CUERPO] * w[:, None, None]
    cen = m["cen"] + (g["cen"] - m["cen"]) * w[:, None]
    salto = (0.02 * loma(t / FPS, d["rebote"][0], 0.07) - 0.065 * loma(t / FPS, d["rebote"][1], 0.11)) / ESCALA
    q[:, CUERPO, 1] += salto[:, None]
    cen[:, 1] += salto
    marco = lambda x: Ro.from_matrix(np.stack([np.cross(x["cara"], x["hoja"]), x["cara"], x["hoja"]], 2))
    A = marco(m)
    H = (A * Ro.from_rotvec((A.inv() * marco(g)).as_rotvec() * w[:, None])).as_matrix()
    # cada pie va y vuelve en su propio paso; mientras pega queda donde pisó
    ap = m["ap"].copy()
    for i, lado in enumerate("ID"):
        antes, despues = d["pasos_antes"][lado], d["pasos_despues"][lado]
        wp = entre(*antes) * (1 - entre(*despues))
        firme = np.clip(np.arange(K), pega + antes[1] * FPS, pega + despues[0] * FPS).astype(int)
        largo = np.linalg.norm((pie(g["q"], lado) - pie(m["q"], lado))[k])
        alza = sum(np.sin(np.pi * np.clip((t / FPS - a) / (b - a), 0, 1)) ** 2 for a, b in (antes, despues)) * np.clip(0.28 * largo, 0.05, 0.10)
        for n in ("rod", "tob", "pun"):
            j = J[n + lado]
            de = g["q"][:, j] if n == "rod" else g["q"][firme, j]
            q[:, j] += (de - m["q"][:, j]) * wp[:, None]
            q[:, j, 1] += alza * (0.5 if n == "rod" else 1)
        en_golpe = wp > 0.5
        ap[en_golpe, i] = 1
        ap[(alza > 0.004), i] = 0
    # con la mano de los golpes: el agarre es el mismo y la muñeca, la suya
    mano = entre(d["llega"][0], d["llega"][1] - 0.06) * (1 - entre(d["sale"][0] + 0.1, d["sale"][1]))
    puno = m["puno"] + (MUNECAS["comun"] - m["puno"]) * mano[:, None]
    cambia = [pega + (d["llega"][0] + d["llega"][1] - 0.06) / 2 * FPS, pega + (d["sale"][0] + 0.1 + d["sale"][1]) / 2 * FPS]
    # la mirada: el saque, la paleta del rival cuando pega y de ahí la pelota hasta la suya
    ojos = q[:, J["cabeza"]]
    alla = cen[int(toca)] + np.array([d["lejos"][0] - s["lugar"][0], 0.1, -2.74 - 0.4 - s["lugar"][1]]) / ESCALA
    viene = np.clip((t / FPS + 0.52) / 0.50, 0, 1)[:, None]
    pelota = alla + (cen[k] - alla) * viene
    u = (entre(-0.85, -0.6) * (1 - entre(0.10, 0.35)))[:, None]
    lejos = np.linalg.norm(m["blanco"] - ojos, axis=1, keepdims=True)
    blanco = ojos + un(un(m["blanco"] - ojos) * (1 - u) + un(pelota - ojos) * u) * lejos
    # los brazos del saque ya están resueltos: se copian hasta que arranca el ataque, y otra vez al volver a la posición
    libre = entre(d["llega"][0] - 0.12, d["llega"][0]) * (1 - entre(d["sale"][1], d["sale"][1] + 0.12))
    return m | dict(
        de=d["saque"], copia=1 - libre,
        q=q, cen=cen, hoja=H[:, :, 2], cara=H[:, :, 1], ap=ap, puno=puno, blanco=blanco,
        toques=[toca, pega], lado=m["lado"] + [GESTOS[d["gesto"]]["cara"]], alto=m["alto"] + [GESTOS[d["gesto"]].get("alto", 0)],
        justo=[False, False], nombres=m["nombres"] + [d["nombre"]], vuelo=[0, 0],
        agarres=[m["agarres"][0], *cambia, m["agarres"][1]], golpe=w, recibe=[0, 1], corte=corte,
    )  # fmt: skip


def pisar(q, suyo, captura, ap, t, lado, pasos):
    """Los pies, paso por paso: cada uno está clavado o en el aire. Copiarlos tal cual de la captura los arrastra, porque de tan lejos no se ve bien
    cuánto se levantan. Clavado, gira sobre la parte de adelante y levanta el talón como en la captura. Cambia q y devuelve cuándo está apoyado."""
    rod, tob, pun = (J[c + lado] for c in ("rod", "tob", "pun"))
    aca = [1, 0, 1]
    w = sm((t - pasos[0][0]) / (pasos[0][1] - pasos[0][0])) * (1 - sm((t - pasos[-1][0]) / (pasos[-1][1] - pasos[-1][0])))
    vivo = {j: suyo[:, j] + (captura[:, j] - suyo[:, j]) * w[:, None] for j in (rod, tob, pun)}
    d = vivo[pun] - vivo[tob]
    plano = un(G(d * aca, 6, axis=0, mode="nearest"))
    bola = lambda x: x[:, tob] * aca + 0.20 * un((x[:, pun] - x[:, tob]) * aca)
    talon = np.clip(-d[:, 1] - (TOBILLO - PUNTA), 0, 0.22)
    donde, ap = bola(suyo), ap.copy()
    alto = np.zeros((2, len(t)))  # talón y punta: al salir se despega primero el talón, y al pisar la punta llega levantada
    for i, (a, b, sube, mira) in enumerate(pasos):
        u = np.clip((t - a) / (b - a), 0, 1)
        lugar = bola(suyo) if mira is None else bola(captura)[np.abs(t - mira).argmin()]
        donde = donde + (lugar - donde) * sm(u)[:, None]
        alto += np.stack([np.sin(np.pi * u**0.8), np.sin(np.pi * u**1.2)]) * sube / ESCALA
        ap[(u > 0) & (u < 1)] = 0
        ap[(u == 1) & (t < b + 1)] = 1
    hace = (sm((t - pasos[0][0]) / 0.06))[:, None]  # hasta el primer paso, los del saque
    base = np.maximum(vivo[tob][:, 1], TOBILLO) * (1 - w) + TOBILLO * w  # el primer paso ya viene levantado del saque
    nuevo = donde - 0.20 * plano
    nuevo[:, 1] = base + talon * w + alto[0]
    antes = q[:, tob].copy()
    q[:, tob] = suyo[:, tob] + (nuevo - suyo[:, tob]) * hace
    p = donde + (np.linalg.norm(d * aca, axis=1, keepdims=True) - 0.20) * plano
    p[:, 1] = np.maximum(vivo[pun][:, 1], PUNTA) * (1 - w) + PUNTA * w + alto[1]
    q[:, pun] = suyo[:, pun] + (p - suyo[:, pun]) * hace
    q[:, rod] = vivo[rod] + (q[:, tob] - vivo[tob]) * 0.5
    return ap


def contestar(d):
    """El saque y, sin pasar por la posición de juego, la captura de lo que hace el que sacó cuando se la dejan corta. Después vuelve a la posición."""
    s = SAQUES[d["saque"]]
    z, y = (np.load(CAPTURA / n) for n in (s["lazo"], d["lazo"]))
    pega_a = llega_a(s, RECEPCIONES[d["recibe"]]["lugar"])["t"] + d["despues"]
    m = sacar(s | dict(listo=pega_a + d["vuelve"][1] + d["queda"] - (len(z["q"]) - float(z["toca"])) / FPS))
    K, toca = m["K"], m["toques"][0]
    pega = toca + pega_a * FPS
    corte = pega + (d["vuelve"][1] + d["queda"]) * FPS
    k = np.arange(K)
    t = (k - pega) / FPS
    entre = lambda a, b: sm((t - a) / (b - a))

    # la captura, puesta donde toca la pelota
    g = a_la_miniatura(y)
    suyo = float(y["toca"])
    i = np.clip(k - int(round(pega - suyo)), 0, len(g["q"]) - 1)
    borde = m["cen"][int(toca)] - np.array([s["lugar"][0], 0, s["lugar"][1]]) / ESCALA
    va = (borde + np.array([d["toca"][0] - d["alcanza"][0], 0, d["toca"][2] - d["alcanza"][1]]) / ESCALA - g["cen"][int(suyo)]) * [1, 0, 1]
    gq, gcen = g["q"][i] + va, g["cen"][i] + va

    w = entre(*d["llega"]) * (1 - entre(*d["vuelve"]))
    q = m["q"].copy()
    q[:, CUERPO] += (gq - m["q"])[:, CUERPO] * w[:, None, None]
    cen = m["cen"] + (gcen - m["cen"]) * w[:, None]
    marco = lambda x, j=slice(None): Ro.from_matrix(np.stack([np.cross(x["cara"][j], x["hoja"][j]), x["cara"][j], x["hoja"][j]], 2))
    A = marco(m)
    H = (A * Ro.from_rotvec((A.inv() * marco(g, i)).as_rotvec() * w[:, None])).as_matrix()
    salto = (0.02 * loma(t, d["rebote"][0], 0.07) - 0.03 * loma(t, d["rebote"][1], 0.09)) / ESCALA
    q[:, CUERPO, 1] += salto[:, None]
    cen[:, 1] += salto
    ap = m["ap"].copy()
    for n, lado in enumerate("ID"):
        ap[:, n] = pisar(q, m["q"], gq, ap[:, n], t, lado, d["pasos"][lado])
    # las manos, a la misma altura respecto de la mesa que en el video y, al tocar, a la de la pelota
    sube = 0.76 / ESCALA - 0.76 * g["esc"]
    suyas = np.stack([gcen[:, 1], gq[:, J["dedI"], 1]], 1) + sube
    suyas[:, 0] += (d["toca"][1] / ESCALA - suyas[int(pega), 0]) * np.exp(-((t / 0.3) ** 2))
    alturas = m["alturas"] + (suyas - m["alturas"]) * w[:, None]
    # la mirada: el saque, la paleta del rival cuando la toca y de ahí la pelota hasta la suya
    ojos = q[:, J["cabeza"]]
    el_rival = borde + np.array([-0.15, 0.95, -2.74 - RECEPCIONES[d["recibe"]]["lugar"]]) / ESCALA
    el_rival[1] = 0.95 / ESCALA
    pelota = el_rival + (cen[int(pega)] - el_rival) * np.clip((t + d["despues"]) / (d["despues"] - 0.02), 0, 1)[:, None]
    # y después, adonde va
    r = d["remata"]
    va_a = borde + np.array([r["donde"][0], 0, r["donde"][1]]) / ESCALA + [0, 0.95 / ESCALA - borde[1], 0]
    pelota += (va_a - cen[int(pega)]) * np.clip(t / r["tarda"], 0, 1)[:, None]
    u = (entre(-d["despues"] - 0.35, -d["despues"] - 0.1) * (1 - entre(0.7, 1.1)))[:, None]
    lejos = np.linalg.norm(m["blanco"] - ojos, axis=1, keepdims=True)
    blanco = ojos + un(un(m["blanco"] - ojos) * (1 - u) + un(pelota - ojos) * u) * lejos
    libre = entre(d["llega"][0] - 0.12, d["llega"][0]) * (1 - entre(d["vuelve"][1], d["vuelve"][1] + 0.12))
    return m | dict(
        de=d["saque"], copia=1 - libre, entra=w,
        q=q, cen=cen, alturas=alturas, codo=m["codo"] * np.stack([np.ones(K), 1 - w], 1), hoja=H[:, :, 2], cara=H[:, :, 1], ap=ap, blanco=blanco,
        toques=[toca, pega], lado=m["lado"] + [d["cara"]], alto=m["alto"] + [0], justo=[False, False], nombres=m["nombres"] + [d["nombre"]], vuelo=[0, 0],
        recibe=[0, 1], corte=corte,
    )  # fmt: skip


# ---------------------------------------------------------------- una recepción
def recibir(d):
    """La espera del saque, el gesto capturado y la vuelta a la posición de juego. Lo que sigue al corte cierra el ciclo y no se ve."""
    s = SAQUES[d["saque"]]
    aprobado = llega_a(s, d["lugar"])["x"]
    if "cae" in d:
        s = al_lugar(s, d["cae"])
    m = a_la_miniatura(np.load(CAPTURA / d["lazo"]))
    n, suyo = len(m["q"]), float(np.load(CAPTURA / d["lazo"])["toca"])
    saca = s["quieto"] * FPS + float(np.load(CAPTURA / s["lazo"])["toca"])
    vuelo = llega_a(s, d["lugar"])  # segundos desde el saque hasta que la pelota está a su alcance
    toca = saca + vuelo["t"] * FPS
    antes = int(round(toca - suyo))
    toca = antes + suyo
    corte = toca + (d["vuelve"][1] + d["queda"]) * FPS
    K = int(corte + 1.0 * FPS)
    k = np.arange(K)
    t = (k - toca) / FPS
    entre = lambda a, b: sm((t - a) / (b - a))
    medio = np.clip(k - antes, 0, n - 1)
    vaiven = np.sin(np.clip(antes - k, 0, None) / FPS * 2 * np.pi * 1.1) ** 2 * 0.025  # mientras espera, respira
    q, cen = m["q"][medio].copy(), m["cen"][medio].copy()
    q[:, CUERPO, 1] -= vaiven[:, None]
    cen[:, 1] -= vaiven

    if "cae" in d:
        # apenas ve a dónde va el saque salta de costado con los dos pies, y de ahí entra con el derecho como en la captura; si queda lejos, el
        # paso con que entra también se alarga o se acorta
        mas = vuelo["x"] - aprobado
        salto = np.clip(mas, -SALTO["largo"], SALTO["largo"]) * 0.75
        avanza, alto, arriba = saltar(t, d["salta"], salto)
        pun, cm = m["q"][:, J["punD"]], np.arange(n)
        v = np.where((cm > suyo - 0.60 * FPS) & (cm < suyo), np.linalg.norm(np.gradient(pun[:, [0, 2]], axis=0), axis=1), 0)
        entra = (np.cumsum(v) / v.sum())[medio]
        u = np.clip((t + 0.30) / 0.22, 0, 1)  # y el de atrás acompaña lo que falta mientras él apoya el derecho
        va = [(salto * avanza[0] + (mas - salto) * sm(u)) / ESCALA, (salto * avanza[1] + (mas - salto) * entra) / ESCALA]
        alto[0] = alto[0] + np.sin(np.pi * u) ** 2 * min(0.05, 0.3 * abs(mas - salto)) / ESCALA
        for i, lado in enumerate("ID"):
            q[:, J["rod" + lado]] += np.stack([va[i], alto[i].mean(0) * 0.5, 0 * t], 1)
            q[:, J["tob" + lado]] += np.stack([va[i], alto[i][0], 0 * t], 1)
            q[:, J["pun" + lado]] += np.stack([va[i], alto[i][1], 0 * t], 1)
        cuerpo = G(np.mean(va, 0), 0.03 * FPS, mode="nearest")
        q[:, CUERPO] += np.stack([cuerpo, arriba, 0 * t], 1)[:, None]
        cen += np.stack([cuerpo, arriba, 0 * t], 1)
        en_el_aire = np.stack([((x > 0) & (x < 1)) for x in avanza], 1) | np.stack([(u > 0) & (u < 1), 0 * u > 1], 1)
        mas /= ESCALA

    # la posición de juego es la del que sacó, ya aprobada, llevada al lugar donde queda
    p = sacar(s)
    j = int(np.mean(p["espera"]))
    listo = p["q"][j].copy()
    pies = (listo[J["tobI"]] + listo[J["tobD"]]) / 2
    golpe = cen[int(toca)]  # el toque manda dónde está la mesa
    borde = golpe[2] - d["lugar"] / ESCALA
    eje = golpe[0] - vuelo["x"] / ESCALA
    # si la tocó muy hacia el revés, no llega a volver del todo antes del corte
    queda_a = 0.65 * min(0, vuelo["x"] - aprobado)
    va = np.array([eje + (d["parado"][0] + queda_a) / ESCALA, pies[1], borde + d["parado"][1] / ESCALA]) - pies
    listo += va
    w = entre(*d["vuelve"])
    q[:, CUERPO] += (listo[CUERPO] - q[:, CUERPO]) * w[:, None, None]
    cen += (p["cen"][j] + va - cen) * w[:, None]
    marco = lambda x: Ro.from_matrix(np.stack([np.cross(x["cara"], x["hoja"]), x["cara"], x["hoja"]], -1))
    A, B = marco({c: m[c][medio] for c in ("cara", "hoja")}), marco({c: p[c][j] for c in ("cara", "hoja")})
    H = A * Ro.from_rotvec((A.inv() * B).as_rotvec() * w[:, None])
    ap = m["ap"][medio].astype(float)
    for i, lado in enumerate("ID"):
        a, b = d["pasos"][lado]
        wp = entre(a, b)
        firme = np.minimum(medio, int(suyo + a * FPS))
        alza = 0.09 * np.sin(np.pi * np.clip((t - a) / (b - a), 0, 1)) ** 2
        for c in ("rod", "tob", "pun"):
            de = m["q"][medio if c == "rod" else firme][:, J[c + lado]]
            if "cae" in d:
                de = np.where((k < toca)[:, None], q[:, J[c + lado]], de + [mas, 0, 0])
            q[:, J[c + lado]] = de + (listo[J[c + lado]] - de) * wp[:, None] + np.outer(alza * (0.5 if c == "rod" else 1), [0, 1, 0])
        ap[wp > 0.01, i] = 0
        ap[wp > 0.99, i] = 1
    if "cae" in d:
        ap[en_el_aire] = 0

    # la vuelta al principio, que no se ve
    x = sm((k - corte) / (K - corte - 1))
    vuelta = lambda v: v + (v[0] - v) * x.reshape((-1,) + (1,) * (v.ndim - 1))
    H = (H * Ro.from_rotvec((H.inv() * H[0]).as_rotvec() * x[:, None])).as_matrix()
    q, cen = vuelta(q), vuelta(cen)
    # las manos quedan a la misma altura respecto de la mesa que en el video, y al tocar, a la de la pelota
    sube = 0.76 / ESCALA - 0.76 * m["esc"]
    alturas = np.stack([cen[:, 1], q[:, J["dedI"], 1]], 1) + sube * (1 - w[:, None])
    alturas[:, 0] += ((vuelo["y"] - 0.03) / ESCALA - alturas[int(toca), 0]) * np.exp(-((t / 0.22) ** 2))
    alturas[:, 0] += (s["en_juego"]["alto"] / ESCALA - alturas[:, 0]) * w * (1 - x)
    # al volver, el codo queda detrás del hombro lo mismo que en la posición de juego aprobada, y no más
    codo = np.stack([np.full(K, p["codo"][j, 0]), w * (1 - x)], 1)
    # sigue la pelota: la mano del que saca, el saque que viene, la paleta y el toque que se va
    de = lambda x_, y_, z_: np.array([eje + x_ / ESCALA, y_ / ESCALA, borde + z_ / ESCALA])
    el_otro = de(-s["lugar"][0], 1.1, -2.74 - s["lugar"][1])
    lejos = de(*(lambda e: (e[0], 0.9, e[1]))(d["toque"]["donde"]))
    a, b = entre(-vuelo["t"], -0.03)[:, None], entre(0.12, 0.55)[:, None]
    blanco = el_otro + (golpe - el_otro) * a
    blanco = blanco + (lejos - blanco) * b
    return dict(
        q=q, cen=cen, alturas=alturas, codo=codo, hoja=H[:, :, 2], cara=H[:, :, 1], ap=ap, K=K, toques=[toca], lado=[d["cara"]], alto=[0], justo=[False],
        nombres=[d["nombre"]], vuelo=[0], blanco=blanco, puno=np.broadcast_to(MUNECAS["juego"], (K, 3)), recibe=[1], entra=True, lugar=(vuelo["x"], d["lugar"]), corte=corte,
        saca=saca, espera=p["espera"], ciclo=p["K"],
    )  # fmt: skip


if __name__ == "__main__":
    nombre = sys.argv[1]
    m = enganchar(SECUENCIAS[nombre]) if nombre in SECUENCIAS else sacar(SAQUES[nombre]) if nombre in SAQUES else jugar(PUNTOS[nombre]) if nombre in PUNTOS else contestar(PUNTOS_CORTOS[nombre]) if nombre in PUNTOS_CORTOS else recibir(RECEPCIONES[nombre]) if nombre in RECEPCIONES else repetir(nombre)
    d = m["q"][:, J["tobD"]] - m["q"][:, J["tobI"]]
    print(nombre, "segundos", m["K"] / FPS, "ancho de pies cm", (np.percentile(d[:, 0], [5, 50, 95]) * ESCALA * 100).round(), "pie derecho atrás cm", (np.percentile(d[:, 2], [5, 50, 95]) * ESCALA * 100).round())  # fmt: skip
    np.savez(TRABAJO / f"compuesto-{nombre}.npz", FPS=FPS, **m)
