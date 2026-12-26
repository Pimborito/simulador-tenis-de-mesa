"""Del ciclo y la toma continua al lazo que usa la miniatura, en ejes de mesa (x derecha, y arriba, -z hacia el rival), a 200 por segundo.

Escribe ../../trabajo/lazo-<golpe>.npz. El detalle rápido sale del ciclo, donde se juntan todas las repeticiones; de la toma continua quedan
el cuerpo entero y lo que cambia de un golpe a otro.
"""

from scipy.optimize import least_squares
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import lsqr
from comun import *

FPS = 200
Z, Q = np.load(TRABAJO / "ciclo.npz"), np.load(TRABAJO / "paleta.npz")
CS = CubicSpline
J, e = cuerpo(principal), Z["e"]
paso = int(FPS / VISTAS[principal]["por_segundo"])
n, P = len(J), np.median(np.diff(e))
fase = CS(np.r_[e[0] - P, e, e[-1] + P], np.arange(len(e) + 2) - 1.0)
t, tf = np.arange(n), np.arange((n - 1) * paso + 1) / paso
f, ff = fase(t), fase(tf)
propio = (J - J[:, :1]) - periodica(Z["propio"])(f % 1)  # lo que cada golpe tiene de distinto
for j in range(24):
    propio[:, j] = G(propio[:, j], 2.0 if j in (HOM_D, COD_D, MUN_D, DED_D) else 1.1, axis=0)
W = periodica(Z["X"])(ff % 1) + CS(t, propio)(tf) + CS(t, G(J[:, 0], 1.2, axis=0))(tf)[:, None]
rapidez = lambda x: np.linalg.norm(np.gradient(x, axis=0), axis=1) * FPS

# ---- la vertical: pies planos y a la misma altura, y las cámaras de frente y de costado derechas
PIE = {"I": (7, 10), "D": (8, 11)}  # tobillo y punta
en_imagen = W[..., :2] / W[..., 2:] * np.median(W[:, 0, 2])  # no depende de la profundidad
lento = {s: rapidez(G(en_imagen[:, p], 6, axis=0)) for s, (_, p) in PIE.items()}
quieto = {s: v < 0.3 for s, v in lento.items()}
derechas = [Z[f"{v}_R"][:, 0] for v in continuas[1:]]


def vertical(q):
    m = U(np.array([q[0], -1, q[1]]))
    a = np.concatenate([(W[quieto[s], k] - W[quieto[s], p]) @ m for s, (k, p) in PIE.items()]) - 0.055
    b = np.subtract(*[np.median(W[quieto[s], p], 0) for s, (_, p) in PIE.items()]) @ m
    return np.r_[a / np.sqrt(len(a)), b * 2, [m @ x * 0.35 for x in derechas]]


o = least_squares(vertical, [0, 0]).x
arriba = U(np.array([o[0], -1, o[1]]))
al_rival = -Z["frente_R"][:, 2]  # la cámara de frente mira a lo largo de la mesa
al_rival = U(al_rival - arriba * (al_rival @ arriba))
B = np.stack([np.cross(al_rival, arriba), arriba, -al_rival])
W = W @ B.T
W -= [np.median(W[:, 0, 0]), 0, np.median(W[:, 0, 2])]
W[..., 1] -= np.median(np.concatenate([W[quieto[s], p, 1] for s, (_, p) in PIE.items()])) - 0.03

# ---- huesos de largo fijo, iguales de los dos lados
L = np.r_[0, [np.median(np.linalg.norm(W[:, j] - W[:, PADRE[j]], axis=1)) for j in range(1, 24)]]
for a in (1, 4, 7, 10, 13, 16, 18, 20, 22):
    L[a] = L[a + 1] = (L[a] + L[a + 1]) / 2
largo = W.copy()
for j in range(1, 24):
    largo[:, j] = largo[:, PADRE[j]] + U(W[:, j] - W[:, PADRE[j]]) * L[j]
W = largo


# ---- el cuerpo entero se corre lo justo para que el pie apoyado no patine: los pies no se clavan
s = slice(None, None, 4)
m = len(W[s])
corre = np.zeros((m, 3))
for eje in range(3):
    filas, valores = [], []

    def pedir(donde, cuanto, vale, peso):
        filas.append([(i, c * peso) for i, c in zip(donde, cuanto)])
        valores.append(vale * peso)

    for i in range(m - 1):
        for k, (_, p) in PIE.items():
            w = float(np.clip(1 - lento[k][s][i] / 0.45, 0, 1))
            if w > 0:
                pedir([i + 1, i], [1, -1], W[s][i, p, eje] - W[s][i + 1, p, eje], 14 * w)
        pedir([i + 1, i], [1, -1], 0, 0.5)
        if i:
            pedir([i - 1, i, i + 1], [1, -2, 1], 0, 8)
    for i in range(m):
        pedir([i], [1], 0, 0.03)
        for k, (_, p) in PIE.items():
            if eje == 1 and lento[k][s][i] < 0.35:
                pedir([i], [1], 0.03 - W[s][i, p, 1], 0.6)
    r, c, v = zip(*[(r, i, x) for r, q in enumerate(filas) for i, x in q])
    corre[:, eje] = lsqr(coo_matrix((v, (r, c)), shape=(len(filas), m)).tocsr(), np.array(valores))[0]
W = W + CS(np.arange(m) * 4, corre)(np.arange(len(W)))[:, None]
apoya = np.stack([lento[k] < 0.35 for k in "ID"]).astype(float)
for (k, (_, p)), a in zip(PIE.items(), apoya):
    print("pie", k, "apoyado", a.mean().round(2), "patina m/s", np.median(rapidez(W[:, p])[a > 0]).round(2))


# ---- la mano y la paleta van pegadas al antebrazo
def ejes(J):
    a, b = U(J[:, COD_D] - J[:, HOM_D]), U(J[:, MUN_D] - J[:, COD_D])
    y = U(np.cross(a, b))
    return np.stack([b, y, np.cross(b, y)], -1)


H = np.stack([Q[k] for k in ("mano", "hoja", "cara")], 2)
H[:, :, 0] = np.cross(H[:, :, 1], H[:, :, 2])  # un marco derecho; los dedos salen después del agarre
H = ejes(W) @ rotacion(periodica(np.einsum("nji,njk->nik", ejes(Z["X"] @ B.T), B @ H))(ff % 1))
hoja, cara = H[:, :, 1], H[:, :, 2]
mano = hoja * np.cos(AGARRE) + np.cross(cara, hoja) * np.sin(AGARRE)
cen = W[:, MUN_D] + mano * 0.075 + hoja * 0.15
W[:, DED_D] = W[:, MUN_D] + mano * 0.085

# ---- el lazo: dos toques con el cuerpo casi igual, separados por al menos cinco golpes
toca = np.interp(np.arange(len(e)) + toma.CONTACTO, ff, np.arange(len(ff)))
v = np.gradient(cen, axis=0) * FPS
print("al pegar: hoja m/s (derecha, arriba, al rival)", (v[toca.astype(int)].mean(0) * [1, 1, -1]).round(1), "a", cen[toca.astype(int), 1].mean().round(2), "m")  # fmt: skip
antes = np.arange(-80, 1, 8)
pares = [(i, j) for i in range(1, len(e) - 1) for j in range(i + 5, len(e)) if toca[j] < len(W)]
salto = lambda i, j: np.linalg.norm(W[int(toca[i]) + antes] - W[int(toca[j]) + antes], axis=2).mean()
i, j = min(pares, key=lambda q: salto(*q))
a, b = (int(round(toca[q])) for q in (i, j))
K = b - a
k = np.arange(K)
w = np.clip((k - (K - 80)) / 80, 0, 1)
w = w**3 * (w * (6 * w - 15) + 10)


def cerrar(S):
    q = w.reshape((-1,) + (1,) * (S.ndim - 1))
    return (1 - q) * S[a + k] + q * S[np.maximum(a + k - K, 0)]


np.savez(
    TRABAJO.parent / f"lazo-{GOLPE}.npz", q=cerrar(W), mano=U(cerrar(mano)), hoja=U(cerrar(hoja)), cara=U(cerrar(cara)), cen=cerrar(cen),
    ap=np.stack([cerrar(x) for x in apoya]) > 0.75, ev=toca[i:j] - toca[i], K=K, FPS=FPS,
)  # fmt: skip
print("lazo de", j - i, "golpes,", K / FPS, "s; empalma con", (salto(i, j) * 100).round(1), "cm de diferencia")
