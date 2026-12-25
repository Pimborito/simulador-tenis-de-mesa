"""Pose completa: peloteo, torsión de los brazos, dedos sobre el mango, mirada y rebote de los músculos.

Escribe sitio/datos/movimiento.json.
"""

import numpy as np, json, struct
from scipy.spatial.transform import Rotation as Ro
from scipy.optimize import least_squares
from scipy.ndimage import gaussian_filter1d as Gs
import subprocess
from rutas import PROCESO, TRABAJO, SITIO
from toma import TOMA

m = np.load(TRABAJO / "movimiento-del-personaje.npz")
Q = m["Q"]
N = list(m["N"])
K = len(Q)
I = {n: i for i, n in enumerate(N)}
b = open(TRABAJO / "jugador.glb", "rb").read()
L = struct.unpack("<I", b[12:16])[0]
g = json.loads(b[20 : 20 + L])
nd = g["nodes"]
par = {c: i for i, n in enumerate(nd) for c in n.get("children", [])}


def M(i):
    n = nd[i]
    a = np.eye(4)
    a[:3, :3] = Ro.from_quat(n.get("rotation", [0, 0, 0, 1])).as_matrix()
    a[:3, 3] = n.get("translation", [0, 0, 0])
    return M(par[i]) @ a if i in par else a


B = {nd[i]["name"]: M(i) for i in g["skins"][0]["joints"]}
PB = {nd[i]["name"]: nd[par[i]]["name"] for i in g["skins"][0]["joints"] if par.get(i) is not None}
u = lambda v: v / np.linalg.norm(v)
A = {n: Q[:, I[n]] for n in N}


def tw(R, ax):
    q = Ro.from_matrix(R).as_quat()
    q = np.where(q[:, 3:] < 0, -q, q)
    p = q[:, :3] @ ax
    z = np.c_[p[:, None] * ax, q[:, 3]]
    return Ro.from_quat(z).as_matrix()


for s in "lr":
    ax = u(B["hand_" + s][:3, 3] - B["lowerarm_" + s][:3, 3])
    U = A["upperarm_" + s]
    R = U.transpose(0, 2, 1) @ A["lowerarm_" + s]
    t = tw(R, ax)
    A["lowerarm_twist_" + s] = A["lowerarm_" + s]
    A["lowerarm_" + s] = U @ R @ t.transpose(0, 2, 1)
    ax = u(B["lowerarm_" + s][:3, 3] - B["upperarm_" + s][:3, 3])
    C = A["clavicle_" + s]
    R = C.transpose(0, 2, 1) @ U
    t = tw(R, ax)
    A["upperarm_twist_" + s] = C @ R @ t.transpose(0, 2, 1)
# ---------- dedos: agarre clásico de derecha resuelto contra el mango y la hoja
FPS = int(m["FPS"])
con = m["ev"] - 4.0
ks = np.arange(K)  # impactos: 20 ms antes del pico de subida de la mano
t = np.interp(ks, np.r_[con[-1] - K, con, con[0] + K], np.arange(-1, len(con) + 1))  # fase continua: un entero en cada impacto
A_ = [
    dict(t=float(c), p=[float(np.interp(c % K, ks, (m["rac"] + m["nor"] * 0.028)[:, j], period=K)) for j in range(3)])
    for c in con
]
A_ = [dict(t=a["t"] % K, p=a["p"]) for a in A_]
TRABAJO.mkdir(exist_ok=True)
json.dump(dict(K=K, FPS=FPS, medio=float(np.median(np.diff(con)) / 2), A=A_), open(TRABAJO / "contactos.json", "w"))
r_ = subprocess.run(["node", str(PROCESO / "peloteo.mjs"), str(TRABAJO), *TOMA["ubicacion"]], capture_output=True, text=True)
print(r_.stderr[-1900:])
PEL = json.load(open(TRABAJO / "pelota.json"))
tau = PEL["tau"]
co_ = np.array([PEL["dx"], 0, PEL["dz"]])
m = dict(m)
m["root"] = m["root"] + co_
m["p"] = m["p"] + co_
m["rac"] = m["rac"] + co_
pulso = lambda c, w: np.exp(-((((t - c + 0.5) % 1 - 0.5) / w) ** 2) / 2)
P0 = {n: B[n][:3, 3] for n in B}
pc, bl, nf = m["rc"], m["blade"], m["pal"]
la = np.cross(bl, nf)
H0 = P0["hand_r"]
pal, hr, rad = m["palma"], m["hr"], m["rad"]
if la @ rad > 0:
    la = -la  # lado del indice
J = lambda f, s: [P0[f"{f}_0{k}_{s}"] for k in (1, 2, 3)]


def ejes(f, s, pl):
    j = J(f, s)
    d = [u(j[1] - j[0]), u(j[2] - j[1]), u(j[2] - j[1])]
    return [u(np.cross(x, pl)) for x in d], np.linalg.norm(j[2] - j[1]) * 0.95


def cad(f, s, an, ab, ax, lt, axb):
    j = J(f, s)
    R = Ro.from_rotvec(axb * ab) * Ro.from_rotvec(ax[0] * an[0])
    Rs = [R]
    p = [j[0], j[0] + R.apply(j[1] - j[0])]
    R = R * Ro.from_rotvec(ax[1] * an[1])
    Rs.append(R)
    p.append(p[1] + R.apply(j[2] - j[1]))
    R = R * Ro.from_rotvec(ax[2] * an[2])
    Rs.append(R)
    p.append(p[2] + R.apply(u(j[2] - j[1]) * lt))
    return Rs, np.array(p)


loc_ = lambda p: np.array(
    [(p - H0 - pc) @ la, (p - H0 - pc) @ bl, (p - H0 - pc) @ nf]
)  # paleta: x lado indice, y punta, z derecha
AG = {}
for f, nat in (("middle", (55, 70, 40)), ("ring", (62, 75, 42)), ("pinky", (65, 72, 42))):
    ax, lt = ejes(f, "r", pal)
    nat = np.radians(nat)

    def fun(q):
        _, p = cad(f, "r", q[:3], q[3], ax, lt, pal)
        e = []
        for a_, b_ in ((p[1], p[2]), (p[2], p[3])):
            for w in (0.5, 1.0):
                x = loc_(a_ * (1 - w) + b_ * w)
                n = np.hypot(x[0] / (0.0175 + 0.0085), x[2] / (0.011 + 0.0085))
                e.append((n - 1) * (3 if n < 1 else 1.2))
        return np.r_[e, (q[:3] - nat) * 0.12, q[3] * 0.8]

    q = least_squares(fun, np.r_[nat, 0], bounds=([0.1, 0.1, 0.05, -0.3], [1.5, 1.4 if f == "pinky" else 1.6, 1.0, 0.3])).x
    AG[f] = q
    _, p = cad(f, "r", q[:3], q[3], ax, lt, pal)
    print(f, np.degrees(q).round(), "punta", (loc_(p[3]) * 1000).round())
ax, lt = ejes("index", "r", pal)


def fun(q):
    _, p = cad("index", "r", q[:3], q[3], ax, lt, pal)
    e = []
    for i, w in ((1, 0.5), (2, 1.0), (3, 1.0)):
        e.append((loc_(p[i])[2] + 0.0165) * 60 * w)
    x = loc_(p[3])
    return np.r_[e, (np.hypot(x[0], x[1]) - 0.066) * 50, (q[:3] - np.radians([18, 14, 6])) * 0.15, q[3] * 0.25]


q = least_squares(fun, np.r_[np.radians([18, 14, 6]), 0], bounds=([-0.5, -0.05, -0.2, -0.5], [1.2, 1.0, 0.6, 0.5])).x
AG["index"] = q
_, p = cad("index", "r", q[:3], q[3], ax, lt, pal)
print("indice", np.degrees(q).round(), "punta", (loc_(p[3]) * 1000).round())
jt = J("thumb", "r")
dt = u(jt[2] - jt[1])
lt_ = np.linalg.norm(jt[2] - jt[1]) * 0.9
axt = u(np.cross(dt, pal * 0.6 + hr * 0.5 - rad * 0.5))


def pulg(q):
    R = Ro.from_rotvec(q[:3])
    p = [jt[0], jt[0] + R.apply(jt[1] - jt[0])]
    Rs = [R]
    R = R * Ro.from_rotvec(axt * q[3])
    Rs.append(R)
    p.append(p[1] + R.apply(jt[2] - jt[1]))
    R = R * Ro.from_rotvec(axt * q[4])
    Rs.append(R)
    p.append(p[2] + R.apply(dt * lt_))
    return Rs, np.array(p)


def fun(q):
    _, p = pulg(q)
    x, y = loc_(p[3]), loc_(p[2])
    return np.r_[
        (x - [0.012, -0.064, 0.0175]) * [45, 45, 80],
        (y[2] - 0.021) * 50,
        (loc_(p[1])[2] - 0.016) * 12,
        q[:3] * 0.14,
        (q[3:] - np.radians([14, 16])) * 0.12,
    ]


q = least_squares(fun, np.r_[0, 0, 0, 0.2, 0.2], bounds=([-1.2] * 3 + [-0.2, -0.3], [1.2] * 3 + [1.0, 1.0])).x
AG["thumb"] = q
_, p = pulg(q)
print("pulgar", np.degrees(q).round(), "punta", (loc_(p[3]) * 1000).round(), "articulacion", (loc_(p[2]) * 1000).round())
firme = Gs(np.clip(pulso(0, 0.07) + 0.35 * pulso(0.12, 0.12), 0, 1), 3, mode="wrap")
print("presion", firme[::21].round(2))
H = A["hand_r"]
for f in ("index", "middle", "ring", "pinky"):
    ax, lt = ejes(f, "r", pal)
    W = [[], [], []]
    q = AG[f]
    for i in range(K):
        fl = (1 - firme[i]) * (
            np.radians([0, 3, 3]) if f == "index" else np.radians([5, 6, 4]) * (1 + {"middle": 0, "ring": 0.3, "pinky": 0.7}[f])
        )
        Rs, _ = cad(f, "r", q[:3] - fl, q[3], ax, lt, pal)
        for k in range(3):
            W[k].append(H[i] @ Rs[k].as_matrix())
    for k in range(3):
        A[f"{f}_0{k+1}_r"] = np.array(W[k])
Rs, _ = pulg(AG["thumb"])
for k in range(3):
    A[f"thumb_0{k+1}_r"] = H @ Rs[k].as_matrix()
# mano libre: relajada, se abre al cargar y se recoge en el golpe, cada dedo con un pequeño retraso
h = P0["hand_l"]
d = u(P0["middle_01_l"] - h)
r_ = P0["index_01_l"] - P0["pinky_01_l"]
r_ = u(r_ - d * r_.dot(d))
pl = np.cross(r_, d)
pl *= -np.sign(pl[1])
for i_, (f, an) in enumerate(
    {"index": (36, 50, 28), "middle": (46, 60, 34), "ring": (52, 64, 36), "pinky": (54, 64, 36)}.items()
):
    ax, lt = ejes(f, "l", pl)
    c = 0.4 * Gs(
        0.75 * pulso(-0.02 + i_ * 0.012, 0.1) + 0.5 * pulso(0.2 + i_ * 0.015, 0.13) - 0.45 * pulso(-0.3 + i_ * 0.012, 0.12),
        4,
        mode="wrap",
    )
    X = A["hand_l"]
    for k in range(3):
        ang = np.radians(an[k]) * (1 + c * (0.9 if k < 2 else 0.7))
        R = Ro.from_rotvec(ax[k] * ang[:, None]).as_matrix()
        if k == 0:
            R = Ro.from_rotvec(pl * np.radians([-3, -1, 2, 4][i_] * (1 - 0.6 * c))[:, None] * -1).as_matrix() @ R
        X = X @ R
        A[f"{f}_0{k+1}_l"] = X
X = A["hand_l"]
j = J("thumb", "l")
for k, a_ in enumerate((14, 20, 26)):
    ax = u(np.cross(u(j[min(k + 1, 2)] - j[min(k, 1)]), pl * 0.6 + d * 0.5 - r_ * 0.5))
    X = X @ Ro.from_rotvec(ax * np.radians(a_ * (1 + 0.5 * pulso(0, 0.12)))[:, None]).as_matrix()
    A[f"thumb_0{k+1}_l"] = X
# ---------- ojos: completan la mirada hacia la pelota
pel = np.array(PEL["pts"])[::2]
hp = m["p"][:, I["head"]]
Rh = A["head"]
for s in "lr":
    o = hp + np.einsum("nij,j->ni", Rh, P0["ojo_" + s] - P0["head"])
    g_ = np.einsum("nji,nj->ni", Rh, pel - o)
    yaw = np.arctan2(g_[:, 0], g_[:, 2])
    pit = np.arctan2(g_[:, 1], np.hypot(g_[:, 0], g_[:, 2]))
    if s == "l":
        print("mirada que falta (ojos) gr", np.degrees(np.abs(yaw)).max().round(), np.degrees(np.abs(pit)).max().round())
    yaw = np.radians(26) * np.tanh(yaw / np.radians(26))
    pit = np.radians(18) * np.tanh(pit / np.radians(18))
    yaw, pit = (Gs(x, 2.5, mode="wrap") for x in (yaw, pit))
    A["ojo_" + s] = Rh @ Ro.from_euler("YX", np.c_[yaw, -pit]).as_matrix()
# ---------- músculos: masa con resorte y amortiguación que sigue la aceleración del segmento
reb = {}
for s in "lr":
    for n, hz, mx in (("thigh", 7.0, 0.010), ("calf", 8.5, 0.008), ("upperarm", 9.0, 0.006)):
        nx = {"thigh": "calf", "calf": "foot", "upperarm": "lowerarm"}[n]
        x = m["p"][:, I[f"{n}_{s}"]] * 0.55 + m["p"][:, I[f"{nx}_{s}"]] * 0.45
        X_ = np.fft.fft(x, axis=0)
        w = 2 * np.pi * np.fft.fftfreq(K, 1 / K) / (K / FPS)
        w0 = 2 * np.pi * hz
        D_ = w[:, None] ** 2 * X_ / (w0**2 - w[:, None] ** 2 + 2j * 0.28 * w0 * w[:, None])
        D_[np.abs(w) > 2 * np.pi * 22] = 0
        y = np.real(np.fft.ifft(D_, axis=0))
        q = np.einsum("nji,nj->ni", A[f"{n}_{s}"], y)
        q *= 0.16
        l = np.linalg.norm(q, axis=1, keepdims=True) + 1e-9
        q = q / l * mx * np.tanh(l / mx)
        reb[f"m_{n}_{s}"] = q
        print("rebote", n, s, (l.max() * 1000).round(1), "->", (np.linalg.norm(q, axis=1).max() * 1000).round(1), "mm")
        A[f"m_{n}_{s}"] = A[f"{n}_{s}"]
rm = m["root"].mean(0)
az = np.radians(TOMA["direccion_de_camara"])
CM = np.array([rm[0], 0.85, rm[2]])
CP = CM - np.array([np.sin(az), -0.12, -np.cos(az)]) * 6.2
A["Root"] = np.tile(np.eye(3), (K, 1, 1))
names = [n for n in B if n != "Root"]
loc = {}
for n in names:
    W = A[n] @ B[n][:3, :3]
    p = PB[n]
    Wp = A[p] @ B[p][:3, :3] if p in A else np.tile(B[p][:3, :3], (K, 1, 1))
    q = Ro.from_matrix(Wp.transpose(0, 2, 1) @ W).as_quat()
    for i in range(1, K):
        if q[i] @ q[i - 1] < 0:
            q[i] *= -1
    loc[n] = q
np.savez(TRABAJO / "postura.npz", **{"W_" + n: A[n] for n in A}, root=m["root"])
P2 = slice(None, None, 2)
json.dump(
    dict(
        K=K // 2,
        FPS=FPS // 2,
        total=K,
        impactos=[round(float(a["t"]), 2) for a in A_],
        tau=tau,
        pelota=PEL,
        root=m["root"][P2].round(4).tolist(),
        quats={
            n: np.round(q[P2], 4).tolist() if np.ptp(q, 0).max() > 1e-4 else [np.round(q[0], 4).tolist()] for n, q in loc.items()
        },
        rebote={
            n: ((B[PB[n]][:3, :3].T @ q.T).T + (np.linalg.inv(B[PB[n]]) @ B[n])[:3, 3])[P2].round(5).tolist()
            for n, q in reb.items()
        },
        camara=dict(pos=[round(float(x), 3) for x in CP], mira=[round(float(x), 3) for x in CM], fov=24.0),
        paleta=dict(centro=m["rc"].tolist(), normal=m["pal"].tolist(), dir=m["blade"].tolist()),
    ),
    open(SITIO / "datos/movimiento.json", "w"),
    separators=(",", ":"),
)
