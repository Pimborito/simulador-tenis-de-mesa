"""Junta las repeticiones de todas las cámaras en un solo ciclo del golpe. Escribe trabajo/<golpe>/ciclo.npz.

Cada cámara ve bien lo que está en su imagen y mal la profundidad: al promediar, la dirección en que mira pesa poco. Las cámaras no se miden:
su giro sale de que todas ven el mismo cuerpo.
"""

from scipy.optimize import least_squares
from scipy.signal import find_peaks
from comun import *

ONDAS, PROFUNDIDAD = 9, 0.12


def marco(J):
    x = U(J[:, HOM_D] - J[:, HOM_I])
    y = (J[:, HOM_I] + J[:, HOM_D]) / 2 - (J[:, 1] + J[:, 2]) / 2
    y = U(y - x * (y * x).sum(-1, keepdims=True))
    return np.stack([x, y, np.cross(y, x)], 2)


def golpes(J, fps):
    """El cuadro, con decimales, en que la mano sube más rápido en cada repetición."""
    h = np.einsum("nji,nj->ni", marco(G(J, 1, axis=0)), J[:, MUN_D] - J[:, HOM_D])
    v = np.gradient(G(h[:, 1], 0.6)) * fps
    sale = []
    for i in find_peaks(v, height=0.9, distance=int(fps * 0.5))[0]:
        a, b, c = v[i - 1 : i + 2] if 0 < i < len(v) - 1 else (0, 1, 0)
        sale.append(i + 0.5 * (a - c) / (a - 2 * b + c))
    return np.array(sale)


def fase(n, e):
    """Vueltas del ciclo en cada cuadro: un entero en cada golpe."""
    t, P = np.arange(n), np.median(np.diff(e))
    p = np.interp(t, e, np.arange(len(e)))
    p = np.where(t < e[0], (t - e[0]) / P, p)
    return np.where(t > e[-1], len(e) - 1 + (t - e[-1]) / P, p)


def ciclo(f, X):
    A, Y, w = base(f, ONDAS), X.reshape(len(X), -1), np.ones(len(f))
    for _ in range(4):  # las repeticiones raras pesan menos
        C = np.linalg.solve(A.T @ (A * w[:, None]) + freno(ONDAS, len(f)), A.T @ (Y * w[:, None]))
        e = np.linalg.norm(A @ C - Y, axis=1)
        w = 1 / (1 + (e / (1.5 * np.median(e))) ** 2)
    return lambda f: (base(f, ONDAS) @ C).reshape(len(f), -1, 3)


g, V = np.arange(N) / N, {}
for v in continuas:
    J = cuerpo(v)
    X, e, t = J - J[:, :1], golpes(J, VISTAS[v]["por_segundo"]), np.arange(len(J))
    f = fase(len(J), e)
    for _ in range(4):  # afina el instante de cada repetición comparándola con el ciclo
        C, k, P, prueba = ciclo(f, X), np.round(f).astype(int), np.median(np.diff(e)), np.linspace(-0.05, 0.05, 21)
        d = np.zeros(len(e))
        for i in range(len(e)):
            m = (k == i) & (abs(f - i) < 0.3)
            if m.sum() >= 6:
                d[i] = prueba[
                    np.argmin([np.square(C(f[m] - s)[:, [COD_D, MUN_D]] - X[m][:, [COD_D, MUN_D]]).sum() for s in prueba])
                ]
        e = e + d * P * 0.8
        f = fase(len(J), e)
    C = ciclo(f, X)
    r = np.median(np.linalg.norm(C(f) - X, axis=2), 0)[[HOM_D, COD_D, MUN_D]] * 100
    print(
        v,
        "golpes",
        len(e),
        "período s",
        (np.median(np.diff(e)) / VISTAS[v]["por_segundo"]).round(3),
        "dispersión cm",
        r.round(1),
    )
    V[v] = dict(e=e, f=f, propio=C(g), R=np.eye(3), corre=0.0, r=None)
for v in continuas:
    V[v]["escala"] = largo_de_piernas(cuerpo(principal)) / largo_de_piernas(cuerpo(v))

W = np.diag([1, 1, PROFUNDIDAD])
rueda = lambda Y, s: periodica(Y)((g + s) % 1)


def girar(X, Z, r0, paso=4):
    """El giro de cámara con que el ciclo X se ve como Z."""
    a, b = (q[::paso][:, TRONCO_Y_BRAZOS].reshape(-1, 3) for q in (X, Z))
    return least_squares(lambda r: ((Ro.from_rotvec(r).inv().apply(a) - b) @ W).ravel(), r0)


X = V[principal]["propio"]
for it in range(30):
    for v in continuas[1:]:
        d = V[v]
        Y = d["propio"] * d["escala"]
        if it < 2 or it % 5 == 0:
            desde = [d["r"]] if d["r"] is not None else [[0, a, 0] for a in np.arange(-2.4, 3.2, 0.8)]
            q = []
            for s in np.arange(-0.08, 0.081, 0.01):
                o = min((girar(X, rueda(Y, s), r0, 8) for r0 in desde), key=lambda o: o.cost)
                q.append((o.cost, s, o.x))
            _, d["corre"], d["r"] = min(q, key=lambda a: a[0])
        else:
            d["r"] = girar(X, rueda(Y, d["corre"]), d["r"]).x
        d["R"] = Ro.from_rotvec(d["r"]).as_matrix()
    arriba = abajo = 0
    for d in V.values():
        M = d["R"] @ W**2 @ d["R"].T
        arriba, abajo = arriba + rueda(d["propio"] * d["escala"], d["corre"]) @ d["R"].T @ M, abajo + M
    X = arriba @ np.linalg.inv(abajo)

sale = dict(X=X, e=V[principal]["e"], fino=V[principal]["f"], propio=V[principal]["propio"])
for v, d in V.items():
    q = np.sqrt(
        (((rueda(d["propio"] * d["escala"], d["corre"]) @ d["R"].T - X) @ d["R"])[:, [COD_D, MUN_D, MUN_I]] ** 2).mean(0)
    )
    print(v, "se aparta cm (en la imagen x, y | en profundidad) codo, mano, mano libre", (q * 100).round(1).tolist())
    sale |= {f"{v}_R": d["R"], f"{v}_fase": d["f"] - d["corre"]}

# ---- la cámara lenta: cada cuadro va a la fase cuya pose más se le parece, sin volver atrás
for v in [v for v in VISTAS if v not in continuas]:
    J = cuerpo(v)
    Y = G(J - J[:, :1], 0.7, axis=0)
    Y = Y * largo_de_piernas(X) / largo_de_piernas(Y)
    peso = np.array([2 if j in (COD_D, MUN_D) else 1 for j in TRONCO_Y_BRAZOS])[:, None]
    n = len(Y)

    def camino(C):
        C = np.concatenate([C, C], 1)
        D, de = np.full(C.shape, np.inf), np.zeros(C.shape, int)
        D[0, :N] = C[0, :N]
        for i in range(1, n):
            for s in range(9):
                q = np.r_[np.full(s, np.inf), D[i - 1, : 2 * N - s]] + 0.0006 * (s == 0) + 0.0002 * abs(s - 2)
                m = q < D[i]
                D[i][m], de[i][m] = q[m], s
            D[i] += C[i]
        k = [int(np.argmin(D[-1]))]
        for i in range(n - 1, 0, -1):
            k.append(k[-1] - de[i, k[-1]])
        return D[-1].min(), np.array(k[::-1])

    mejor = None
    for a in np.radians([-120, -40, 40, 120]):
        r = np.array([0, a, 0])
        for _ in range(12):
            Q = Ro.from_rotvec(r).inv().apply(X.reshape(-1, 3)).reshape(X.shape)
            costo, k = camino(
                (((Y[:, None][:, :, TRONCO_Y_BRAZOS] - Q[None][:, :, TRONCO_Y_BRAZOS]) @ W * peso) ** 2).sum((2, 3))
            )
            r = girar(X[k % N], Y, r, 1).x
        if mejor is None or costo < mejor[0]:
            mejor = (costo, r, k)
    _, r, k = mejor
    sale |= {f"{v}_R": Ro.from_rotvec(r).as_matrix(), f"{v}_fase": G(k / N, 1.5, mode="nearest")}
    print(v, "va de la fase", (k[0] / N).round(2), "a la", (k[-1] / N).round(2))
np.savez(TRABAJO / "ciclo.npz", **sale)
