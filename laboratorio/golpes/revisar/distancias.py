"""Mide cuánto espacio queda entre la paleta, los brazos, la pelota y el cuerpo de la miniatura. Las fotos no alcanzan para verlo.

Uso: python3 distancias.py golpe [golpe...]   Sale con error si algo se atraviesa.
La medida es entre superficies: negativo es que una cosa se mete adentro de la otra.
"""

import sys
from miniatura import *

GRUESO = 0.10 * ESCALA  # medio ancho del brazo
TOLERA = -0.012  # lo que se hunden la tela y la piel sin que se note
ATRAS = 0.12  # en la posición de juego aprobada el codo queda a 7 cm; a 25, el brazo se ve tirado para atrás


def tubo(puntos, partes=4):
    """Puntos a lo largo de una cadena de huesos."""
    return [a + (b - a) * k / partes for a, b in zip(puntos, puntos[1:]) for k in range(partes)] + [puntos[-1]]


def entre(A, B):
    return np.min([np.linalg.norm(a - b, axis=1) for a in A for b in B], 0)


def al_ovalo(g, A, hueso, centro, radios):
    """Distancia aproximada de unos puntos a la superficie de un óvalo pegado a un hueso."""
    i, r = NUMERO[hueso], np.array(radios) * ESCALA
    c = g.en(hueso, *centro)
    q = [np.linalg.norm(np.einsum("kji,kj->ki", g.R[:, i], a - c) / r, axis=1) for a in A]
    return np.min([(x - 1) * r.min() for x in q], 0)


def a_la_mesa(A):
    """Distancia de unos puntos al tablero, que tiene 3 cm de grueso."""
    q = [np.stack([abs(a[:, 0]) - 1.525 / 2, abs(a[:, 1] - 0.745) - 0.015, abs(a[:, 2] + 1.37) - 1.37], 1) for a in A]
    return np.min([np.linalg.norm(np.maximum(x, 0), axis=1) + np.minimum(x.max(1), 0) for x in q], 0)


def codo_atras(g):
    """Cuánto queda el codo detrás del hombro mientras el brazo está quieto, en posición de juego. Quieto es que la mano va a menos de 0,3 m/s durante un cuarto de segundo."""
    mano = g.en("manoD")
    quieta = np.linalg.norm(np.roll(mano, -1, 0) - np.roll(mano, 1, 0), axis=1) / 2 * g.FPS < 0.3
    n = int(0.12 * g.FPS)
    quieta = np.all([np.roll(quieta, k) for k in range(-n, n + 1)], 0)
    d = (g.P[:, NUMERO["brazoD4"]] - g.P[:, NUMERO["brazoD0"]])[:, 2]
    return np.where(quieta, d, -9)


def arrastra(g):
    """Cuántos cm seguidos avanza cada pie sin levantarse, y cuándo empieza. Solo informa: hasta en los golpes aprobados se arrastra algo.
    Con más de 20 o 30 cm en un paso para llegar a la pelota, parece que patina."""
    sale = {}
    for lado in "ID":
        p = g.en(f"pie{lado}", 0, 0, -0.20)  # la parte de adelante, sobre la que gira
        va = np.linalg.norm((np.roll(p, -1, 0) - np.roll(p, 1, 0))[:, [0, 2]], axis=1) / 2
        bajo = (p[:, 1] < np.percentile(p[:, 1], 20) + 0.012) & (va * g.FPS > 0.25) & (va < 0.08)
        junta, mejor = 0, (0, 0)
        for k in range(g.K):
            junta = junta + va[k] if bajo[k] else 0
            mejor = max(mejor, (junta, k))
        sale[lado] = mejor
    return sale


def medir(nombre):
    g = Golpe(nombre)
    hoja = g.hoja()
    pega = tubo([g.P[:, NUMERO[f"brazoD{k}"]] for k in (4, 6, 8)] + [g.en("manoD")])
    libre = tubo([g.P[:, NUMERO[f"brazoI{k}"]] for k in (4, 6, 8)] + [g.en("manoI"), g.en("manoI", 0.15)])
    muslos = [p for s in "DI" for p in tubo([g.P[:, NUMERO[f"pierna{s}{k}"]] for k in (0, 1, 2)])]
    cabeza = ("cabeza", (0, 0.05, 0.02), (0.50, 0.50, 0.48))
    casos = {
        "hoja y brazo libre": entre(hoja, libre) - GRUESO,
        "brazo que pega y brazo libre": entre(pega, libre) - 2 * GRUESO,
        "pelota y brazo libre": np.where(g.vuela, entre([g.pelota], libre) - GRUESO - g.radio_pelota, 9),
        "hoja y muslos": entre(hoja, muslos) - 0.16 * ESCALA,
        "hoja y mesa": a_la_mesa(hoja) - 0.012,
        "manos y mesa": a_la_mesa([g.en("manoD"), g.en("manoI"), g.en("manoI", 0.15)]) - 0.05,
        "hoja y cabeza": al_ovalo(g, hoja, *cabeza),
        "brazo que pega y cabeza": al_ovalo(g, pega, *cabeza) - GRUESO,
        "brazo libre y cabeza": al_ovalo(g, libre, *cabeza) - GRUESO,
    }
    print(nombre)
    mal = 0
    for que, d in casos.items():
        k = d.argmin()
        falla = d[k] < TOLERA
        mal += falla
        print(f"  {que:29s} {d[k] * 100:6.1f} cm  en la fase {g.fase[k]:+.2f}{'   <- SE ATRAVIESA' if falla else ''}")
    for lado, (cuanto, k) in arrastra(g).items():
        print(f"  {'pie ' + dict(I='izquierdo', D='derecho')[lado] + ' arrastrado':29s} {cuanto * 100:6.1f} cm  en la fase {g.fase[k]:+.2f}")
    d = codo_atras(g)
    if d.max() > -9:
        falla = d.max() > ATRAS
        mal += falla
        print(f"  {'codo detrás del hombro, quieto':29s} {d.max() * 100:5.1f} cm  en la fase {g.fase[d.argmax()]:+.2f}{'   <- MUY ATRÁS' if falla else ''}")
    return mal


if __name__ == "__main__":
    sys.exit(bool(sum(medir(n) for n in sys.argv[1:])))
