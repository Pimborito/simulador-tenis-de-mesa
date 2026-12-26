"""Lo que comparten los pasos de un gesto que se hace una sola vez, como un saque: no hay repeticiones para promediar, pero se ve la mesa.

Con la mesa y, si se la siguió, la caída de la pelota se sabe dónde está cada cámara, y todo queda medido en ejes de mesa: x hacia la derecha de quien saca, desde
el medio; y desde el piso; z desde el borde, negativo hacia el rival.
"""

from scipy.interpolate import CubicSpline as CS
from scipy.optimize import least_squares
from comun import *

ANCHO, LARGO, ALTO, RED = 1.525, 2.74, 0.76, 0.1525
PUNTOS = dict(
    esquina=(-ANCHO / 2, ALTO, 0),
    otra_esquina=(ANCHO / 2, ALTO, 0),
    reves_en_la_red=(-ANCHO / 2, ALTO, -LARGO / 2),
    punta_de_la_red=(-ANCHO / 2 - RED, ALTO + RED, -LARGO / 2),
    otra_punta=(ANCHO / 2 + RED, ALTO + RED, -LARGO / 2),
    medio=(0, ALTO, 0),
    otra_esquina_del_rival=(ANCHO / 2, ALTO, -LARGO),
    pie_de_la_red=(-ANCHO / 2 - RED, ALTO, -LARGO / 2),
)
lente = lambda v: VISTAS[v]["lente"]


def temblor(v):
    """Cuánto se movió la imagen en cada cuadro respecto del primero: x, y en píxeles, y giro en grados."""
    r = leer(v)["fondo"]
    return np.stack([G(median_filter(r[:, k], 9), 3) for k in (0, 1, 3)], 1)


def quieta(v, k, p):
    """Unos puntos de la imagen, desde el medio, como se verían si la cámara no se hubiera movido."""
    t = temblor(v)
    m = np.stack([np.interp(np.atleast_1d(k), np.arange(len(t)), t[:, j]) for j in range(3)], 1)
    q, a = np.asarray(p, float) - centro(v) - m[:, :2], -np.radians(m[:, 2])
    return np.stack([q[:, 0] * np.cos(a) - q[:, 1] * np.sin(a), q[:, 0] * np.sin(a) + q[:, 1] * np.cos(a)], 1)


def proyectar(c, P):
    q = (P - c[1:4]) @ Ro.from_rotvec(c[4:7]).as_matrix().T
    return q[:, :2] / q[:, 2:] * np.exp(c[0])


def camara(v):
    """Lente, lugar y giro de la cámara: los que ponen la mesa donde se la ve y hacen caer la pelota con la gravedad."""
    m = dict(toma.MESA[v])
    k = m.pop("cuadro")
    P, Q = np.array([PUNTOS[n] for n in m]), quieta(v, np.full(len(m), k), list(m.values()))
    b = np.zeros((0, 3))
    if hasattr(toma, "PELOTA"):
        b = leer_pelota(v)
        b = b[np.any([(b[:, 0] >= i) & (b[:, 0] <= f) for i, f in toma.PELOTA[v]["cae"]], 0)]
    uv, t = quieta(v, b[:, 0], b[:, 1:]), ((b[:, 0] - 80) / toma.POR_SEGUNDO)[:, None]
    cae = lambda c: c[7:10] + c[10:13] * t - np.array([0, 4.83, 0]) * t**2  # algo menos que 4,905: el aire la frena

    def error(c):
        return np.r_[(proyectar(c, P) - Q).ravel() * 0.5, ((proyectar(c, cae(c)) - uv) * 0.3).ravel()]

    mejor = None
    for lugar in ((3.0, 1.7, 5.0), (4.8, 2.0, -0.7), (5.3, 2.1, 8.9)):
        z = U(np.array([-0.9, 0.9, 0]) - lugar)
        x = U(np.cross(z, [0, 1, 0]))
        c0 = np.r_[np.log(lente(v)), lugar, Ro.from_matrix(np.stack([x, np.cross(z, x), z])).as_rotvec(), -1, 1.8, 0.2, 0, 0, 0]
        escala = np.r_[0.1, 1, 1, 1, 0.1, 0.1, 0.1, 1, 1, 1, 0.3, 0.3, 0.3]
        o = least_squares(error, c0, x_scale=escala, loss="soft_l1", max_nfev=3000)
        mejor = o if mejor is None or o.cost < mejor.cost else mejor
    c = mejor.x
    print(v, "lente", np.exp(c[0]).round(), "lugar", c[1:4].round(2), "error en la mesa, píxeles", np.abs(proyectar(c, P) - Q).max(1).round(1))
    return c


def leer_pelota(v):
    return np.load(DATOS / f"{v}-pelota.npy")


def en_la_mesa(v, c):
    """El cuerpo en ejes de mesa, desde la cadera; hacia dónde se ve la cadera; y el giro que corrige el movimiento de la cámara."""
    J, R = leer(v)["J"].astype(float), Ro.from_rotvec(c[4:7]).as_matrix()
    uv = J[:, 0, :2] / J[:, 0, 2:] * lente(v) + centro(v)
    como = U(np.c_[(uv - centro(v)) / lente(v), np.ones(len(J))])
    real = U(np.c_[quieta(v, np.arange(len(J)), uv) / np.exp(c[0]), np.ones(len(J))])
    eje = np.cross(como, real)
    s = np.linalg.norm(eje, axis=1, keepdims=True)
    Q = Ro.from_rotvec(eje / np.maximum(s, 1e-9) * np.arcsin(s)) * Ro.from_euler("z", -temblor(v)[:, 2:], degrees=True)
    Q = Q.as_matrix()
    return np.einsum("nij,nkj->nki", Q, J - J[:, :1]) @ R, real @ R, np.einsum("nji,jk->nik", Q, R)
