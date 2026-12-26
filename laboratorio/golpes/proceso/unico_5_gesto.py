"""Del cuerpo y la paleta al gesto que usa la miniatura, a 200 muestras por segundo. Escribe ../../trabajo/lazo-<golpe>.npz.

Está en ejes de mesa, y la cámara ya da la vertical y el piso. Empieza y termina quieto: la espera y la vuelta las agrega la miniatura.
"""

from scipy.sparse import coo_matrix
from scipy.sparse.linalg import lsqr
from unico import *

FPS = 200
Z, Q = np.load(TRABAJO / "cuerpo.npz"), np.load(TRABAJO / "paleta.npz")
n = len(Z["X"])
t, tf = np.arange(n), np.arange(0, n - 1, toma.POR_SEGUNDO / FPS)
rapidez = lambda x: np.linalg.norm(np.gradient(x, axis=0), axis=1) * FPS
C = toma.POR_SEGUNDO / 120  # los suavizados están pensados para 120 cuadros por segundo
W = Z["X"] + G(Z["cadera"], 6 * C, axis=0)[:, None]
# el brazo que pega se suaviza poco solo alrededor del toque, que es cuando va rápido: en el resto, lo que tiembla es la captura
al_pegar = (np.clip(((t - toma.TOCA) / C + 42) / 14, 0, 1) * np.clip((34 - (t - toma.TOCA) / C) / 14, 0, 1))[:, None]
suave = lambda y: al_pegar * G(y, getattr(toma, "SUAVE", 1.6 * C), axis=0) + (1 - al_pegar) * G(y, 5 * C, axis=0)
for j in range(24):
    W[:, j] = suave(W[:, j]) if j in (HOM_D, COD_D, MUN_D, DED_D) else G(W[:, j], (3.2 if j < 12 else 4) * C, axis=0)
muneca = W[:, MUN_D].copy()
W = CS(t, W)(tf)

# ---- huesos de largo fijo, iguales de los dos lados
L = np.r_[0, [np.median(np.linalg.norm(W[:, j] - W[:, PADRE[j]], axis=1)) for j in range(1, 24)]]
for a in (1, 4, 7, 10, 13, 16, 18, 20, 22):
    L[a] = L[a + 1] = (L[a] + L[a + 1]) / 2
fijo = W.copy()
for j in range(1, 24):
    fijo[:, j] = fijo[:, PADRE[j]] + U(W[:, j] - W[:, PADRE[j]]) * L[j]
W = fijo

# ---- el cuerpo entero se corre lo justo para que el pie apoyado no patine ni se hunda
PIE = {"I": 10, "D": 11}
lento = {k: rapidez(G(W[:, p], 8, axis=0)) for k, p in PIE.items()}
s = slice(None, None, 4)
m = len(W[s])
corre = np.zeros((m, 3))
for eje in range(3):
    filas, valores = [], []

    def pedir(donde, cuanto, vale, peso):
        filas.append([(i, c * peso) for i, c in zip(donde, cuanto)])
        valores.append(vale * peso)

    for i in range(m):
        pedir([i], [1], 0, 0.05)
        for k, p in PIE.items():
            apoya = float(np.clip(1 - lento[k][s][i] / 0.5, 0, 1))
            if apoya > 0 and i < m - 1:
                pedir([i + 1, i], [1, -1], W[s][i, p, eje] - W[s][i + 1, p, eje], 10 * apoya)
            if eje == 1 and lento[k][s][i] < 0.35:
                pedir([i], [1], 0.03 - W[s][i, p, 1], 0.6)
        if i < m - 1:
            pedir([i + 1, i], [1, -1], 0, 0.5)
        if 0 < i < m - 1:
            pedir([i - 1, i, i + 1], [1, -2, 1], 0, 8)
    r, c, v = zip(*[(r, i, x) for r, q in enumerate(filas) for i, x in q])
    corre[:, eje] = lsqr(coo_matrix((v, (r, c)), shape=(len(filas), m)).tocsr(), np.array(valores))[0]
W = W + CS(np.arange(m) * 4, corre)(np.arange(len(W)))[:, None]
apoyo = np.stack([(lento[k] < 0.35) & (W[:, p, 1] < 0.09) for k, p in PIE.items()])
print("se corre hasta cm", (abs(corre).max(0) * 100).round(1), "apoyado", apoyo.mean(1).round(2))

# ---- la paleta va con la mano ya suavizada
R = rotacion(CS(t, G(Q["R"], 0.8 * C, axis=0))(tf))
cen = W[:, MUN_D] + CS(t, suave(Q["sale"] + Z["X"][:, MUN_D] + G(Z["cadera"], 6 * C, axis=0)) - muneca)(tf)
toca = toma.TOCA / toma.POR_SEGUNDO * FPS
v, i = np.gradient(cen, axis=0) * FPS, int(round(toca))
print("al pegar: hoja m/s (derecha, arriba, al rival)", (v[i] * [1, 1, -1]).round(1), "a", cen[i, 1].round(2), "m; la cara mira", (R[i, :, 1] * [1, 1, -1]).round(2))  # fmt: skip
np.savez(
    TRABAJO.parent / f"lazo-{GOLPE}.npz", q=W, hoja=R[:, :, 2], cara=R[:, :, 1], cen=cen, ap=apoyo, toca=toca,
    suelta=getattr(toma, "SUELTA", 0) / toma.POR_SEGUNDO * FPS, K=len(W), FPS=FPS,
)  # fmt: skip
