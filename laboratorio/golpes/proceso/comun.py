"""Lo que comparten los pasos: la carpeta del golpe, la lectura de las vistas y las cuentas del ciclo.

Todos los pasos se corren igual: python3 paso.py golpe   (el golpe es una carpeta al lado de proceso/, con su toma.py y sus datos/)
"""

import importlib.util, sys
from pathlib import Path
import numpy as np
from scipy.interpolate import CubicSpline
from scipy.ndimage import gaussian_filter1d as G, median_filter
from scipy.spatial.transform import Rotation as Ro

RAIZ = Path(__file__).resolve().parent.parent
GOLPE = sys.argv[1]
DATOS = RAIZ / GOLPE / "datos"  # lo medido en los videos
TRABAJO = RAIZ.parent / "trabajo" / GOLPE  # lo que se va generando y los videos: no se sube
TRABAJO.mkdir(parents=True, exist_ok=True)
_e = importlib.util.spec_from_file_location("toma", RAIZ / GOLPE / "toma.py")
toma = importlib.util.module_from_spec(_e)
_e.loader.exec_module(toma)
VISTAS, LENTE = toma.VISTAS, toma.LENTE

N = 160  # partes en que se divide el ciclo del golpe
RADIO = 0.078  # de la goma, en metros
AGARRE = np.radians(47.4)  # entre los dedos y la hoja, medido en la prueba 1
# articulaciones de la captura
CADERA, HOM_I, HOM_D, COD_I, COD_D, MUN_I, MUN_D, DED_D = 0, 16, 17, 18, 19, 20, 21, 23
PADRE = [-1, 0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 9, 9, 12, 13, 14, 16, 17, 18, 19, 20, 21]
TRONCO_Y_BRAZOS = [1, 2, 3, 6, 9, 12, 15, 16, 17, 18, 19, 20, 21]
PIERNAS = ([4, 5, 7, 8], [1, 2, 4, 5])

U = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True)
continuas = [v for v, d in VISTAS.items() if not d.get("lenta")]
principal = continuas[0]  # de ella sale el cuerpo entero, con sus diferencias entre golpe y golpe


def leer(v):
    return np.load(DATOS / f"{v}.npz")


def centro(v):
    return np.array(VISTAS[v]["imagen"]) / 2


def paneo(v):
    """El giro de la cámara en cada cuadro, medido con el fondo."""
    z = leer(v)
    n = len(z["J"])
    if "fondo" not in z:
        return np.repeat(np.eye(3)[None], n, 0)
    r, t = z["fondo"], np.arange(n)
    mal = (r[:, 4] < 20) | (abs(r[:, 2] - 1) > 0.01)
    x, y = (G(median_filter(np.interp(t, t[~mal], r[~mal, k]), 7), 2) for k in (0, 1))
    return Ro.from_rotvec(np.c_[y / LENTE, -x / LENTE, 0 * t]).as_matrix()


def cuerpo(v):
    """Las articulaciones con la cámara quieta."""
    return np.einsum("nij,nkj->nki", paneo(v), leer(v)["J"].astype(float))


def base(f, h):
    """Ondas del ciclo: 1, cos, sen, cos 2, sen 2..."""
    k = 2 * np.pi * np.arange(1, h + 1) * np.asarray(f)[:, None]
    return np.c_[np.ones(len(k)), np.stack([np.cos(k), np.sin(k)], 2).reshape(len(k), -1)]


def freno(h, n):
    """Cuánto se frena cada onda: las rápidas, más."""
    return np.diag(np.r_[0, np.repeat(np.arange(1, h + 1), 2)] ** 4 * 2e-5 * n)


def periodica(y):
    return CubicSpline(np.arange(N + 1) / N, np.concatenate([y, y[:1]]), bc_type="periodic")


def rotacion(m):
    """La rotación más cercana a cada matriz."""
    u, _, v = np.linalg.svd(m)
    return u @ v


def largo_de_piernas(x):
    return np.linalg.norm(x[:, PIERNAS[0]] - x[:, PIERNAS[1]], axis=2).mean()
