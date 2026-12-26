"""Pasa un golpe o una secuencia al cuerpo de la miniatura. Uso: python3 movimiento.py nombre   (después de componer.py)

De lo que arma componer.py se toman las direcciones de cada parte, los apoyos y los tiempos. Como la miniatura tiene la cabeza grande y los
brazos cortos, se corrige lo justo para que el brazo y la paleta no la atraviesen. Escribe trabajo/movimiento-<nombre>.npz.
"""

import math, sys
import numpy as np, torch
from scipy.ndimage import gaussian_filter1d as G
from scipy.spatial.transform import Rotation as Ro
from medidas import *
from medidas import _v
from componer import J as NUMEROS
from rutas import TRABAJO

torch.set_num_threads(2)
un = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True)
suave = lambda v, s: G(v, s, axis=0, mode="wrap")
por = lambda M, v: np.einsum("kij,kj->ki", M, np.broadcast_to(v, (len(M), 3)))
NOMBRE = sys.argv[1]
Z = np.load(TRABAJO / f"compuesto-{NOMBRE}.npz")
q, K, FPS, EV = Z["q"], int(Z["K"]), int(Z["FPS"]), Z["toques"]
J = {n: q[:, i] for n, i in NUMEROS.items()}  # las articulaciones ya vienen en las medidas de la miniatura
A, B = MIEMBROS["piernaD"]["largos"]
apoyo = Z["ap"].T.astype(float)
PUNTA = 0.154  # altura de la punta del pie cuando está apoyada


# ---- tronco y cabeza
def marco(x, y):
    """x manda; y se acomoda. z queda hacia atrás."""
    x = un(x)
    y = un(y - x * (x * y).sum(1, keepdims=True))
    return np.stack([x, y, np.cross(x, y)], 2)


arriba = np.array([0, 1.0, 0])
col = un(J["cuello"] - J["cadera"])
R = {
    "cadera": marco(J["musloD"] - J["musloI"], 0.45 * col + 0.55 * arriba),
    "pecho": marco(J["homD"] - J["homI"], 0.85 * un(J["cuello"] - J["col2"]) + 0.15 * arriba),
}


def medio(a, b, w):
    r = Ro.from_matrix(a)
    d = (r.inv() * Ro.from_matrix(b)).as_rotvec()
    return (r * Ro.from_rotvec(d * w)).as_matrix()


R["lomo"] = medio(R["cadera"], R["pecho"], 0.5)


# ---- pies: planta apoyada; si levanta el talón, gira sobre la parte de adelante
def pie(s):
    i = "ID".index(s)
    d = J["pun" + s] - J["tob" + s]
    plano = un(suave(d * [1, 0, 1], 4))
    y0 = J["tob" + s]
    talon = suave(np.maximum(0, y0[:, 1] - TOBILLO - np.maximum(0, J["pun" + s][:, 1] - PUNTA)), 2)
    ang = np.arcsin(np.clip(talon / 0.36, 0, 0.75))
    if "entra" in Z:  # en una zancada el pie entra con el talón, con la punta levantada
        alza = suave(np.maximum(0, (J["pun" + s][:, 1] - PUNTA) - (y0[:, 1] - TOBILLO)), 2)
        ang = ang - np.arcsin(np.clip(alza / 0.36, 0, 0.6)) * Z["entra"]
    z = -plano
    x = np.cross(np.broadcast_to(arriba, z.shape), z)
    M0 = np.stack([x, np.broadcast_to(arriba, z.shape), z], 2)
    M = (Ro.from_matrix(M0) * Ro.from_euler("x", -ang[:, None])).as_matrix()
    # la parte de adelante de la suela queda donde pisa la captura
    punta = J["pun" + s]
    alto_ = np.maximum(0, suave(punta[:, 1] - PUNTA - 0.012, 2))
    ref = clavar(y0 + plano * 0.20, apoyo[i])
    ref[:, 1] = alto_
    bola_ = _v(0, -TOBILLO, -0.20)
    tob = ref - por(M, bola_)
    # nada de la suela por debajo del piso
    esq = np.array([[a, -TOBILLO, b] for a in (-0.15, 0.15) for b in (-0.38, -0.2, 0.0, 0.19)])
    baja = np.min([(tob + por(M, e))[:, 1] for e in esq], 0)
    tob[:, 1] += np.maximum(0, -baja)
    return tob, M


def clavar(p, m):
    """El pie apoyado queda quieto y el resto sigue a la captura: mínimos cuadrados en ciclo."""
    w = suave(m, 1.5) ** 2 * 900
    M = np.diag(np.ones(K) + w + np.roll(w, 1)) - np.diag(w[:-1], 1) - np.diag(w[:-1], -1)
    M[0, -1] -= w[-1]
    M[-1, 0] -= w[-1]
    return suave(np.linalg.solve(M, p), 2)


pies = {s: pie(s) for s in "DI"}

# ---- piernas: rodilla hacia donde la lleva la captura; si no llega, baja la cadera
cad = {s: por(R["cadera"], MIEMBROS["pierna" + s]["nace"] - CADERA) for s in "DI"}
P = {"cadera": (J["musloI"] + J["musloD"]) / 2}
baja = np.zeros(K)
for _ in range(6):
    falta = np.zeros(K)
    for s in "DI":
        d = pies[s][0] - P["cadera"] - cad[s]
        falta = np.maximum(falta, np.linalg.norm(d, axis=1) - 0.985 * (A + B))
    x = suave(np.maximum(0, falta), 6) * 1.25
    P["cadera"] = P["cadera"] - [0, 1, 0] * x[:, None]
    baja += x
print("la cadera baja cm máx", (baja.max() * 100 * ESCALA).round(1))
rodilla = {}
for s in "DI":
    a = P["cadera"] + cad[s]
    d = pies[s][0] - a
    L = np.minimum(np.linalg.norm(d, axis=1), 0.998 * (A + B))
    e = un(d)
    k = (A**2 - B**2 + L**2) / (2 * L)
    polo = un(suave(J["rod" + s] - (J["muslo" + s] + J["tob" + s]) / 2, 2))
    polo = un(polo - e * (polo * e).sum(1, keepdims=True))
    rodilla[s] = a + e * k[:, None] + polo * np.sqrt(np.maximum(0, A**2 - k**2))[:, None]

# la columna es una curva: cada parte sale de la anterior con su propia inclinación
P["lomo"] = P["cadera"] + por(medio(R["cadera"], R["lomo"], 0.5), [0, 0.30, 0])
P["pecho"] = P["lomo"] + por(medio(R["lomo"], R["pecho"], 0.5), [0, 0.30, 0])
P["cuello"] = P["pecho"] + por(R["pecho"], [0, 0.322, 0])

# ---- pelota aproximada, para la mirada
cen = Z["cen"]
im = EV.round().astype(int) % K
if "blanco" in Z:  # un saque: la mira subir y bajar
    blanco = Z["blanco"]
else:
    blanco = np.zeros((K, 3))
    for k in range(K):
        i = np.searchsorted(EV, k, side="right") - 1
        a, b = EV[i], EV[(i + 1) % len(EV)]
        x = ((k - a) % K) / ((b - a) % K or K) * 2
        A_, B_ = cen[im[i]], cen[im[(i + 1) % len(EV)]]
        lejos = np.array([A_[0] - 0.4, 1.5, A_[2] - 5.0])
        blanco[k] = A_ + (lejos - A_) * x if x < 1 else lejos + (B_ - lejos) * (x - 1)
blanco = suave(blanco, 9)
mira = un(blanco - (P["cuello"] + [0, 0.35, 0]))
frente = un(0.72 * mira + 0.28 * suave(-R["pecho"][:, :, 2], 10))
frente[:, 1] = np.clip(frente[:, 1], -0.42, 0.55 if "blanco" in Z else 0.1)
sube = un(0.32 * R["pecho"][:, :, 1] + 0.68 * arriba)
z = -un(suave(un(frente), 5))
x = un(np.cross(sube, z))
R["cabeza"] = np.stack([x, np.cross(z, x), z], 2)
P["cabeza"] = P["cuello"] + por(R["cabeza"], CABEZA - CUELLO)

# ---- hombros: además de girar, se adelantan y suben un poco, como en la captura
hombro = {}
for s, h in (("D", "homD"), ("I", "homI")):
    loc = np.einsum("kji,kj->ki", R["pecho"], J[h] - J["cuello"])
    d = np.clip((loc - loc.mean(0)) * 0.9, -0.08, 0.08)
    d[:, 0] *= 0.6
    hombro[s] = (
        P["pecho"]
        + por(R["pecho"], MIEMBROS["brazo" + s]["nace"] - CADERA - [0, 0.6, 0])
        + np.einsum("kij,kj->ki", R["pecho"], d)
    )

# ---- brazos: direcciones de la captura más una corrección suave
T_ = lambda a: torch.tensor(np.asarray(a), dtype=torch.float32)
nz = lambda v: v / (v.norm(dim=-1, keepdim=True) + 1e-7)
H = {"D": np.stack([np.cross(Z["cara"], Z["hoja"]), Z["cara"], Z["hoja"]], 2)}
dedos = un(suave(J["dedI"] - J["munI"], 3))
dorso = un(0.45 * arriba - 0.75 * R["pecho"][:, :, 0] - 0.15 * R["pecho"][:, :, 2])
if "sostiene" in Z:  # con la pelota, la palma mira hacia arriba
    w = Z["sostiene"][:, None]
    dorso = dorso * (1 - w) - arriba * w
    dedos = un(dedos * (1 - w * [0, 0.8, 0]))
dorso = un(dorso - dedos * (dorso * dedos).sum(1, keepdims=True))
H["I"] = np.stack([dedos, dorso, np.cross(dedos, dorso)], 2)
D0 = {s: [un(J["cod" + s] - J["hom" + s]), un(J["mun" + s] - J["cod" + s])] for s in "DI"}
# de la muñeca al origen de la mano, en cada muestra
PUNO = {s: np.broadcast_to(v, (K, 3)) for s, v in (("D", Z["puno"] if "puno" in Z else MUNECAS["comun"]), ("I", _v(0.0, 0, 0)))}
HOJA = 0.305  # del puño al centro de la hoja
arm = 26 * max(K, 928) // 928  # los ciclos más largos necesitan más ondas para lo mismo
t = np.arange(K)
F = T_(
    np.concatenate(
        [np.ones((K, 1))]
        + [
            np.stack([np.cos(2 * np.pi * k * t / K), np.sin(2 * np.pi * k * t / K)], 1) / (1 + (k * 26 / arm / 9) ** 2)
            for k in range(1, arm + 1)
        ],
        1,
    )
)
co = torch.zeros(F.shape[1], 6, 3, requires_grad=True)  # hombro y codo de cada brazo, y la mano de la paleta
la, lb = MIEMBROS["brazoD"]["largos"]
centro, Rc = T_(P["cabeza"]), T_(R["cabeza"])
tronco = [
    (T_(P["cadera"] * 0.35 + P["lomo"] * 0.65), T_(R["lomo"]), T_([0.36, 0.42, 0.27])),
    (T_(P["pecho"] * 0.6 + P["cuello"] * 0.4), T_(R["pecho"]), T_([0.36, 0.34, 0.25])),
]
muslo = [(T_(P["cadera"] + por(R["cadera"], MIEMBROS["pierna" + s]["nace"] - CADERA)), T_(rodilla[s])) for s in "DI"]


def girar(v, w):
    """Giro chico de v por el vector w."""
    a = (w.square().sum(-1, keepdim=True) + 1e-9).sqrt()
    k = w / a
    return v * a.cos() + torch.linalg.cross(k, v) * a.sin() + k * (k * v).sum(-1, keepdim=True) * (1 - a.cos())


def brazos():
    w = torch.einsum("kh,hjc->kjc", F, co)
    r = {}
    for n, s in enumerate("DI"):
        a, b = girar(T_(D0[s][0]), w[:, 2 * n]), girar(T_(D0[s][1]), w[:, 2 * n + 1])
        h = T_(hombro[s])
        codo = h + a * la
        mun = codo + b * lb
        M = T_(H[s])
        if s == "D":
            M = torch.stack([girar(M[:, :, i], w[:, 4]) for i in range(3)], 2)
        r[s] = dict(a=a, b=b, codo=codo, mun=mun, M=M, puno=mun + torch.einsum("kij,kj->ki", M, T_(PUNO[s])))
    return r, w


def adentro(p, c, M, radios, aire):
    """Cuánto entra en un óvalo un punto que tiene su propio grosor."""
    q = torch.einsum("kji,kj->ki", M, p - c) / (radios + aire)
    return torch.relu(1 - q.norm(dim=-1)) * float(radios.min())


# al pegar, la hoja queda a la altura pedida en cada toque, como mínimo o justa (0: la que salga)
toque = T_(np.arange(K)[:, None] - EV)  # muestras hasta cada toque
toque = (toque + K / 2) % K - K / 2
por_fase = toque / float(np.median(np.diff(EV)) if len(EV) > 1 else K)
recibe = Z["recibe"] if "recibe" in Z else np.full(len(EV), "blanco" not in Z)
viene = (torch.exp(-(toque / 12).square()) * T_(recibe)).sum(1)  # la pelota está cerca; en un saque no llega ninguna
saca = T_(1 - Z["golpe"]) if "golpe" in Z else 1  # cuánto manda el saque: en el ataque valen las reglas de los golpes
toque = torch.exp(-(toque / 3).square()) * T_(Z["alto"] > 0)


def guia(r):
    """En el revés la hoja va por encima del muslo derecho. Se usa solo al principio, para elegir
    el lado y no quedar cruzada."""
    a, b = muslo[0]
    arriba_ = nz(
        T_([0, 0.8, -0.6]) - (b - a) * ((b - a) @ T_([0, 0.8, -0.6]))[:, None] / (b - a).square().sum(-1, keepdim=True)
    )
    hoja, lado = r["D"]["M"][:, :, 2], r["D"]["M"][:, :, 0]
    c = 0
    for g in np.arange(0, 6.28, 0.785):
        q = r["D"]["puno"] + hoja * (HOJA + 0.22 * math.cos(g)) + lado * (0.22 * math.sin(g)) - a
        f = (q * (b - a)).sum(-1) / (b - a).square().sum(-1)
        c = c + (guiada * ((f > 0) & (f < 1)) * torch.relu(0.22 - (q * arriba_).sum(-1)).square()).mean()
    return c


def costo():
    r, w = brazos()
    c = 40 * suelta * guia(r) if suelta > 0 else 0
    pal = r["D"]["puno"] + r["D"]["M"][:, :, 2] * HOJA
    falta_alto = T_(Z["alto"] / ESCALA) - pal[:, 1:2]
    sobra_alto = torch.where(torch.tensor(Z["justo"]), -falta_alto, torch.zeros(1))
    falta_alto = torch.relu(falta_alto)
    c = c + 25 * (toque * torch.maximum(falta_alto, sobra_alto).square()).sum(1).mean()
    if "alturas" in Z:
        for y, n in ((pal[:, 1], 0), ((r["I"]["mun"] + r["I"]["M"][:, :, 0] * 0.12)[:, 1], 1)):
            c = c + 1.2 * (saca * (y - T_(Z["alturas"][:, n])).square()).mean()
        atras = (r["D"]["codo"] - T_(hombro["D"]))[:, 2] - T_(Z["codo"][:, 0])
        c = c + 12 * (saca * T_(Z["codo"][:, 1]) * torch.relu(atras).square()).mean()
    # el brazo libre le deja lugar a la hoja y a la pelota que llega: se corre él, no el que pega
    x, y = r["D"], r["I"]
    hoja = x["M"][:, :, 2].detach()
    pal = x["puno"].detach() + hoja * HOJA
    dedos_ = y["mun"] + y["M"][:, :, 0] * 0.2
    libre = [(y["codo"] * (1 - f) + y["mun"] * f, 0.1) for f in (0.35, 0.7, 1)] + [(dedos_, 0.08)]
    for p, aire in libre:
        q = p - pal
        fuera = (q * x["M"][:, :, 1].detach()).sum(1)  # distancia al plano de la hoja, y dentro de él al centro
        dentro = (q.square().sum(1) - fuera.square() + 1e-6).sqrt()
        d = (torch.relu(dentro - 0.2).square() + fuera.square() + 1e-6).sqrt()
        c = c + 20 * torch.relu(aire + 0.07 - d).square().mean()
        for f in (0, 0.2, 0.4, 0.6, 0.8):  # la pelota viene desde el rival
            d = (p - pal - T_([0, 0.0, -1.0]) * f).norm(dim=1)
            c = c + 8 * (viene * torch.relu(aire + 0.12 - d).square()).mean()
    if "alturas" in Z:  # al armar el saque un antebrazo pasa por encima del otro sin tocarlo
        A_, B_ = ([v["codo"] * (1 - f) + v["mun"] * f for f in (0.3, 0.5, 0.7, 0.9)] + [v["puno"] if v is x else dedos_] for v in (x, y))
        for a in A_:
            for b in B_:
                c = c + 120 * torch.relu(0.23 - (a - b).norm(dim=1)).square().mean()
    if "lugar" in Z:  # quien saca está pegado a la mesa: la esquina de su lado sale de dónde toca la pelota, igual que en armar.py
        toca = (pal + r["D"]["M"][:, :, 1] * float(Z["lado"][0]) * (GOMA + PELOTA) / ESCALA)[im[0]].detach()
        mesa_x, mesa_z = toca[0] - (Z["lugar"][0] + 1.525 / 2) / ESCALA, toca[2] - Z["lugar"][1] / ESCALA
    for s in "DI":
        x = r[s]
        d = [(x["codo"], 0.09), (x["codo"] * 0.5 + x["mun"] * 0.5, 0.10), (x["mun"], 0.10), (x["puno"], 0.11)]
        if s == "I":
            d.append((x["mun"] + x["M"][:, :, 0] * 0.17, 0.06))
        else:
            hoja, lado = x["M"][:, :, 2], x["M"][:, :, 0]
            pal = x["puno"] + hoja * HOJA
            d += [
                (pal + hoja * (0.22 * math.cos(g)) + lado * (0.22 * math.sin(g)), 0.05) for g in np.arange(0, 6.28, 0.785)
            ] + [(pal, 0.05)]
        for p, aire in d:
            if "lugar" in Z:
                hondo = torch.stack([0.76 / ESCALA - p[:, 1], p[:, 0] - mesa_x, mesa_z - p[:, 2]], 1).min(1).values
                c = c + 150 * torch.relu(hondo + aire + 0.03).square().mean()
            c = c + 60 * adentro(p, centro + Rc @ T_([0, 0.05, 0.02]), Rc, T_([0.50, 0.50, 0.48]), aire).square().mean()
            for ce, M, ra in tronco:
                c = c + 60 * adentro(p, ce, M, ra, aire * 0.8).square().mean()
            for a, b in muslo:
                f = (((p - a) * (b - a)).sum(-1, keepdim=True) / (b - a).square().sum(-1, keepdim=True)).clamp(0, 1)
                c = c + 60 * torch.relu(0.18 + aire * 0.8 - (p - a - f * (b - a)).norm(dim=-1)).square().mean()
    # el codo no se dobla más de lo que deja su grosor, y la muñeca queda dentro de lo posible
    for s in "DI":
        c = c + 4 * torch.relu(-(r[s]["a"] * r[s]["b"]).sum(-1) - 0.45).square().mean()
    m = nz(torch.einsum("kij,kj->ki", r["D"]["M"], T_(PUNO["D"])))
    c = c + 1.5 * torch.relu(DOBLA - (m * r["D"]["b"]).sum(-1)).square().mean()
    v = (w.roll(-1, 0) - w) * FPS
    peso = T_([1, 1, 0.8, 0.8, 2.2, 0])[None, :, None]
    if "copia" in Z:
        c = c + 60 * (copia[:, :, None] * (w - hecho).square()).mean()
    c = c + 0.02 * (w.square() * peso).sum(-1).mean() * 6 + 3e-3 * v.square().sum(-1).mean() * 6
    return c


if "copia" in Z:  # parte de un movimiento ya resuelto: usa sus mismas correcciones hasta que arranca lo nuevo
    hecho = np.load(TRABAJO / f"movimiento-{Z['de']}.npz")["giros"]
    listo = int(EV[0] + 0.95 * FPS)  # la posición de juego, quieta
    vuelve = len(hecho) - int(np.load(TRABAJO / f"compuesto-{Z['de']}.npz")["espera"][1])  # lo que sigue a la espera
    cual = np.minimum(np.arange(K), listo)
    cual[K - vuelve :] = np.arange(len(hecho) - vuelve, len(hecho))
    hecho, copia = T_(hecho[cual]), T_(Z["copia"])[:, None]
    con = torch.cat([F * (copia + 0.02), 0.02 * torch.eye(F.shape[1])])
    arranque = torch.linalg.lstsq(con, torch.cat([(hecho * (copia + 0.02)[:, :, None]).reshape(K, -1), torch.zeros(F.shape[1], 18)])).solution.reshape(-1, 6, 3)
else:
    hecho, copia, arranque = 0, 0, 0
DOBLA = -0.2 if "puno" in Z else 0.62  # con el agarre del saque la muñeca queda suelta y se dobla mucho más
if "golpe" in Z:
    DOBLA = 0.62 - 0.82 * saca
PASOS_DE_AJUSTE = 700
mejor = None
ventana = lambda medio_, largo_: torch.exp(-(((por_fase - medio_) / largo_) ** 4))
del_reves = T_(Z["lado"] < 0)
sin_reves = not (Z["lado"] < 0).any()
# en qué momentos se guía: el armado del revés, o el revés entero y la salida
for guiada in (
    (ventana(-0.18, 0.2) * del_reves).sum(1),
    (ventana(0, 0.55) * del_reves).sum(1),
):
    with torch.no_grad():
        co.zero_()
        co += arranque
    op = torch.optim.Adam([co], lr=0.02)
    for it in range(PASOS_DE_AJUSTE):
        op.param_groups[0]["lr"] = 0.02 * (0.5 + 0.5 * math.cos(math.pi * it / PASOS_DE_AJUSTE)) + 5e-4
        suelta = max(0, 1 - it / 300)
        op.zero_grad()
        c = costo()
        c.backward()
        op.step()
    print("ajuste", round(c.item(), 5))
    if mejor is None or c.item() < mejor[0]:
        mejor = c.item(), co.detach().clone()
    if "blanco" in Z and sin_reves:  # sin revés no hay de qué lado elegir
        break
with torch.no_grad():
    co.copy_(mejor[1])
with torch.no_grad():
    r, w = brazos()
    giros = w.numpy()
    r = {s: {k: v.numpy().astype(float) for k, v in x.items()} for s, x in r.items()}
    g = np.degrees(w.norm(dim=-1).numpy())
    print(
        "corrección gr media/máx",
        {
            n: (g[:, i].mean().round(1), g[:, i].max().round(1))
            for i, n in enumerate(("hombroD", "codoD", "hombroI", "codoI", "mano"))
        },
    )


# ---- la curva de cada miembro y sus huesos
def cadena(m, a, codo, b, desde, hasta=None):
    """Marcos de los huesos: el primero gira lo mínimo respecto del cuerpo; después la vuelta de la mano se reparte."""
    la, lb = MIEMBROS[m]["largos"]
    c, L = MIEMBROS[m]["curva"], lugares(m)
    u1, u2 = un(codo - a), un(b - codo)
    base = desde @ eje(m)  # el marco de reposo, llevado por el cuerpo
    y = base[:, :, 1]
    eje_ = np.cross(y, u1)
    se = np.linalg.norm(eje_, axis=1, keepdims=True)
    ang = np.arctan2(se[:, 0], (y * u1).sum(1))
    M = Ro.from_rotvec(eje_ / np.maximum(se, 1e-9) * ang[:, None]) * Ro.from_matrix(base)
    doble = np.cross(u1, u2)
    sd = np.linalg.norm(doble, axis=1, keepdims=True)
    todo = np.arctan2(sd[:, 0], (u1 * u2).sum(1))
    doble = doble / np.maximum(sd, 1e-9)
    Ps, Rs = [], []
    for s in L:
        if s <= la - c:
            p, w = a + u1 * s, 0.0
        elif s >= la + c:
            p, w = codo + u2 * (s - la), 1.0
        else:
            f = (s - la + c) / (2 * c)
            A_, B_ = codo - u1 * c, codo + u2 * c
            p = (1 - f) ** 2 * A_ + 2 * f * (1 - f) * codo + f * f * B_
            tg = un((1 - f) * u1 + f * u2)
            w = np.arctan2(np.linalg.norm(np.cross(u1, tg), axis=1), (u1 * tg).sum(1)) / np.maximum(todo, 1e-6)
        Ps.append(p)
        Rs.append((Ro.from_rotvec(doble * (todo * w)[:, None]) * M).as_matrix())
    if hasta is not None:  # la mano gira el antebrazo: la vuelta crece hacia la muñeca
        fin = Rs[-1]
        x = hasta - fin[:, :, 1] * (hasta * fin[:, :, 1]).sum(1, keepdims=True)
        g = np.arctan2((x * -fin[:, :, 2]).sum(1), (x * fin[:, :, 0]).sum(1))
        g = np.unwrap(g)
        g = g - np.round(g.mean() / (2 * np.pi)) * 2 * np.pi
        for k, s in enumerate(L):
            w = np.clip((s - la - c * 0.5) / (lb - c * 0.5), 0, 1)
            Rs[k] = Rs[k] @ Ro.from_euler("y", (g * w)[:, None]).as_matrix()
    return Ps, Rs


hueso = {n: (P[n], R[n]) for n in ("cadera", "lomo", "pecho", "cabeza")}
for s in "DI":
    hueso["pie" + s], hueso["mano" + s] = pies[s], (r[s]["puno"], r[s]["M"])
    for m, a, c, b, de, h in (
        ("brazo" + s, hombro[s], r[s]["codo"], r[s]["mun"], R["pecho"], None),
        ("pierna" + s, P["cadera"] + cad[s], rodilla[s], pies[s][0], R["cadera"], None),
    ):
        for k, (p, M) in enumerate(zip(*cadena(m, a, c, b, de, h))):
            hueso[f"{m}{k}"] = (p, M)

# ---- lo que cuelga sigue con retraso
punto = {
    "puntas": [0, 0.35, 0.1],
    "faldon": [0, -0.25, 0],
    "mangaD": [0, 0.1, 0],
    "mangaI": [0, 0.1, 0],
    "ruedoD": [0, 0.1, 0],
    "ruedoI": [0, 0.1, 0],
}
fr = 2 * np.pi * np.fft.fftfreq(K, 1 / FPS)[:, None]
for n, d in SUELTOS.items():
    p, M = hueso[d["de"]]
    X = np.fft.fft(p + por(M, punto[n]), axis=0)
    w0 = 2 * np.pi * d["ritmo"]
    Y = fr**2 * X / (w0**2 - fr**2 + 2j * d["freno"] * w0 * fr)
    Y[np.abs(fr[:, 0]) > 2 * np.pi * 14] = 0
    y = np.real(np.fft.ifft(Y, axis=0)) * d["fuerza"]
    l = np.linalg.norm(y, axis=1, keepdims=True) + 1e-9
    y = y / l * d["tope"] * np.tanh(l / d["tope"])
    hueso[n] = (p + y, M)

# ---- comprobaciones y contactos
pal = r["D"]["puno"] + r["D"]["M"][:, :, 2] * HOJA
vel = lambda p: np.linalg.norm(np.roll(p, -1, 0) - p, axis=1) * FPS * ESCALA
for s in "DI":
    m = apoyo["ID".index(s)] > 0.5
    pl = pies[s][0] + por(pies[s][1], [0, -TOBILLO, -0.2])
    print(
        "pie",
        s,
        "patina cm/s",
        (np.median(vel(pl)[m]) * 100).round(1),
        "altura máx cm",
        (pl[:, 1].max() * 100 * ESCALA).round(1),
        "talón gr",
        np.degrees(np.arccos(np.clip(pies[s][1][:, 1, 1], -1, 1))).max().round(),
    )
print(
    "paleta m/s máx",
    vel(pal).max().round(1),
    "cadera alto cm",
    (P["cadera"][im, 1] * 100 * ESCALA).round(),
    "impacto alto cm",
    (pal[im][:, 1] * 100 * ESCALA).round(),
)
dist = np.linalg.norm(np.einsum("kji,kj->ki", R["cabeza"], pal - P["cabeza"]), axis=1)
print(
    "paleta a la cabeza mín (unidades)",
    dist.min().round(2),
    "aceleración máx de la cabeza",
    np.abs(np.diff(P["cabeza"], 2, axis=0)).max().round(4),
)
nombres = list(HUESOS)
np.savez(
    TRABAJO / f"movimiento-{NOMBRE}.npz",
    P=np.stack([hueso[n][0] for n in nombres], 1).astype(np.float32),
    R=np.stack([hueso[n][1] for n in nombres], 1).astype(np.float32),
    pal=pal,
    palma=r["I"]["mun"] + r["I"]["M"][:, :, 0] * 0.1 - r["I"]["M"][:, :, 1] * 0.085,  # donde apoya la pelota
    cara=r["D"]["M"][:, :, 1],
    giros=giros,  # las correcciones de los brazos, para un punto que siga desde acá
    EV=EV,
    FPS=FPS,
    K=K,
)
