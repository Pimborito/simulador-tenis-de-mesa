"""Ubica las cámaras y junta las dos vistas en un solo cuerpo, en ejes de mesa. Escribe trabajo/<golpe>/cuerpo.npz.

La primera vista es la que se copia. La otra es otra repetición del mismo gesto: corrige sobre todo la profundidad, que con una cámara sola
queda mal, completa lo que la primera no ve y, si sigue filmando más tiempo, agrega el final (LISTO en toma.py).

Si las dos repeticiones se hicieron en lugares distintos (OTRO_LUGAR en toma.py), el lugar sale solo de la primera, por los pies.
"""

from unico import *

PROFUNDIDAD, OTRA = 0.12, 0.45  # cuánto pesa la dirección en que mira cada cámara, y la segunda vista entera
PASE = int(24 * C)  # cuadros en que se pasa de una vista a la otra al final
v1, v2 = continuas
c1, c2 = camara(v1), camara(v2)
X1, r1, M1 = en_la_mesa(v1, c1)
X2, r2, M2 = en_la_mesa(v2, c2)
X2 = X2 * largo_de_piernas(X1) / largo_de_piernas(X2)
W = np.diag([1, 1, PROFUNDIDAD**2])
R1, R2 = (Ro.from_rotvec(c[4:7]).as_matrix() for c in (c1, c2))
P1, P2 = R1.T @ W @ R1, R2.T @ W @ R2

# ---- a qué cuadro de la segunda corresponde cada uno de la primera: el camino de poses más parecidas, sin volver atrás
n, m = len(X1), len(X2)
costo = np.stack([np.einsum("kji,il,kjl->k", e, P1 + P2, e) for e in (x[TRONCO_Y_BRAZOS] - X2[:, TRONCO_Y_BRAZOS] for x in X1)])
D, de = np.full(costo.shape, np.inf), np.zeros(costo.shape, int)
D[0] = costo[0]
for i in range(1, n):
    for s in range(4):
        q = np.r_[np.full(s, np.inf), D[i - 1, : m - s]] + 0.004 * abs(s - 1)
        k = q < D[i]
        D[i][k], de[i][k] = q[k], s
    D[i] += costo[i]
k = [int(D[-1].argmin())]
for i in range(n - 1, 0, -1):
    k.append(k[-1] - de[i, k[-1]])
k = G(np.array(k[::-1], float), 12 * C)  # los dos llevan casi el mismo ritmo: los saltos del camino son ruido
# lo que la segunda filma de más va a continuación; el pase de una a la otra se hace en los últimos cuadros de la primera
solo1, t = n, np.arange(n)
if hasattr(toma, "TOCA_OTRA"):  # se sabe en qué cuadro toca cada una: ahí tienen que coincidir
    k += (toma.TOCA_OTRA - np.interp(toma.TOCA, t, k)) * np.exp(-(((t - toma.TOCA) / (48 * C)) ** 2))
    k = np.clip(k, 0, m - 1)
k = np.r_[k, np.arange(k[-1] + 1, getattr(toma, "LISTO", 0))]
n = len(k)
pasa = np.clip((np.arange(n) - (solo1 - PASE)) / (PASE - 1), 0, 1)[:, None] * (n > solo1)
sigue = lambda Y: Y[np.minimum(np.arange(n), solo1 - 1)]
X1, r1 = sigue(X1), sigue(r1)
en = lambda Y: CS(np.arange(m), Y)(k)

# ---- cada articulación, con lo que mejor ve cada cámara
Y2 = en(X2)
peso1, peso2 = np.ones((n, 24)), np.full((n, 24), OTRA)
peso2[:, [0, 1, 2]] = 0.2
peso2[:, [4, 5, 7, 8, 10, 11]] = 0.02  # a la segunda le tapa las piernas la mesa
for a, b, los in toma.TAPADO.get(v1, []):
    t = np.arange(n)
    peso1[:, los] = np.maximum(0.02, 1 - np.clip(np.minimum(t - a, b - t) / (9 * C), 0, 1))[:, None]
peso1, peso2 = peso1 * (1 - pasa), peso2 * (1 - pasa) + pasa
X = np.zeros_like(X1)
for j in range(24):
    A = peso1[:, j, None, None] * P1 + peso2[:, j, None, None] * P2
    b = peso1[:, j, None] * (X1[:, j] @ P1) + peso2[:, j, None] * (Y2[:, j] @ P2)
    X[:, j] = np.linalg.solve(A, b[..., None])[..., 0]
if getattr(toma, "OTRO_LUGAR", False):
    d, s = por_los_pies(v1, c1, X, r1)
    X, cadera = X * s, c1[1:4] + r1 * d[:, None]
else:
    # la cadera queda donde se cruzan las dos miradas
    libre = lambda r: np.eye(3) - r[:, :, None] * r[:, None]
    A1, A2 = libre(r1), libre(U(en(r2))) * 0.5
    cadera = np.linalg.solve(A1 + A2, (A1 @ c1[1:4] + A2 @ c2[1:4])[..., None])[..., 0]
    # al final hay una sola mirada: la distancia es la que da el tamaño del cuerpo
    lejos = G(leer(v2)["J"][:, 0, 2].astype(float), 6) * np.exp(c2[0]) / lente(v2)
    cadera = cadera * (1 - pasa) + en(c2[1:4] + r2 * lejos[:, None]) * pasa
aparta = np.linalg.norm(Y2 - X1, axis=2)[: solo1 - PASE]
print("las dos vistas difieren en cm: hombros", (aparta[:, [16, 17]].mean() * 100).round(1), "brazo que pega", (aparta[:, [19, 21]].mean() * 100).round(1), "cabeza", (aparta[:, 15].mean() * 100).round(1))  # fmt: skip
print("pies a cm del piso", (np.percentile((X + cadera[:, None])[:, [10, 11], 1], [5, 50, 95]) * 100).round(1))
np.savez(TRABAJO / "cuerpo.npz", X=X, cadera=cadera, k=k, M1=M1, M2=M2)
