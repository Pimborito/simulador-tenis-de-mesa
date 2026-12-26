"""Lo que comparten los pasos de un gesto que se hace una sola vez, como un saque: no hay repeticiones para promediar, pero se ve la mesa.

Con la mesa y, si se la siguió, la caída de la pelota se sabe dónde está cada cámara, y todo queda medido en ejes de mesa: x hacia la derecha de quien saca, desde
el medio; y desde el piso; z desde el borde, negativo hacia el rival.
"""

from scipy.interpolate import CubicSpline as CS
from scipy.optimize import least_squares
from comun import *

ANCHO, LARGO, ALTO, RED = 1.525, 2.74, 0.76, 0.1525
PISA = 0.03  # altura de la articulación de los dedos con el pie apoyado
C = toma.POR_SEGUNDO / 120  # los suavizados están pensados para 120 cuadros por segundo
PUNTOS = dict(
    esquina=(-ANCHO / 2, ALTO, 0),
    otra_esquina=(ANCHO / 2, ALTO, 0),
    reves_en_la_red=(-ANCHO / 2, ALTO, -LARGO / 2),
    punta_de_la_red=(-ANCHO / 2 - RED, ALTO + RED, -LARGO / 2),
    otra_punta=(ANCHO / 2 + RED, ALTO + RED, -LARGO / 2),
    medio=(0, ALTO, 0),
    otra_esquina_del_rival=(ANCHO / 2, ALTO, -LARGO),
    pie_de_la_red=(-ANCHO / 2 - RED, ALTO, -LARGO / 2),
    otro_pie_de_la_red=(ANCHO / 2 + RED, ALTO, -LARGO / 2),
    esquina_del_rival=(-ANCHO / 2, ALTO, -LARGO),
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
    # un punto que en ese cuadro está tapado se marca en otro, que va como tercer número
    P, Q = np.array([PUNTOS[n] for n in m]), quieta(v, [x[2] if len(x) > 2 else k for x in m.values()], [x[:2] for x in m.values()])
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


def articulaciones(v):
    """Las de la captura, con la muñeca que pega donde se la marcó a mano (MUNECA en toma.py): cuando el brazo apunta a la cámara, la captura la corre."""
    J = leer(v)["J"].astype(float)
    marcas = getattr(toma, "MUNECA", {}).get(v)
    if marcas:
        k = np.array(sorted(marcas))
        uv = J[k, MUN_D, :2] / J[k, MUN_D, 2:] * lente(v) + centro(v)
        falta = np.array([marcas[i] for i in k]) - uv
        print(v, "muñeca corrida, píxeles", np.linalg.norm(falta, axis=1).round().astype(int).tolist())
        # entre una marca y otra se reparte; a 4 cuadros de la última, manda la captura
        lejos = [i for i in np.r_[k - 4, k + 4] if abs(k - i).min() >= 4]
        t, k_, valor = np.arange(len(J)), np.r_[k, lejos], np.r_[falta, np.zeros((len(lejos), 2))]
        o = np.argsort(k_)
        corre = np.stack([np.interp(t, k_[o], valor[o, c]) for c in range(2)], 1)
        J[:, [MUN_D, DED_D], :2] += (corre / lente(v))[:, None] * J[:, [MUN_D, DED_D], 2:]
    return J


def en_la_mesa(v, c):
    """El cuerpo en ejes de mesa, desde la cadera; hacia dónde se ve la cadera; y el giro que corrige el movimiento de la cámara."""
    J, R = articulaciones(v), Ro.from_rotvec(c[4:7]).as_matrix()
    uv = J[:, 0, :2] / J[:, 0, 2:] * lente(v) + centro(v)
    como = U(np.c_[(uv - centro(v)) / lente(v), np.ones(len(J))])
    real = U(np.c_[quieta(v, np.arange(len(J)), uv) / np.exp(c[0]), np.ones(len(J))])
    eje = np.cross(como, real)
    s = np.linalg.norm(eje, axis=1, keepdims=True)
    Q = Ro.from_rotvec(eje / np.maximum(s, 1e-9) * np.arcsin(s)) * Ro.from_euler("z", -temblor(v)[:, 2:], degrees=True)
    Q = Q.as_matrix()
    return np.einsum("nij,nkj->nki", Q, J - J[:, :1]) @ R, real @ R, np.einsum("nji,jk->nik", Q, R)


def por_los_pies(v, c, X, mira):
    """A qué distancia de la cámara está la cadera en cada cuadro, y cuántas veces lo de la captura mide el cuerpo: lo dicen los pies, que pisan el piso."""
    # hacia dónde se ve cada pie y, siguiendo de largo, dónde está si pisa
    n = len(X)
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
        pide = al_piso - s * X[:, [10, 11]].transpose(1, 0, 2) - c[1:4]  # de la cámara a la cadera, según cada pie
        d = np.einsum("pni,ni->pn", pide, mira)
        w = quieto + 1e-3
        d = G((w * d).sum(0), 5) / G(w.sum(0), 5)
        return d, np.sqrt((quieto[..., None] * (pide - mira * d[:, None]) ** 2).sum() / quieto.sum())

    s = min(np.arange(0.85, 1.2, 0.005), key=lambda s: distancias(s)[1])
    d, erra = distancias(s)
    print("el cuerpo mide", s.round(3), "veces lo de la captura; distancia", d.min().round(2), "a", d.max().round(2), "m (la captura:", (J[:, 0, 2].mean()).round(2), "); los pies erran cm", (erra * 100).round(1))  # fmt: skip
    print("dónde pisa, cm (derecha, atrás):", *("ID"[i] + " " + str((q[[0, n // 2, n - 1]][:, [0, 2]] * 100).round().astype(int).tolist()) for i, q in enumerate(al_piso)))  # fmt: skip
    return d, s
