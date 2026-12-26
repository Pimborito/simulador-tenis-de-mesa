"""La mano del saque péndulo: pellizca la paleta por el cuello con el pulgar y el índice, y suelta el mango para que la muñeca se mueva.

Va en los ejes de la mano de la paleta (x mano, y cara de la derecha, z hoja) y reemplaza solo a la mano: la paleta es la misma. Escribe
sitio/datos/mano-saque.{bin,json}, con el mismo formato que las piezas de modelo.bin. La muñeca queda en -PUNO de los saques.
"""

import json
import numpy as np
from rutas import SITIO
from formas import *
from mathutils.bvhtree import BVHTree
from medidas import NUMERO

MUNECA = V((-0.12, -0.06, -0.14))
limpiar()
with dentro_de(objeto("Mano de saque", None)):
    q = [
        bola(MUNECA + V((0.004, 0.004, 0.012)), (0.070, 0.066, 0.072), "piel", n=28),
        bola((-0.098, -0.046, -0.062), (0.066, 0.072, 0.098), "piel", n=32),
        bola((-0.090, -0.012, -0.020), (0.052, 0.062, 0.078), "piel", n=28),
    ]
    # el pulgar, acostado sobre la goma de la derecha, al borde de la hoja
    q.append(
        tubo(
            "Pulgar",
            [(-0.108, -0.005, -0.075), (-0.106, 0.036, -0.030), (-0.088, 0.058, 0.028), (-0.054, 0.060, 0.078), (-0.012, 0.055, 0.112), (0.028, 0.050, 0.134), (0.052, 0.046, 0.146)],
            [0.050, 0.053, 0.049, 0.042, 0.038, 0.031, 0.012],
            "piel",
            n=16,
        )
    )  # fmt: skip
    # el índice, por atrás, sobre la goma del revés
    q.append(
        tubo(
            "Índice",
            [(-0.104, -0.070, -0.040), (-0.098, -0.092, 0.020), (-0.066, -0.084, 0.080), (-0.020, -0.066, 0.122), (0.036, -0.055, 0.150), (0.086, -0.051, 0.168), (0.106, -0.049, 0.174)],
            [0.046, 0.045, 0.040, 0.036, 0.033, 0.028, 0.011],
            "piel",
            n=16,
        )
    )  # fmt: skip
    # los otros tres, doblados por detrás del mango sin apretarlo
    for h, r, largo in ((-0.022, 0.037, 1.0), (-0.078, 0.035, 0.95), (-0.130, 0.031, 0.82)):
        p = [(-0.100, -0.086, h), (-0.066, -0.122, h + 0.006), (-0.020, -0.140, h + 0.010), (0.022, -0.132, h + 0.010), (0.048, -0.104, h + 0.006), (0.046, -0.078, h), (0.026, -0.066, h - 0.004)]
        q.append(tubo("Dedo", [(x * (largo if x > 0 else 1), y, z) for x, y, z in p], [r * k for k in (1.18, 1.1, 1.0, 0.98, 0.94, 0.84, 0.36)], "piel", (0, 0, 1), 16, 2))  # fmt: skip
    mano = fundir("Mano", q, 0.0044, 6)
bpy.context.view_layer.update()
me = bpy.data.meshes.new_from_object(mano.evaluated_get(bpy.context.evaluated_depsgraph_get()))
me.transform(mano.matrix_world)
me.calc_loop_triangles()
n = len(me.vertices)
P, N, T = np.empty(n * 3), np.empty(n * 3), np.empty(len(me.loop_triangles) * 3, int)
me.vertices.foreach_get("co", P)
me.vertices.foreach_get("normal", N)
me.loop_triangles.foreach_get("vertices", T)
P, N, T = P.reshape(-1, 3), N.reshape(-1, 3), T.reshape(-1, 3)

# los surcos entre los dedos, más oscuros: la misma cuenta que en empacar.py
rayos = np.random.RandomState(3).normal(size=(40, 3))
rayos /= np.linalg.norm(rayos, axis=1, keepdims=True)
arbol, luz = BVHTree.FromPolygons(P.tolist(), T.tolist()), np.ones(n)
for k in range(n):
    o, c, a, b = V(P[k] + N[k] * 0.004), rayos @ N[k], 0.0, 0.0
    for r, w in zip(rayos[c > 0.05], c[c > 0.05]):
        h = arbol.ray_cast(o, V(r), 0.12)[3]
        a, b = a + w * (1 if h is None else (h / 0.12) ** 0.7), b + w
    luz[k] = a / b

lo, hi, bin_ = P.min(0), P.max(0), bytearray()
m = dict(tejido="piel", clave="piel", n=n, lo=lo.round(6).tolist(), hi=hi.round(6).tolist(), partes=["mano"])
uno = np.ones(n)
huesos, pesos = np.zeros((n, 4), np.uint8), np.zeros((n, 4), np.uint8)
huesos[:, 0], pesos[:, 0] = NUMERO["manoD"], 255
for c, a in (
    ("pos", ((P - lo) / (hi - lo) * 65535).round().astype(np.uint16)),
    ("nor", np.c_[(N * 127).round(), np.zeros(n)].astype(np.int8)),
    ("extra", (np.stack([luz, uno / 2, uno, uno], 1) * 255).round().astype(np.uint8)),
    ("huesos", huesos),
    ("pesos", pesos),
    ("caras", T.ravel().astype(np.uint32)),
):
    bin_ += b"\0" * (-len(bin_) % 4)
    m[c] = [len(bin_), int(a.size)]
    bin_ += a.tobytes()
open(SITIO / "datos/mano-saque.bin", "wb").write(bin_)
json.dump(m, open(SITIO / "datos/mano-saque.json", "w"), separators=(",", ":"))
print("mano de saque:", n, "vértices,", round(len(bin_) / 1e3), "KB")
