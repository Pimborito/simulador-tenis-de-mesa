"""Ubica el cuerpo en ejes de mesa cuando hay una sola vista. Reemplaza a unico_3_unir.py. Escribe trabajo/<golpe>/cuerpo.npz.

Con una cámara sola, a qué distancia está el jugador se sabe por los pies: donde pisan, el punto que se ve está en el piso. De ahí sale también
el tamaño del cuerpo.
"""

from unico import *

(v,) = continuas
c = camara(v)
X, mira, M = en_la_mesa(v, c)
n = min(len(X), toma.LISTO + 1)
X, mira, M = X[:n], mira[:n], M[:n]
d, s = por_los_pies(v, c, X, mira)
np.savez(TRABAJO / "cuerpo.npz", X=X * s, cadera=c[1:4] + mira * d[:, None], k=np.arange(n), M1=M)
