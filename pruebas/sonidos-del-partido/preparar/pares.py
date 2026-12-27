"""Encuentra en un peloteo grabado los golpes limpios de la pelota: pica en la mesa y enseguida la paleta. Después de la paleta viene el silencio largo, mientras cruza."""
import numpy as np

SR = 44100
PASO = 110


def golpes(x, umbral):
    n = len(x) // PASO
    e = 20 * np.log10(np.sqrt((x[:n * PASO].reshape(n, PASO) ** 2).mean(1)) + 1e-7)
    pico, salen = np.percentile(e, 99.8), []
    for i in range(6, n - 8):
        if e[i] > pico - umbral and e[i] - e[i - 6:i - 2].mean() > 11 and (not salen or i - salen[-1] > 32):
            salen.append(i)
    return [(i * PASO / SR, e[i:i + 4].max()) for i in salen]


def buscar(x, piso, umbral=24, cuantos=6):
    """Los pares más parecidos entre ellos: [(cuándo pica, cuándo pega)]."""
    g, pares = golpes(x, umbral), []
    for antes, mesa, paleta, sigue in zip(g, g[1:], g[2:], g[3:]):
        if .15 < paleta[0] - mesa[0] < .38 and mesa[0] - antes[0] > .33 and sigue[0] - paleta[0] > .28 and min(mesa[1], paleta[1]) > piso:
            pares.append((mesa, paleta))
    medio = np.median([[m[1], p[1]] for m, p in pares], axis=0)
    pares.sort(key=lambda q: abs(q[0][1] - medio[0]) + abs(q[1][1] - medio[1]))
    return [(m[0], p[0]) for m, p in pares[:cuantos]]
