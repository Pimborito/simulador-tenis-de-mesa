"""El esqueleto de la miniatura, en sus unidades. Ejes del mundo: x a la derecha del jugador, y arriba, -z hacia el rival.

Los largos y los grosores son los del personaje aprobado (`crear-01/taller`). Cada brazo y cada pierna es una cadena de
huesos sobre una curva: así el codo y la rodilla se doblan redondos, como en las ilustraciones.
"""

import numpy as np

ESCALA = 0.71  # metros por unidad: la mesa reglamentaria le queda a la altura de la cintura
PELOTA = 0.034  # radio en metros: grande, como en las ilustraciones; vuela con las medidas reales
GOMA = 0.024 * ESCALA  # del medio de la hoja a la cara de la goma
CADERA = np.array([0, 1.1, 0.0])
CUELLO = CADERA + [0, 0.922, 0]
CABEZA = CUELLO + [0, 0.394, -0.02]
TOBILLO = 0.222  # altura del tobillo con el pie apoyado
PUNTA = 0.154  # altura de la punta del pie cuando está apoyada
_v = lambda *a: np.array(a, float)
u = lambda v: v / np.linalg.norm(v)

# De cada miembro: dónde nace, hacia dónde va en reposo, el largo de sus dos partes y dónde caen sus huesos.
MIEMBROS = {
    "brazoD": dict(nace=CADERA + [0.30, 0.70, 0], va=u(_v(0.72, -0.69, -0.05)), largos=(0.51, 0.45), curva=0.12, padre="pecho"),
    "brazoI": dict(nace=CADERA + [-0.30, 0.70, 0], va=u(_v(-0.72, -0.69, -0.05)), largos=(0.51, 0.45), curva=0.12, padre="pecho"),
    "piernaD": dict(nace=CADERA + [0.169, 0, 0], va=u(_v(0.27, -1, 0)), largos=(0.455, 0.425), curva=0.13, padre="cadera"),
    "piernaI": dict(nace=CADERA + [-0.169, 0, 0], va=u(_v(-0.27, -1, 0)), largos=(0.455, 0.425), curva=0.13, padre="cadera"),
}
# De la muñeca al origen de la mano de la paleta, según cómo la agarra: el de todos los golpes, el del saque y el de la posición de juego.
MUNECAS = dict(comun=_v(0.151, 0.011, 0.085), saque=_v(0.12, 0.06, 0.14), juego=_v(0.10, 0.012, 0.155))
PASOS = 9  # huesos por miembro
TRONCO = ["cadera", "lomo", "pecho", "cabeza", "manoD", "manoI", "pieD", "pieI"]
# Los que siguen a otro con retraso, como un resorte: qué los lleva, cuántas veces por segundo oscilan y hasta dónde se corren.
SUELTOS = {
    "puntas": dict(de="cabeza", ritmo=3.4, freno=0.26, tope=0.085, fuerza=0.55),
    "faldon": dict(de="lomo", ritmo=3.8, freno=0.32, tope=0.06, fuerza=0.42),
    "mangaD": dict(de="brazoD1", ritmo=5.0, freno=0.35, tope=0.035, fuerza=0.35),
    "mangaI": dict(de="brazoI1", ritmo=5.0, freno=0.35, tope=0.035, fuerza=0.35),
    "ruedoD": dict(de="piernaD1", ritmo=4.4, freno=0.32, tope=0.045, fuerza=0.42),
    "ruedoI": dict(de="piernaI1", ritmo=4.4, freno=0.32, tope=0.045, fuerza=0.42),
}
HUESOS = TRONCO + [f"{m}{k}" for m in MIEMBROS for k in range(PASOS)] + list(SUELTOS)
NUMERO = {h: i for i, h in enumerate(HUESOS)}


def lugares(m):
    """A qué distancia del nacimiento cae cada hueso: más juntos alrededor del codo o la rodilla."""
    a, b = MIEMBROS[m]["largos"]
    c = MIEMBROS[m]["curva"]
    return np.array([0, a * 0.42, a - c, a - c / 2, a, a + c / 2, a + c, a + c + (b - c) * 0.5, a + b])


def eje(m):
    """El marco de reposo de un miembro: y a lo largo, x hacia adelante y al costado."""
    y = MIEMBROS[m]["va"]
    x = u(np.cross(y, [0, 0, 1.0]))
    return np.stack([x, y, np.cross(x, y)], 1)


def extremo(m):
    d = MIEMBROS[m]
    return d["nace"] + d["va"] * sum(d["largos"])
