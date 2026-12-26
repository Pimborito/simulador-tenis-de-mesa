"""Arma al jugador con el taller del personaje aprobado, en pose de reposo y listo para moverse.

La cabeza, el pelo, las zapatillas y la paleta con su mano son las del taller, tal cual. El torso y los miembros se rehacen con
los mismos perfiles y grosores, pero con los brazos abiertos. Escribe trabajo/modelo.npz y trabajo/modelo.json.
"""

import json
from rutas import TRABAJO
from formas import *
import cabeza as _cabeza, cuerpo as _cuerpo, pelos
from medidas import CABEZA, CADERA, MIEMBROS, TOBILLO, extremo

R = np.array([[-1, 0, 0], [0, 0, 1], [0, 1, 0]], float)  # del taller (mira a -y, z arriba) al mundo
al_taller = lambda p: V(R.T @ np.asarray(p, float))
GRUESO = dict(cintura=-0.12, pecho=0.35, piernas=0.1, brazos=0.22)
PERSONAS = dict(jugador=dict(pelo="puntas", cara="media"), rival=dict(pelo="copete", cara="ancha"))
TINTES.update(munequera="8c8c8c", madera_de_mango="c98d52", canto="efe3cd")
entre = _cuerpo.entre
partes = {}


def tramo(m):
    """Del nacimiento (0) al extremo (1) de un miembro, en ejes del taller."""
    d = MIEMBROS[m]
    a, b = al_taller(d["nace"]), al_taller(extremo(m))
    return lambda t: a.lerp(b, t)


def anotar(nombre, objetos, hueso=None, **mas):
    """Guarda la malla terminada de esos objetos, con su material y a qué hueso va pegada."""
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    for o in objetos:
        e = o.evaluated_get(dg)
        me = bpy.data.meshes.new_from_object(e)
        me.transform(o.matrix_world)
        me.calc_loop_triangles()
        n = len(me.vertices)
        P, N = np.empty(n * 3), np.empty(n * 3)
        me.vertices.foreach_get("co", P)
        me.vertices.foreach_get("normal", N)
        T = np.empty(len(me.loop_triangles) * 3, int)
        me.loop_triangles.foreach_get("vertices", T)
        mats = [s.name.split(".")[0] for s in me.materials]
        tinte = mats[0]
        p = dict(
            P=P.reshape(-1, 3) @ R.T,
            N=N.reshape(-1, 3) @ R.T,
            T=T.reshape(-1, 3),
            tinte=tinte,
            hueso=hueso,
            tono=o.get("tono", 1.0),
            **mas,
        )
        if "pinta" in me.attributes:
            c = np.empty(n * 4)
            me.attributes["pinta"].data.foreach_get("color", c)
            p["pinta"] = c.reshape(-1, 4)[:, :2]
        partes.setdefault(nombre, []).append(p)


def nuevos(f, *a, **k):
    antes = set(ESCENA.objects)
    r = f(*a, **k)
    return r, [o for o in ESCENA.objects if o not in antes and o.type == "MESH"]


# ---- cabeza y pelo, en el lugar de reposo
for quien, d in PERSONAS.items():
    limpiar()
    cab, cosas = nuevos(_cabeza.cabeza, al_taller(CABEZA), (0, 0, 0), d["cara"], "concentrado", "m")
    for o in cosas:
        n = o.name.split(".")[0]
        t = o.data.materials[0].name
        nombre = (
            "ojos"
            if t in ("ojo", "brillo")
            else "parpados" if t == "pestania" else "cejas" if t == "ceja" else "boca" if t == "boca" else "rostro"
        )
        lado = 0
        if nombre in ("ojos", "cejas", "parpados"):
            lado = (
                -1
                if (o.matrix_world.translation.x if nombre == "ojos" else np.mean([v.co.x for v in o.data.vertices])) > 0
                else 1
            )
        anotar(f"{quien}/{nombre}", [o], "cabeza", lado=lado)
    with dentro_de(cab):
        _, cosas = nuevos(pelos.pelo, d["pelo"])
    for o in cosas:
        if o.name.startswith("Pelo"):  # los surcos ya están en la forma: no hace falta afinarla más
            o.modifiers.clear()
            o.modifiers.new("Aligerar", "DECIMATE").ratio = 0.5
        anotar(f"{quien}/pelo", [o], "cabeza")

# ---- cuerpo
limpiar()
c = GRUESO
raiz = objeto("Cuerpo", None)
base = al_taller(CADERA)
with dentro_de(raiz):
    # torso y mangas en un solo volumen; el dibujo de la camiseta lo pinta la página según el lugar
    with dentro_de(objeto("Torso", None, base)):
        # el faldón baja hasta cubrir la cintura del short y dobla hacia adentro, con el grueso de la tela
        filas = [
            (0.03, 0.335, 0.240),
            (-0.055, 0.345, 0.250),
            (-0.075, 0.368, 0.272),
            (-0.05, 0.384, 0.288),
            (0.05, 0.378, 0.282),
        ]
        filas += [(z, x + 0.012, y + 0.012) for z, x, y in _cuerpo.torso(c) if 0.15 < z < 0.78] + [
            (0.80, 0.285, 0.19),
            (0.842, 0.20, 0.165),
            (0.868, 0.176, 0.158),
        ]
        tela = [torno("Remera", filas, "remera", 0.86, 1, 40)]
    for m in ("brazoD", "brazoI"):
        t = tramo(m)
        largo = sum(MIEMBROS[m]["largos"])
        en = lambda f: t(f * 0.51 / largo)
        rs = entre((0.10, 0.16, 0.178, 0.172, 0.168, 0.167), (0.13, 0.208, 0.227, 0.219, 0.201, 0.196), c["brazos"])
        tela.append(
            tubo("Manga", [en(f) for f in (-0.30, -0.10, 0.06, 0.33, 0.56, 0.64)], [r * 1.02 for r in rs], "remera", n=24)
        )
    remera = fundir("Remera", tela, 0.0085, 9)
    # se abre por abajo, en las mangas y en el cuello: por ahí asoman las piernas, los brazos y la garganta
    anotar("remera", [remera])
    short = [
        torno(
            "Cintura",
            entre(
                [(-0.17, 0.167, 0.134), (-0.085, 0.31, 0.217), (0.034, 0.336, 0.248), (0.16, 0.317, 0.226)],
                [(-0.175, 0.235, 0.174), (-0.082, 0.403, 0.296), (0.034, 0.444, 0.326), (0.16, 0.42, 0.315)],
                c["cintura"],
            ),
            "short",
            0.84,
        )
    ]
    short[0].location = base
    for m in ("piernaD", "piernaI"):
        t = tramo(m)
        a, b = MIEMBROS[m]["largos"]
        en = lambda f: t(f * a / (a + b))  # 0 en la cadera, 1 en la rodilla
        sube = [en(f) for f in (0.80, 0.76, 0.42, 0.18, 0)] + [en(0) + V((0, 0, 0.081))]
        short.append(
            tubo(
                "Pernera",
                sube,
                entre((0.186, 0.202, 0.19, 0.192, 0.188, 0.15), (0.242, 0.261, 0.259, 0.265, 0.264, 0.212), c["piernas"]),
                "short",
                n=24,
                pasos=1,
            )
        )
    anotar("short", [fundir("Short", short, 0.0095, 7)])
    # garganta y piel
    anotar("piel", [cilindro(base + V((0, 0, 0.66)), base + V((0, 0, 0.99)), 0.135, 0.128, "piel", 36)], "pecho")
    for m in ("piernaD", "piernaI"):
        t = tramo(m)
        a, b = MIEMBROS[m]["largos"]
        F = np.array([0.58, 0.68, 0.80, 0.92, 1.0, 1.08, 1.22, 1.42, 1.62, 1.78, 1.94, 2.06])
        corre = lambda f: (f * a if f < 1 else a + (f - 1) * b) / (a + b)
        r = [
            entre(p, q, c["piernas"])
            for p, q in (
                (0.09, 0.12),
                (0.112, 0.15),
                (0.12, 0.172),
                (0.112, 0.152),
                (0.106, 0.15),
                (0.106, 0.149),
                (0.116, 0.16),
                (0.12, 0.165),
                (0.104, 0.13),
                (0.086, 0.112),
                (0.08, 0.104),
                (0.076, 0.09),
            )
        ]
        anotar("piel", [tubo("Pierna", [t(corre(f)) for f in F], r, "piel", n=28, pasos=2)], miembro=m)
        # la media: caña lisa y un puño con dos rayas, que pinta la página
        g = [1.50, 1.505, 1.535, 1.60, 1.72, 1.88, 2.04]
        rm = [
            entre(p, q, c["piernas"])
            for p, q in (
                (0.108, 0.14),
                (0.126, 0.153),
                (0.127, 0.154),
                (0.122, 0.149),
                (0.110, 0.137),
                (0.104, 0.128),
                (0.10, 0.12),
            )
        ]
        anotar("media", [tubo("Media", [t(corre(f)) for f in g], rm, "marfil", n=28, pasos=2)], miembro=m)
        s = 1 if m == "piernaD" else -1
        pie = al_taller(extremo(m) - [0, TOBILLO, 0])
        with dentro_de(objeto("Zapatilla", None, pie)):
            _, cosas = nuevos(_cuerpo.zapatilla, -s)
        anotar("zapatilla", cosas, "pieD" if s > 0 else "pieI")
    for m in ("brazoD", "brazoI"):
        t = tramo(m)
        a, b = MIEMBROS[m]["largos"]
        corre = lambda f: (f * a if f < 1 else a + (f - 1) * b) / (a + b)
        F = [0.22, 0.45, 0.66, 0.84, 0.95, 1.05, 1.18, 1.36, 1.56, 1.74, 1.88, 2.0, 2.06]
        r = [
            entre(p, q, c["brazos"])
            for p, q in (
                (0.113, 0.162),
                (0.117, 0.175),
                (0.117, 0.166),
                (0.108, 0.158),
                (0.102, 0.15),
                (0.101, 0.148),
                (0.108, 0.156),
                (0.109, 0.156),
                (0.098, 0.135),
                (0.086, 0.108),
                (0.078, 0.095),
                (0.074, 0.088),
                (0.066, 0.08),
            )
        ]
        anotar("piel", [tubo("Brazo", [t(corre(f)) for f in F], r, "piel", n=28, pasos=2)], miembro=m)
        w = [1.60, 1.605, 1.63, 1.70, 1.78, 1.86, 1.885, 1.89]
        rw = entre(
            (0.09, 0.108, 0.117, 0.118, 0.117, 0.113, 0.104, 0.082),
            (0.125, 0.143, 0.152, 0.153, 0.15, 0.143, 0.133, 0.10),
            c["brazos"],
        )
        anotar("munequera", [tubo("Muñequera", [t(corre(f)) for f in w], rw, "munequera", n=32, pasos=2)], miembro=m)

# ---- la mano con la paleta, la del taller, en ejes propios: x mano, y cara de la derecha, z hoja
limpiar()
ident = objeto("Mano", None)
_cuerpo.ejes_de_la_paleta = lambda: (V((1, 0, 0)), V((0, 1, 0)), V((0, 0, 1)))
with dentro_de(ident):
    _, cosas = nuevos(_cuerpo.paleta, (0, 0, 0))
R[:] = np.eye(3)  # queda en sus propios ejes: el movimiento dice cómo se para
for o in cosas:
    if o.data.materials[0].name == "mango":
        o.data.materials[0] = material("madera_de_mango")
anotar("mano/paleta", cosas, "manoD")

# ---- la mano libre, abierta y relajada: x dedos, y dorso, z pulgar
limpiar()
with dentro_de(objeto("Libre", None)):
    q = [bola((0.075, 0, 0), (0.095, 0.05, 0.088), "piel", n=32), bola((0.02, 0, 0), (0.07, 0.056, 0.066), "piel", n=28)]
    for i, (z, largo, abre, cierra) in enumerate(
        ((0.058, 0.128, 0.16, 0.45), (0.018, 0.140, 0.03, 0.55), (-0.022, 0.130, -0.09, 0.65), (-0.060, 0.104, -0.22, 0.75))
    ):
        P, a = [V((0.105, 0.004, z * 0.8)), V((0.140, 0.004, z))], 0.12
        for k in range(4):
            a += cierra * (0.55 if k else 0.3)
            P.append(P[-1] + V((cos(a) * cos(abre), -sin(a), sin(abre) * cos(a))) * largo / 4)
        q.append(
            tubo(
                "Dedo",
                P,
                [r * (1 if i < 3 else 0.9) for r in (0.036, 0.037, 0.035, 0.034, 0.031, 0.018)],
                "piel",
                (0, 1, 0),
                16,
                2,
            )
        )
    q.append(
        tubo(
            "Pulgar",
            [(0.01, -0.012, 0.035), (0.045, -0.024, 0.078), (0.085, -0.034, 0.108), (0.12, -0.04, 0.122), (0.142, -0.043, 0.128)],
            [0.04, 0.041, 0.037, 0.033, 0.016],
            "piel",
            (0, 1, 0),
            16,
            2,
        )
    )
    libre = fundir("Mano libre", q, 0.0042, 5)
anotar("mano/libre", [libre], "manoI")

# ---- guardar
lista, datos = [], {}
for nombre, ps in partes.items():
    for i, p in enumerate(ps):
        k = f"{len(lista)}"
        for q in ("P", "N", "T", "pinta"):
            if q in p:
                datos[f"{k}_{q}"] = p.pop(q).astype(np.int32 if q == "T" else np.float32)
        lista.append(dict(parte=nombre, **{a: b for a, b in p.items() if b is not None}))
np.savez(TRABAJO / "modelo.npz", **datos)
json.dump(lista, open(TRABAJO / "modelo.json", "w"))
for n, ps in partes.items():
    k = [i for i, x in enumerate(lista) if x["parte"] == n]
    print(n, "piezas", len(k), "vértices", sum(len(datos[f"{i}_P"]) for i in k), "caras", sum(len(datos[f"{i}_T"]) for i in k))
