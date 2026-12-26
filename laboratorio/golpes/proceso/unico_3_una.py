"""Ubica el cuerpo en ejes de mesa cuando hay una sola vista. Reemplaza a unico_3_unir.py. Escribe trabajo/<golpe>/cuerpo.npz.

Con una cámara sola, a qué distancia está el jugador se sabe por los pies: donde pisan, el punto que se ve está en el piso. De ahí sale también
el tamaño del cuerpo.
"""

from unico import *

PISA = 0.03  # altura de la articulación de los dedos con el pie apoyado
(v,) = continuas
c = camara(v)
X, mira, M = en_la_mesa(v, c)
n = min(len(X), toma.LISTO + 1)
X, mira, M = X[:n], mira[:n], M[:n]

# hacia dónde se ve cada pie y, siguiendo de largo, dónde está si pisa
J = leer(v)["J"][:n].astype(float)
al_piso, quieto = [], []
for p in (10, 11):
    uv = J[:, p, :2] / J[:, p, 2:] * lente(v) + centro(v)
    r = np.c_[quieta(v, np.arange(n), uv) / np.exp(c[0]), np.ones(n)] @ Ro.from_rotvec(c[4:7]).as_matrix()
    q = c[1:4] + r * ((PISA - c[2]) / r[:, 1])[:, None]
    al_piso.append(G(q, 2, axis=0))
    va = np.linalg.norm(np.gradient(G(uv, 2, axis=0), axis=0), axis=1)  # píxeles por cuadro
    quieto.append(np.clip(1.5 - va / 4, 0, 1))
al_piso, quieto = np.array(al_piso), np.array(quieto)


def distancias(s):
    """La distancia a la cadera en cada cuadro, si el cuerpo mide s veces lo que dice la captura, y cuánto erran los pies."""
    pide = al_piso - s * X[:, [10, 11]].transpose(1, 0, 2) - c[1:4]  # de la cámara a la cadera, según cada pie
    d = np.einsum("pni,ni->pn", pide, mira)
    w = quieto + 1e-3
    d = G((w * d).sum(0), 5) / G(w.sum(0), 5)
    return d, np.sqrt((quieto[..., None] * (pide - mira * d[:, None]) ** 2).sum() / quieto.sum())


s = min(np.arange(0.85, 1.2, 0.005), key=lambda s: distancias(s)[1])
d, erra = distancias(s)
print("el cuerpo mide", s.round(3), "veces lo de la captura; distancia", d.min().round(2), "a", d.max().round(2), "m (la captura:", (J[:, 0, 2].mean()).round(2), "); los pies erran cm", (erra * 100).round(1))  # fmt: skip
cadera = c[1:4] + mira * d[:, None]
X = X * s
print("dónde pisa, cm (derecha, atrás):", *("ID"[i] + " " + str((q[[0, n // 2, n - 1]][:, [0, 2]] * 100).round().astype(int).tolist()) for i, q in enumerate(al_piso)))  # fmt: skip
np.savez(TRABAJO / "cuerpo.npz", X=X, cadera=cadera, k=np.arange(n), M1=M)
