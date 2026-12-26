"""La pelota de un saque: va en la palma, sube, cae hasta la paleta, pica en el lado propio, pasa la red y pica en el del rival.

El efecto es un giro en tres dimensiones, porque el péndulo lleva corte y efecto lateral a la vez. Las medidas del vuelo son las reales; el
radio con que pica es el de la pelota dibujada, que es más grande.
"""

import numpy as np
from scipy.optimize import minimize

LARGO, ANCHO, ALTO, RED = 2.74, 1.525, 0.76, 0.1525
R, MASA, G, PASO = 0.02, 0.0027, 9.81, 1 / 1000
AIRE = 0.5 * 1.2 * np.pi * R**2 / MASA


def volar(p, v, giro, radio, dura):
    """Lugar de la pelota cada PASO segundos y dónde pica. giro: vueltas por segundo en x, y, z."""
    p, v, w = np.array(p, float), np.array(v, float), np.array(giro, float) * 2 * np.pi
    pts, piques, red = [p.copy()], [], None
    for i in range(int(dura / PASO)):
        s, vuelta = np.linalg.norm(v), np.linalg.norm(w)
        empuje = np.cross(w, v) / max(vuelta * s, 1e-9)
        cl = 1 / (2.02 + 0.98 * s / max(vuelta * R, 1e-6))
        v = v + PASO * (AIRE * s * (-0.45 * v + cl * s * empuje) - [0, G, 0])
        antes, p = p, p + PASO * v
        if antes[2] > -LARGO / 2 >= p[2]:
            red = p[1] - radio - ALTO - RED
        if v[1] < 0 and antes[1] >= ALTO + radio > p[1] and abs(p[0]) < ANCHO / 2 and -LARGO < p[2] < 0:
            # el roce frena lo que patina: cambia la velocidad por giro
            patina = np.array([v[0] + w[2] * R, 0, v[2] - w[0] * R])
            fuerza = min(0.4, 0.25 * 1.9 * abs(v[1]) / max(np.linalg.norm(patina), 1e-9))
            v = v - fuerza * patina
            w = w + 1.5 * fuerza / R * np.array([patina[2], 0, -patina[0]])
            v[1] *= -0.9
            p[1] = ALTO + radio
            piques.append((i * PASO, *p[[0, 2]]))
        pts.append(p.copy())
    return np.array(pts), piques, red


def sacar(desde, giro, propio, lejos, radio, dura=1.6):
    """Busca la salida con la que pica cerca de propio (x, z) y de lejos (x, z), pasando la red y con dos piques del otro lado."""

    def nota(v):
        _, q, red = volar(desde, v, giro, radio, 1.05)
        n = 0 if red is None else 150 * max(0, 0.025 - red) + 8 * max(0, red - 0.06)
        n += 5 if red is None else 0
        for k, donde in enumerate((propio, lejos)):
            n += np.hypot(q[k][1] - donde[0], q[k][2] - donde[1]) * (2.0, 1.5)[k] if len(q) > k else 3
        n += 8 * max(0, q[1][2] + LARGO / 2 + 0.15) if len(q) > 1 else 0  # el segundo pique ya es del otro lado
        return n + (max(0, -LARGO + 0.12 - q[2][2]) * 3 if len(q) > 2 else 0.6)

    # primero una recorrida gruesa y después se afina desde las tres mejores
    x = lambda f: (propio[0] - desde[0]) / (desde[2] - propio[1]) * f
    pruebas = sorted(((x(f), s, -f) for s in np.arange(-2.6, 0.7, 0.4) for f in np.arange(3.0, 6.6, 0.5)), key=nota)[:3]
    mejor = min(
        (minimize(nota, v, method="Nelder-Mead", options=dict(maxiter=200, xatol=2e-3)) for v in pruebas), key=lambda o: o.fun
    )
    return mejor.x, *volar(desde, mejor.x, giro, radio, dura)


def lanzar(suelta, toca, tiempo, t):
    """La subida y la caída desde la palma hasta la paleta, en el tiempo que dura en el video."""
    v = (np.subtract(toca, suelta) + [0, G / 2 * tiempo**2, 0]) / tiempo
    return np.asarray(suelta) + np.outer(t, v) - np.outer(t**2, [0, G / 2, 0])


def del_saque(d, palma, toca, k_toca, k_suelta, K, FPS, radio):
    """La pelota en todo el ciclo, dos lugares por muestra, y desde cuándo hasta cuándo no se ve: terminó un saque y todavía no agarró otra."""
    n, k = 2 * K, np.arange(2 * K) / 2
    pts = palma.copy()
    sube = (k >= k_suelta) & (k < k_toca)
    a = np.array([np.interp(k_suelta, k, palma[:, c]) for c in range(3)])
    pts[sube] = lanzar(a, toca, (k_toca - k_suelta) / FPS, (k[sube] - k_suelta) / FPS)
    v, vuelo, piques, red = sacar(toca, d["giro"], d["propio"], d["lejos"], radio)
    print("sale a", np.linalg.norm(v).round(1), "m/s", v.round(2), "pasa la red por cm", round(red * 100, 1), "pica en", np.round(piques, 2).tolist())
    va = (k >= k_toca) & (k < k_toca + (len(vuelo) - 2) * PASO * FPS)
    en_vuelo = (k[va] - k_toca) / FPS / PASO
    pts[va] = np.stack([np.interp(en_vuelo, np.arange(len(vuelo)), vuelo[:, c]) for c in range(3)], 1)
    final = np.flatnonzero(va)[-1]
    vuelve = int(n - 0.35 * FPS * 2)
    pts[final:vuelve] = pts[final]
    return dict(pts=pts.round(4).tolist(), golpes=[], oculta=[final / n - 0.012, vuelve / n], en_el_aire=[(k_suelta + 0.1 * FPS) / K, final / n])
