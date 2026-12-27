"""La pelota de un saque: va en la palma, sube, cae hasta la paleta, pica en el lado propio, pasa la red y pica en el del rival. Y, si el punto
sigue, la devolución y el ataque.

El efecto es un giro en tres dimensiones, porque el péndulo lleva corte y efecto lateral a la vez. Las medidas del vuelo son las reales; el
radio con que pica es el de la pelota dibujada, que es más grande.
"""

from math import pi, sqrt

import numpy as np
from scipy.optimize import least_squares, minimize
from medidas import PELOTA

LARGO, ANCHO, ALTO, RED = 2.74, 1.525, 0.76, 0.1525
R, MASA, G, PASO = 0.02, 0.0027, 9.81, 1 / 1000
AIRE = 0.5 * 1.2 * np.pi * R**2 / MASA
ALTO_DEL_SAQUE = 1.018  # a qué altura le pega el que saca: solo para saber antes por dónde va a pasar


def volar(p, v, giro, radio, dura):
    """Lugar de la pelota cada PASO segundos y dónde pica. giro: vueltas por segundo en x, y, z."""
    # con números sueltos y no con vectores: se llama miles de veces y así tarda mucho menos
    (x, y, z), (vx, vy, vz) = map(float, p), map(float, v)
    wx, wy, wz = (float(g) * 2 * pi for g in giro)
    pts, piques, red = [(x, y, z)], [], None
    for i in range(int(dura / PASO)):
        s, vuelta = sqrt(vx * vx + vy * vy + vz * vz), sqrt(wx * wx + wy * wy + wz * wz)
        e = max(vuelta * s, 1e-9)
        cl = 1 / (2.02 + 0.98 * s / max(vuelta * R, 1e-6)) * s / e
        a = PASO * AIRE * s
        vx, vy, vz = (
            vx + a * (-0.45 * vx + cl * (wy * vz - wz * vy)),
            vy + a * (-0.45 * vy + cl * (wz * vx - wx * vz)) - PASO * G,
            vz + a * (-0.45 * vz + cl * (wx * vy - wy * vx)),
        )
        y0, z0 = y, z
        x, y, z = x + PASO * vx, y + PASO * vy, z + PASO * vz
        if (z0 + LARGO / 2) * (z + LARGO / 2) <= 0:
            red = y - radio - ALTO - RED
        if vy < 0 and y0 >= ALTO + radio > y and abs(x) < ANCHO / 2 and -LARGO < z < 0:
            # el roce frena lo que patina: cambia la velocidad por giro
            px, pz = vx + wz * R, vz - wx * R
            fuerza = min(0.4, 0.25 * 1.9 * abs(vy) / max(sqrt(px * px + pz * pz), 1e-9))
            vx, vz = vx - fuerza * px, vz - fuerza * pz
            wx, wz = wx + 1.5 * fuerza / R * pz, wz - 1.5 * fuerza / R * px
            vy *= -0.9
            y = ALTO + radio
            piques.append((i * PASO, x, z))
        pts.append((x, y, z))
    return np.array(pts), piques, red


def sacar(desde, giro, propio, lejos, radio, dura=1.6, corto=True):
    """Busca la salida con la que pica cerca de propio (x, z) y de lejos (x, z), pasando la red. Corto: con dos piques del otro lado; si no, sale
    de la mesa después del primero."""

    def nota(v):
        _, q, red = volar(desde, v, giro, radio, 1.05)
        n = 0 if red is None else 150 * max(0, 0.025 - red) + 8 * max(0, red - (0.06 if corto else 0.12))
        n += 5 if red is None else 0
        for k, donde in enumerate((propio, lejos)):
            n += np.hypot(q[k][1] - donde[0], q[k][2] - donde[1]) * (2.0, 1.5)[k] if len(q) > k else 3
        n += 8 * max(0, q[1][2] + LARGO / 2 + 0.15) if len(q) > 1 else 0  # el segundo pique ya es del otro lado
        if not corto:
            return n + 2 * (len(q) > 2)
        return n + (max(0, -LARGO + 0.12 - q[2][2]) * 3 if len(q) > 2 else 0.6)

    # primero una recorrida gruesa y después se afina desde las tres mejores
    x = lambda f: (propio[0] - desde[0]) / (desde[2] - propio[1]) * f
    pruebas = sorted(((x(f), s, -f) for s in np.arange(-2.6, 0.7, 0.4) for f in np.arange(3.0, 6.6, 0.5)), key=nota)[:3]
    mejor = min(
        (minimize(nota, v, method="Nelder-Mead", options=dict(maxiter=200, xatol=2e-3)) for v in pruebas), key=lambda o: o.fun
    )
    return mejor.x, *volar(desde, mejor.x, giro, radio, dura)


def tirar(desde, giro, radio, a, tarda, pica=False):
    """La salida para que la pelota esté en un lugar a su tiempo: después de picar una vez o, con pica, justo donde pica (x, z)."""
    a = np.array(a, float)
    en_punto = lambda pts: np.array([np.interp(tarda / PASO, np.arange(len(pts)), pts[:, c]) for c in range(3)])

    def falta(v):
        pts, q, _ = volar(desde, v, giro, radio, tarda * 1.5)
        if pica:
            return np.array([q[0][1] - a[0], q[0][2] - a[1], (q[0][0] - tarda) * 5]) if q else pts[-1] - [a[0], 0, a[1]] + 3
        return en_punto(pts) - a + (0 if len(q) == 1 else 0.5)

    lejos = (a[1] if pica else a[2]) - desde[2]
    pruebas = [((a[0] - desde[0]) / tarda, sube, lejos / tarda * f) for sube in np.arange(-1.5, 3.6, 0.5) for f in (1.0, 1.15, 1.3, 1.45)]
    o = min((least_squares(falta, v, diff_step=1e-3, max_nfev=40) for v in pruebas), key=lambda o: o.cost + (0 if volar(desde, o.x, giro, radio, tarda * 1.5)[1] else 1e3))  # sin pique no sirve
    pts, q, red = volar(desde, o.x, giro, radio, tarda + 0.9)
    if not pica:  # lo poco que le falta para llegar justo se reparte desde el pique
        sale = q[0][0] / PASO
        pts = pts + np.outer(np.clip((np.arange(len(pts)) - sale) / (tarda / PASO - sale), 0, 1), a - en_punto(pts))
    print("tiro a", np.linalg.norm(o.x).round(1), "m/s, pasa la red por cm", round(red * 100, 1), "pica en", np.round(q, 2).tolist(), "corregido al llegar, cm", (np.linalg.norm(falta(o.x)) * 100).round(1))
    return pts


def lanzar(suelta, toca, tiempo, t):
    """La subida y la caída desde la palma hasta la paleta, en el tiempo que dura en el video."""
    v = (np.subtract(toca, suelta) + [0, G / 2 * tiempo**2, 0]) / tiempo
    return np.asarray(suelta) + np.outer(t, v) - np.outer(t**2, [0, G / 2, 0])


def del_saque(d, palma, toca, k_toca, k_suelta, K, FPS, radio, corto=True):
    """La pelota en todo el ciclo, dos lugares por muestra, y desde cuándo hasta cuándo no se ve: terminó un saque y todavía no agarró otra."""
    n, k = 2 * K, np.arange(2 * K) / 2
    pts = palma.copy()
    sube = (k >= k_suelta) & (k < k_toca)
    a = np.array([np.interp(k_suelta, k, palma[:, c]) for c in range(3)])
    pts[sube] = lanzar(a, toca, (k_toca - k_suelta) / FPS, (k[sube] - k_suelta) / FPS)
    v, vuelo, piques, red = sacar(toca, d["giro"], d["propio"], d["lejos"], radio, corto=corto)
    print("sale a", np.linalg.norm(v).round(1), "m/s", v.round(2), "pasa la red por cm", round(red * 100, 1), "pica en", np.round(piques, 2).tolist())
    va = (k >= k_toca) & (k < k_toca + (len(vuelo) - 2) * PASO * FPS)
    en_vuelo = (k[va] - k_toca) / FPS / PASO
    pts[va] = np.stack([np.interp(en_vuelo, np.arange(len(vuelo)), vuelo[:, c]) for c in range(3)], 1)
    final = np.flatnonzero(va)[-1]
    vuelve = int(n - 0.35 * FPS * 2)
    pts[final:vuelve] = pts[final]
    return dict(pts=pts.round(4).tolist(), golpes=[], oculta=[final / n - 0.012, vuelve / n], en_el_aire=[(k_suelta + 0.1 * FPS) / K, final / n])


def del_punto(d, saque, palma, toca, k_toca, k_suelta, K, ve, FPS, radio):
    """El saque, la devolución y el ataque. toca y k_toca: los dos toques del que saca. ve: hasta qué muestra se ve. Devuelve también dónde y cuándo pega el rival."""
    p = del_saque(saque | dict(lejos=d["lejos"], giro=d["giro_saque"]), palma, toca[0], k_toca[0], k_suelta, K, FPS, radio, corto=False)
    pts, k = np.array(p["pts"]), np.arange(2 * K) / 2
    j = np.flatnonzero((k > k_toca[0]) & (pts[:, 2] < d["rival"]["z"]))[0]
    k_rival, el_rival = k[j], pts[j].copy()

    def poner(desde_k, vuelo):
        va = k >= desde_k
        x = np.minimum((k[va] - desde_k) / FPS / PASO, len(vuelo) - 1)
        pts[va] = np.stack([np.interp(x, np.arange(len(vuelo)), vuelo[:, c]) for c in range(3)], 1)

    poner(k_rival, tirar(el_rival, d["rival"]["giro"], radio, toca[1], (k_toca[1] - k_rival) / FPS))
    r = d["remata"]
    vuelo = tirar(toca[1], r["giro"], radio, r["donde"], r["tarda"], pica=True)
    cae = np.flatnonzero((vuelo[:, 1] < radio) | (vuelo[:, 2] < -LARGO - 2.2))
    vuelo = vuelo[: cae[0] if len(cae) else None]
    poner(k_toca[1], vuelo)
    termina = (k_toca[1] + len(vuelo) * PASO * FPS) / ve
    print("el rival pega a los", ((k_rival - k_toca[0]) / FPS).round(2), "s en", el_rival.round(2).tolist(), "y el que saca en", toca[1].round(2).tolist())
    return p | dict(pts=pts[: 2 * ve].round(4).tolist(), oculta=[termina, 1.0], en_el_aire=[p["en_el_aire"][0] * K / ve, termina]), k_rival, el_rival


def del_punto_corto(d, recepcion, toca, k_toca, k_suelta, ve, FPS, radio):
    """El saque, la recepción y la respuesta. recepcion: la pelota y el momento del toque en la recepción ya armada, que trae el mismo saque visto
    por el rival. toca, k_toca: dónde y cuándo la contesta el que saca."""
    suya, k_rival = recepcion
    pts = desde_enfrente(suya)[np.minimum(np.arange(2 * ve), len(suya) - 1)]
    rival = np.array([np.interp(k_rival * 2, np.arange(2 * ve), pts[:, c]) for c in range(3)])
    k = np.arange(2 * ve) / 2

    def poner(desde_k, vuelo):
        va = k >= desde_k
        x = np.minimum((k[va] - desde_k) / FPS / PASO, len(vuelo) - 1)
        pts[va] = np.stack([np.interp(x, np.arange(len(vuelo)), vuelo[:, c]) for c in range(3)], 1)

    r = d["la_deja"]
    vuelo = tirar(rival, r["giro"], radio, r["donde"], r["tarda"], pica=True)
    falta = toca - vuelo[int((k_toca - k_rival) / FPS / PASO)]
    print("al que saca le llega a cm de la hoja:", (falta * 100).round(1))
    vuelo += np.outer(np.clip((np.arange(len(vuelo)) * PASO - r["tarda"]) / (d["despues"] - r["tarda"]), 0, 1), falta)
    poner(k_rival, vuelo)
    r = d["remata"]
    vuelo = tirar(toca, r["giro"], radio, r["donde"], r["tarda"], pica=True)
    cae = np.flatnonzero((vuelo[:, 1] < radio) | (vuelo[:, 2] < -LARGO - 2.2))
    vuelo = vuelo[: cae[0] if len(cae) else None]
    poner(k_toca, vuelo)
    termina = min(1.0, (k_toca + len(vuelo) * PASO * FPS) / ve)
    return dict(pts=pts.round(4).tolist(), golpes=[], oculta=[termina, 1.0], en_el_aire=[(k_suelta + 0.1 * FPS) / ve, termina])


def desde_enfrente(p):
    """Lo mismo, visto por el que está del otro lado de la mesa."""
    return np.asarray(p) * [-1, 1, -1] - [0, 0, LARGO]


def al_lugar(saque, cae):
    """El mismo saque hacia otro lado. cae: a qué altura de la mesa (x) pica de cada lado."""
    return saque | dict(propio=(cae[0], saque["propio"][1]), lejos=(cae[1], saque["lejos"][1]))


def llega_a(saque, z):
    """Un saque visto por el que recibe: cuándo y por dónde pasa a cierta distancia del borde (z), en segundos y metros."""
    desde = (saque["lugar"][0], ALTO_DEL_SAQUE, saque["lugar"][1])
    _, vuelo, _, _ = sacar(desde, saque["giro"], saque["propio"], saque["lejos"], PELOTA)
    vuelo = desde_enfrente(vuelo)
    i = np.flatnonzero(vuelo[:, 2] > z)[0]
    return dict(t=i * PASO, x=vuelo[i, 0], y=vuelo[i, 1], vuelo=vuelo)


def de_recepcion(d, saque, palma, saca, k_saca, k_suelta, toca, k_toca, ve, FPS, radio):
    """El saque del rival y el toque, vistos por el que recibe. palma, saca y k_saca son los del saque, en su propio lado."""
    k = np.arange(2 * ve) / 2
    pts = np.stack([np.interp(np.minimum(k, k_suelta), np.arange(len(palma)) / 2, palma[:, c]) for c in range(3)], 1)
    sube = (k >= k_suelta) & (k < k_saca)
    pts[sube] = lanzar(pts[sube][0], saca, (k_saca - k_suelta) / FPS, (k[sube] - k_suelta) / FPS)
    _, vuelo, _, _ = sacar(saca, saque["giro"], saque["propio"], saque["lejos"], radio)

    def poner(desde_k, vuelo):
        va = k >= desde_k
        x = np.minimum((k[va] - desde_k) / FPS / PASO, len(vuelo) - 1)
        pts[va] = np.stack([np.interp(x, np.arange(len(vuelo)), vuelo[:, c]) for c in range(3)], 1)

    poner(k_saca, vuelo)
    pts = desde_enfrente(pts)
    # lo poco que falta para que llegue justo a la hoja se reparte desde que pica de su lado
    i = int(np.ceil(k_toca * 2))
    pica = np.flatnonzero((k > k_saca) & (pts[:, 2] > -LARGO / 2) & (np.gradient(pts[:, 1]) > 0))[0]
    falta = toca - np.array([np.interp(k_toca, k, pts[:, c]) for c in range(3)])
    print("la pelota llega a cm de la hoja:", (falta * 100).round(1))
    pts += np.outer(np.clip((np.arange(len(pts)) - pica) / (i - pica), 0, 1), falta)
    t = d["toque"]
    vuelo = tirar(toca, t["giro"], radio, t["donde"], t["tarda"], pica=True)
    poner(k_toca, vuelo)
    return dict(pts=pts.round(4).tolist(), golpes=[], en_el_aire=[k_suelta / ve, 1.0])
