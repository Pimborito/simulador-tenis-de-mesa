"""La curva de velocidad de cada parte de la miniatura: así se ven los tirones que en las fotos no se notan.

Uso: python3 velocidad.py golpe [golpe...]   ->  trabajo/velocidad-<golpe>.png   Sale con error si la hoja frena y vuelve a acelerar al pegar.
"""

import sys
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from scipy.signal import find_peaks
from miniatura import *

QUIETA = 0.2  # por debajo de esta parte de su velocidad máxima, la hoja está por arrancar o ya terminó el golpe
CAE = 0.08  # cuánto tiene que caer la velocidad, respecto de la máxima de ese golpe, para contar como tirón


def rapidez(g, p):
    return np.linalg.norm(np.roll(p, -1, 0) - np.roll(p, 1, 0), axis=1) * g.FPS / 2


def tirones(v):
    """Cuántas veces frena y vuelve a acelerar desde que arranca hasta que se detiene."""
    k = v.argmax()
    lenta = np.flatnonzero(v < QUIETA * v[k])
    a, b = max([i for i in lenta if i < k], default=0), min([i for i in lenta if i > k], default=len(v))
    return len(find_peaks(-v[a : b + 1], prominence=CAE * v[k])[0])


def medir(nombre):
    g = Golpe(nombre)
    partes = {
        "hoja": g.en("manoD", 0, 0, HOJA),
        "mano que pega": g.en("manoD"),
        "codo que pega": g.P[:, NUMERO["brazoD4"]],
        "mano libre": g.en("manoI"),
        "pecho": g.P[:, NUMERO["pecho"]],
        "cabeza": g.P[:, NUMERO["cabeza"]],
    }
    x = np.arange(-0.5, 0.5, 0.01)
    fig, ejes = plt.subplots(len(partes), 1, figsize=(8, 11), sharex=True)
    print(nombre)
    mal = 0
    for eje, (que, p) in zip(ejes, partes.items()):
        v = rapidez(g, p)
        C = np.array([np.interp((t + x * g.periodo) % g.K, np.arange(g.K + 1), np.r_[v, v[0]]) for t in g.toques])
        eje.plot(x, C.T, color="#b9c4c9", lw=1)
        eje.plot(x, C.mean(0), color="#c8451f", lw=2)
        eje.axvline(0, color="#333", lw=0.8, ls=":")
        eje.set_title(que, loc="left", fontsize=11)
        eje.set_ylabel("m/s")
        eje.set_ylim(0)
        aviso = ""
        if que == "hoja":
            mal = sum(tirones(v) > 0 for v in C[:, abs(x) <= 0.35])
            aviso = f"   <- TIRONES en {mal} de {len(C)} golpes" if mal else "   una sola subida en cada golpe"
        print(f"  {que:14s} máxima {v.max():5.1f} m/s, más rápida en la fase {x[C.mean(0).argmax()]:+.2f}{aviso}")
    ejes[-1].set_xlabel("fase del golpe (0 = toque)")
    fig.suptitle(f"Velocidad: {nombre} (gris, cada golpe; rojo, el promedio)")
    fig.tight_layout()
    fig.savefig(LABORATORIO / "trabajo" / f"velocidad-{nombre}.png", dpi=110)
    plt.close(fig)
    return mal


if __name__ == "__main__":
    sys.exit(bool(sum(medir(n) for n in sys.argv[1:])))
