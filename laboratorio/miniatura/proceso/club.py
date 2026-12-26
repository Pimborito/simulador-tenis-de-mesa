"""El club de las ilustraciones: parquet, zócalo bordó, ventanales con sol de tarde, banderín, copas y plantas.

Se modela en Blender y se calcula ahí cómo rebota la luz. La página recibe la forma, la luz ya rebotada (sin el sol directo, que lo
hace ella con sombras vivas) y una vista en redondo para los reflejos. Escribe sitio/datos/club.{bin,json}, luz.webp y vista.hdr.

Ejes de Blender: x a la derecha, y hacia el rival, z arriba; en metros.
"""

import json, sys
from rutas import SITIO, TRABAJO
from formas import *

TINTES.update(
    piso="a9713f",
    zocalo="6b1c2e",
    tapajunta="7a4a2a",
    pared="b9a58c",
    techo="8b7a66",
    marco_ventana="4a2c1b",
    mueble="7c4826",
    estante="8d5530",
    oro="e0a63c",
    plata="c9ced3",
    bronce="b8733c",
    tela_banderin="6f1730",
    mesa="1f49a8",
    raya="f4f1e6",
    hierro="23272e",
    red="1a2030",
    banco="93602f",
    bolso="7d1f2c",
    correa="d8cdb8",
    toalla="efe6d2",
    botella="24414a",
    maceta="ece3d2",
    tierra="3b2a1e",
    hoja="4f7d2e",
    lampara="1f2a30",
    foco="ffd9a0",
    corcho="b98a57",
    papel="f3ead6",
    afuera="d8c48a",
    vidrio="ffffff",
    cano="3a3f47",
    valla="6b1c2e",
    cinta="f0e6cc",
)
X0, X1, Y0, Y1, ALTO = -4.4, 6.6, -5.8, 6.6, 3.7
SOL = V((-0.86, 0.42, 0.40)).normalized()  # hacia el sol
SUELTAS = {"hoja", "red", "afuera", "foco"}  # no llevan la luz calculada


def caja(tinte, x, y, z, w, d, h, bisel=0.012, giro=0, nombre="Caja"):
    P = [(a * w / 2, b * d / 2, c * h / 2) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]
    o = objeto(
        nombre,
        malla(nombre, P, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], tinte, False),
        (x, y, z),
        (0, 0, giro),
    )
    if bisel:
        m = o.modifiers.new("Bisel", "BEVEL")
        m.width, m.segments = bisel, 2
        m.harden_normals = False
        o.data.polygons.foreach_set("use_smooth", [True] * 6)
        o.modifiers.new("Normales", "WEIGHTED_NORMAL")
    return o


def plano(tinte, a, b, c, d, nombre="Plano"):
    return objeto(nombre, malla(nombre, [a, b, c, d], [(0, 1, 2, 3)], tinte, False))


# ---- la caja del salón
plano("piso", (X0, Y0, 0), (X1, Y0, 0), (X1, Y1, 0), (X0, Y1, 0))
plano("techo", (X0, Y1, ALTO), (X1, Y1, ALTO), (X1, Y0, ALTO), (X0, Y0, ALTO))
for x in np.arange(X0 + 0.9, X1, 1.85):
    caja("marco_ventana", x, (Y0 + Y1) / 2, ALTO - 0.11, 0.16, Y1 - Y0, 0.2, 0.01)
ZOCALO = 1.02
VENTANAS = [-3.5, -0.55, 2.4, 5.1]  # sus centros, sobre la pared izquierda
VA, VB, VH = 1.95, 1.18, 3.18  # ancho, desde y hasta


def muro(horizontal, fijo, a, b, z0, z1, mira, tinte="pared"):
    p = (lambda u, z: (u, fijo, z)) if horizontal else (lambda u, z: (fijo, u, z))
    q = [p(a, z0), p(b, z0), p(b, z1), p(a, z1)]
    plano(tinte, *(q if mira > 0 else q[::-1]))


muro(True, Y1, X0, X1, ZOCALO, ALTO, 1)
muro(True, Y0, X0, X1, ZOCALO, ALTO, -1)
muro(False, X1, Y0, Y1, ZOCALO, ALTO, -1)
muro(False, X0, Y0, Y1, ZOCALO, VB, 1)
muro(False, X0, Y0, Y1, VH, ALTO, 1)
bordes = [Y0] + [y for v in VENTANAS for y in (v - VA / 2, v + VA / 2)] + [Y1]
for a, b in zip(bordes[::2], bordes[1::2]):
    if b - a > 0.02:
        muro(False, X0, a, b, VB, VH, 1)
for v in VENTANAS:  # marco, parteluces y alféizar
    h, z = VH - VB, (VH + VB) / 2
    for s in (-1, 1):
        caja("marco_ventana", X0, v + s * (VA / 2 - 0.03), z, 0.2, 0.09, h, 0.01)
        caja("marco_ventana", X0, v, z + s * (h / 2 - 0.03), 0.2, VA, 0.09, 0.01)
    for k in range(1, 4):
        caja("marco_ventana", X0 - 0.01, v - VA / 2 + VA * k / 4, z, 0.07, 0.045 if k != 2 else 0.075, h, 0.006)
    for k in range(1, 5):
        caja("marco_ventana", X0 - 0.01, v, VB + h * k / 5, 0.06, VA, 0.04, 0.006)
    caja("tapajunta", X0 + 0.1, v, VB - 0.03, 0.34, VA + 0.2, 0.05)


def zocalo(horizontal, fijo, a, b, dentro):
    """Tablas verticales con su canaleta, base y remate."""
    n = round((b - a) / 0.17)
    w = (b - a) / n
    for i in range(n):
        u_ = a + w * (i + 0.5)
        x, y = (u_, fijo + dentro * 0.012) if horizontal else (fijo + dentro * 0.012, u_)
        caja("zocalo", x, y, ZOCALO / 2, *((w - 0.007, 0.03) if horizontal else (0.03, w - 0.007)), ZOCALO, 0.007)
    muro(horizontal, fijo - dentro * 0.004, a, b, 0, ZOCALO, -dentro if horizontal else dentro, "zocalo")  # detrás de las tablas
    m = (a + b) / 2
    for z, h, g, t in ((0.07, 0.14, 0.06, "zocalo"), (ZOCALO, 0.055, 0.085, "tapajunta")):
        caja(t, *((m, fijo + dentro * g / 2, z, b - a, g) if horizontal else (fijo + dentro * g / 2, m, z, g, b - a)), h, 0.01)


zocalo(True, Y1, X0, X1, -1)
zocalo(True, Y0, X0, X1, 1)
zocalo(False, X0, Y0, Y1, 1)
zocalo(False, X1, Y0, Y1, -1)


# ---- la mesa reglamentaria, y otra al fondo
def mesa(x, y, giro=0):
    with dentro_de(objeto("Mesa", None, (x, y, 0), (0, 0, giro))):
        L, W, H = 2.74, 1.525, 0.76
        caja("mesa", 0, 0, H - 0.0125, W, L, 0.025, 0.003)
        for s in (-1, 1):
            caja("raya", s * (W / 2 - 0.01), 0, H + 0.0004, 0.02, L, 0.0012, 0)
            caja("raya", 0, s * (L / 2 - 0.01), H + 0.0004, W, 0.02, 0.0012, 0)
        caja("raya", 0, 0, H + 0.0004, 0.004, L, 0.0012, 0)
        for s in (-1, 1):
            caja("hierro", s * (W / 2 - 0.05), 0, H - 0.055, 0.03, L - 0.12, 0.06, 0.004)
            caja("hierro", 0, s * (L / 2 - 0.05), H - 0.055, W - 0.12, 0.03, 0.06, 0.004)
            for t in (-1, 1):
                a, b = s * (W / 2 - 0.19), t * (L / 2 - 0.42)
                caja("hierro", a, b, H / 2 - 0.02, 0.055, 0.055, H - 0.08, 0.008)
                torno(
                    "Rueda", [(0, 0.03, 0.03), (0.01, 0.038, 0.038), (0.03, 0.038, 0.038), (0.04, 0.03, 0.03)], "hierro", 1, 1, 16
                ).location = (a, b, 0)
            caja("hierro", 0, s * (L / 2 - 0.42), 0.2, W - 0.38, 0.03, 0.05, 0.006)
            # postes de la red
            caja("hierro", s * (W / 2 + 0.12), 0, H + 0.076, 0.022, 0.03, 0.158, 0.006)
            caja("hierro", s * (W / 2 + 0.05), 0, H - 0.03, 0.16, 0.05, 0.03, 0.006)
        caja("cinta", 0, 0, H + 0.146, W + 0.24, 0.006, 0.014, 0.002)
        plano(
            "red",
            (-W / 2 - 0.12, 0, H + 0.003),
            (W / 2 + 0.12, 0, H + 0.003),
            (W / 2 + 0.12, 0, H + 0.142),
            (-W / 2 - 0.12, 0, H + 0.142),
            "Red",
        )


mesa(0, 1.37)
mesa(4.4, 3.4, 0.0)


# ---- copas, banderines, plantas y lo del banco
def copa(x, y, z, h, tinte):
    with dentro_de(objeto("Copa", None, (x, y, z), (0, 0, 0.4))):
        torno(
            "Peana",
            [
                (0, 0.24 * h, 0.24 * h),
                (0.02 * h, 0.25 * h, 0.25 * h),
                (0.13 * h, 0.23 * h, 0.23 * h),
                (0.15 * h, 0.21 * h, 0.21 * h),
            ],
            "marco_ventana",
            0.4,
            0,
            24,
        )
        torno(
            "Copa",
            [
                (q * h, r * h, r * h)
                for q, r in (
                    (0.15, 0.14),
                    (0.18, 0.15),
                    (0.22, 0.055),
                    (0.34, 0.04),
                    (0.40, 0.08),
                    (0.46, 0.19),
                    (0.62, 0.27),
                    (0.92, 0.31),
                    (0.94, 0.325),
                    (0.955, 0.30),
                    (0.70, 0.23),
                    (0.5, 0.1),
                )
            ],
            tinte,
            1,
            1,
            28,
        )
        for s in (-1, 1):
            tubo(
                "Asa",
                [
                    (s * 0.27 * h, 0, 0.62 * h),
                    (s * 0.42 * h, 0, 0.66 * h),
                    (s * 0.44 * h, 0, 0.82 * h),
                    (s * 0.30 * h, 0, 0.88 * h),
                ],
                [0.026 * h] * 4,
                tinte,
                n=8,
            )


def banderin(x, y, z, w, h, mira):
    """El banderín del club, con el paño apenas ondulado; el escudo lo dibuja la página."""
    F = []
    for i in range(25):
        v = i / 24
        for j in range(33):
            u_ = j / 32 * 2 - 1
            pico = h * (0.80 + 0.20 * (1 - abs(u_)))
            F.append((x + mira * u_ * w / 2, y - mira * (0.03 + 0.012 * sin(u_ * 7 + v * 2.5) * (0.3 + v)), z - v * pico))
    objeto(
        "Banderín",
        malla(
            "Banderín",
            F,
            [(i * 33 + j, (i + 1) * 33 + j, (i + 1) * 33 + j + 1, i * 33 + j + 1) for i in range(24) for j in range(32)],
            "tela_banderin",
        ),
    )
    tubo(
        "Vara",
        [(x - w * 0.56, y - mira * 0.04, z + 0.01), (x + w * 0.56, y - mira * 0.04, z + 0.01)],
        [0.018, 0.018],
        "tapajunta",
        (0, 0, 1),
        12,
        0,
    )
    for s in (-1, 1):
        bola((x + s * w * 0.57, y - mira * 0.04, z + 0.01), 0.03, "oro")


def planta(x, y, k, semilla):
    az = random.Random(semilla)
    torno(
        "Maceta",
        [
            (0, 0.17 * k, 0.17 * k),
            (0.01, 0.18 * k, 0.18 * k),
            (0.40 * k, 0.24 * k, 0.24 * k),
            (0.42 * k, 0.24 * k, 0.24 * k),
            (0.42 * k, 0.21 * k, 0.21 * k),
            (0.36 * k, 0.2 * k, 0.2 * k),
        ],
        "maceta",
        1,
        1,
        32,
    ).location = (x, y, 0)
    torno("Tierra", [(0.36 * k, 0.05 * k, 0.05 * k), (0.37 * k, 0.21 * k, 0.21 * k)], "tierra", 1, 0, 24).location = (x, y, 0)
    for i in range(26):
        g, largo, cae = i * 2.4 + az.uniform(-0.3, 0.3), k * az.uniform(0.75, 1.25), az.uniform(0.25, 0.95)
        P, n = [], 9
        for j in range(n):
            t = j / (n - 1)
            r = largo * (0.08 + cae * t**1.4 * 0.75)
            P.append(V((x + cos(g) * r, y + sin(g) * r, 0.38 * k + largo * (1.05 * t - 0.55 * cae * t * t) * (1.25 - 0.4 * cae))))
        w = [k * 0.062 * sin(pi * min(1, 0.12 + 0.88 * (j / (n - 1)) ** 0.8)) + 0.003 for j in range(n)]
        lado = V((-sin(g), cos(g), 0))
        Q = []
        for p, a in zip(P, w):
            Q += [p - lado * a, p - V((0, 0, a * 0.35)), p + lado * a]
        objeto(
            "Hoja",
            malla(
                "Hoja",
                Q,
                [(3 * j + e, 3 * j + e + 1, 3 * j + e + 4, 3 * j + e + 3) for j in range(n - 1) for e in (0, 1)],
                "hoja",
            ),
        )


# pared de atrás del jugador: estante con copas y banderín, como en las ilustraciones de golpes
def vitrina(x, y, mira, w=2.3):
    caja("mueble", x, y - mira * 0.02, 1.62, w, 0.05, 1.9, 0.01)
    for s in (-1, 1):
        caja("mueble", x + s * w / 2, y - mira * 0.2, 1.62, 0.07, 0.42, 1.9, 0.01)
    for i, z in enumerate((0.70, 1.28, 1.86, 2.55)):
        caja("mueble" if i in (0, 3) else "estante", x, y - mira * 0.2, z, w + (0.14 if i in (0, 3) else 0), 0.44, 0.06, 0.01)
    az = random.Random(int(x * 10 + y))
    for z in (0.73, 1.31, 1.89):
        n = 4
        for i in range(n):
            h = az.uniform(0.30, 0.46)
            copa(
                x - w / 2 + w * (i + 0.5) / n + az.uniform(-0.04, 0.04),
                y - mira * 0.2,
                z,
                h,
                az.choice(["oro", "oro", "plata", "bronce"]),
            )


VITRINAS = [(-1.6, Y0, -1, 2.3), (4.0, Y0, -1, 2.2), (-2.7, Y1, 1, 2.2)]
for v in VITRINAS:
    vitrina(*v)
banderin(1.15, Y0 + 0.02, 2.75, 1.05, 1.45, -1)
banderin(0, Y1 - 0.02, 2.85, 1.15, 1.6, 1)
caja("mueble", 3.1, Y1 - 0.04, 2.05, 2.0, 0.06, 1.25, 0.015)
caja("corcho", 3.1, Y1 - 0.075, 2.05, 1.86, 0.02, 1.11, 0)
az = random.Random(8)
for i in range(10):
    caja(
        "papel",
        2.4 + (i % 5) * 0.35 + az.uniform(-0.03, 0.03),
        Y1 - 0.09,
        2.3 - (i // 5) * 0.5 + az.uniform(-0.04, 0.04),
        az.uniform(0.2, 0.28),
        0.004,
        az.uniform(0.28, 0.38),
        0,
        0,
    )
for x, y, k, s in (
    (-3.75, Y0 + 0.75, 1.35, 1),
    (2.65, Y0 + 0.6, 1.15, 2),
    (-3.7, Y1 - 0.75, 1.45, 3),
    (1.35, Y1 - 0.5, 1.1, 4),
    (X1 - 0.7, 0.6, 1.3, 5),
    (-3.85, 0.95, 0.95, 6),
):
    planta(x, y, k, s)

# banco con el bolso, la toalla y la botella, contra las ventanas
with dentro_de(objeto("Banco", None, (X0 + 0.62, 3.75, 0), (0, 0, 0))):
    for k in range(3):
        caja("banco", -0.15 + k * 0.15, 0, 0.47, 0.135, 2.0, 0.045, 0.01)
    for s in (-1, 1):
        for t in (-1, 1):
            caja("hierro", t * 0.15, s * 0.8, 0.225, 0.05, 0.05, 0.45, 0.006)
        caja("hierro", 0, s * 0.8, 0.43, 0.42, 0.05, 0.04, 0.006)
    torno(
        "Botella",
        [
            (0.49, 0.05, 0.05),
            (0.50, 0.056, 0.056),
            (0.72, 0.056, 0.056),
            (0.75, 0.04, 0.04),
            (0.76, 0.034, 0.034),
            (0.80, 0.034, 0.034),
            (0.805, 0.028, 0.028),
        ],
        "botella",
        1,
        1,
        24,
    ).location = (0, -0.75, 0)
    caja("toalla", 0, 0.62, 0.52, 0.40, 0.34, 0.05, 0.022)
    caja("toalla", 0.215, 0.62, 0.36, 0.022, 0.34, 0.30, 0.01)
    with dentro_de(objeto("Bolso", None, (0.02, -0.1, 0.66), (0, 0, 0.08))):
        torno(
            "Bolso",
            [(-0.16, 0.18, 0.40), (-0.14, 0.2, 0.42), (0.02, 0.2, 0.42), (0.12, 0.15, 0.38), (0.15, 0.06, 0.32)],
            "bolso",
            0.6,
            2,
            24,
        )
        for s in (-1, 1):
            tubo(
                "Correa",
                [
                    (0.19, s * 0.16, -0.14),
                    (0.205, s * 0.16, 0.02),
                    (0.13, s * 0.15, 0.15),
                    (0.05, s * 0.10, 0.27),
                    (0.03, 0, 0.30),
                ],
                [(0.006, 0.022)] * 5,
                "correa",
                (1, 0, 0),
                8,
            )
# vallas bajas detrás de cada lado de la cancha
for y in (5.15,):
    for x in (-1.6, 0.0, 1.6):
        caja("valla", x, y, 0.36, 1.52, 0.03, 0.62, 0.006)
        for z in (0.045, 0.70):
            caja("cano", x, y, z, 1.58, 0.045, 0.045, 0.012)
        for s in (-1, 1):
            caja("cano", x + s * 0.77, y, 0.37, 0.045, 0.045, 0.70, 0.012)

LAMPARAS = [(-1.4, -0.6), (1.4, -0.6), (-1.4, 3.3), (1.4, 3.3), (4.4, 1.6), (4.4, 5.0)]
for x, y in LAMPARAS:
    tubo("Cable", [(x, y, ALTO), (x, y, 3.05)], [0.008, 0.008], "hierro", (1, 0, 0), 8, 0)
    torno(
        "Lámpara",
        [
            (3.10, 0.03, 0.03),
            (3.07, 0.05, 0.05),
            (3.0, 0.07, 0.07),
            (2.93, 0.18, 0.18),
            (2.86, 0.23, 0.23),
            (2.85, 0.235, 0.235),
            (2.855, 0.22, 0.22),
            (2.93, 0.16, 0.16),
        ],
        "lampara",
        1,
        1,
        32,
    ).location = (x, y, 0)
    bola((x, y, 2.91), 0.062, "foco")
plano("afuera", (X0 - 2.6, Y0 - 3, -0.6), (X0 - 2.6, Y1 + 5, -0.6), (X0 - 2.6, Y1 + 5, 5.2), (X0 - 2.6, Y0 - 3, 5.2), "Afuera")

# ---- todo a mallas finales, una sola por tipo
bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
estaticas, sueltas = [], []
for o in list(ESCENA.objects):
    if o.type != "MESH":
        continue
    d = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    d.transform(o.matrix_world)
    n = bpy.data.objects.new(o.name, d)
    (sueltas if d.materials[0].name in SUELTAS else estaticas).append(n)
limpiar()
for n in estaticas + sueltas:
    ESCENA.collection.objects.link(n)
bpy.ops.object.select_all(action="DESELECT")
for n in estaticas:
    n.select_set(True)
bpy.context.view_layer.objects.active = estaticas[0]
bpy.ops.object.join()
SALON = bpy.context.view_layer.objects.active
SALON.name = "Salón"
ATLAS = 2048
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.smart_project(angle_limit=rad(60), island_margin=0.0016, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
bpy.ops.object.mode_set(mode="OBJECT")
print("salón", len(SALON.data.vertices), "puntos;", len(SALON.data.polygons), "caras")

# ---- luces: el sol, el cielo que entra por cada ventana y las lámparas
for n, r in (("oro", 0.25), ("plata", 0.25), ("bronce", 0.3), ("mesa", 0.45), ("piso", 0.45)):
    material(n).node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = r
    if n in ("oro", "plata", "bronce"):
        material(n).node_tree.nodes["Principled BSDF"].inputs["Metallic"].default_value = 1.0


def emite(nombre, color, fuerza):
    m = material(nombre)
    t = m.node_tree
    e = t.nodes.new("ShaderNodeEmission")
    e.inputs[0].default_value, e.inputs[1].default_value = color + (1,), fuerza
    t.links.new(e.outputs[0], t.nodes["Material Output"].inputs[0])


emite("foco", (1, 0.62, 0.30), 26)
emite("afuera", (1.0, 0.86, 0.60), 3.2)
ESCENA.world = bpy.data.worlds.new("Nada")
ESCENA.world.use_nodes = True
ESCENA.world.node_tree.nodes["Background"].inputs[1].default_value = 0
SOL_FUERZA, SOL_COLOR = 13.0, (1.0, 0.70, 0.40)
d = bpy.data.lights.new("Sol", "SUN")
d.energy, d.color, d.angle = SOL_FUERZA, SOL_COLOR, rad(1.6)
sol = objeto("Sol", d, (0, 0, 5), SOL.to_track_quat("Z", "Y"))
for v in VENTANAS:
    d = bpy.data.lights.new("Cielo", "AREA")
    d.shape, d.size, d.size_y, d.energy, d.color = "RECTANGLE", VH - VB, VA, 105, (0.80, 0.90, 1.0)
    objeto("Cielo", d, (X0 - 0.16, v, (VH + VB) / 2), V((-1, 0, 0)).to_track_quat("Z", "Y"))
for x, y in LAMPARAS:
    d = bpy.data.lights.new("Lámpara", "AREA")
    d.shape, d.size, d.energy, d.color = "DISK", 0.34, 16, (1, 0.64, 0.34)
    objeto("Lámpara", d, (x, y, 2.84), V((0, 0, 1)).to_track_quat("Z", "Y"))
for x, y, mira, w in VITRINAS:  # una tira de luz en cada estante, sobre las copas
    for z in (1.24, 1.82, 2.50):
        d = bpy.data.lights.new("Tira", "AREA")
        d.shape, d.size, d.size_y, d.energy, d.color = "RECTANGLE", w * 0.9, 0.04, 5, (1, 0.72, 0.40)
        objeto("Tira", d, (x, y - mira * 0.38, z), V((0, mira * -0.45, 1)).to_track_quat("Z", "Y"))
# relleno cálido general: la luz que en un salón real llega de todos lados
d = bpy.data.lights.new("Relleno", "AREA")
d.shape, d.size, d.size_y, d.energy, d.color = "RECTANGLE", 8, 9, 95, (1, 0.80, 0.62)
objeto("Relleno", d, (1, 0.5, ALTO - 0.3), V((0, 0, 1)).to_track_quat("Z", "Y"))
for o in sueltas:
    if o.data.materials[0].name == "afuera":
        o.visible_shadow = o.visible_diffuse = False
    if o.data.materials[0].name in ("foco", "red"):
        o.visible_shadow = o.visible_diffuse = False

e = ESCENA
e.render.engine = "CYCLES"
c = e.cycles
c.max_bounces, c.diffuse_bounces, c.sample_clamp_indirect, c.use_denoising, c.denoiser = 6, 5, 6, True, "OPENIMAGEDENOISE"
c.caustics_reflective = c.caustics_refractive = False
RAPIDO = "rapido" in sys.argv


def camara(lugar, hacia, ancho=1280, alto=800, fov=40):
    d = bpy.data.cameras.new("Cámara")
    d.angle = rad(fov)
    e.camera = objeto("Cámara", d, lugar, (V(hacia) - V(lugar)).to_track_quat("-Z", "Y"))
    e.render.resolution_x, e.render.resolution_y, e.render.resolution_percentage = ancho, alto, 100


if "foto" in sys.argv:
    e.view_settings.view_transform = "AgX"
    e.view_settings.look = "AgX - Medium High Contrast"
    for i, (a, b) in enumerate(
        (((4.6, -5.0, 2.4), (0, 1.0, 0.7)), ((0.3, 3.4, 1.4), (0.2, -1, 1.1)), ((0.8, -4.2, 1.9), (0, 2.5, 0.8)))
    ):
        camara(a, b, 640, 400, 46)
        c.samples = 40
        e.render.filepath = str(TRABAJO / f"club{i}.png")
        bpy.ops.render.render(write_still=True)
    sys.exit()

# ---- la vista en redondo, desde donde juega
d = bpy.data.cameras.new("Redonda")
d.type = "PANO"
d.panorama_type = "EQUIRECTANGULAR"
e.camera = objeto(
    "Redonda", d, (0.3, -0.6, 1.15), (rad(90), 0, rad(-90))
)  # el centro de la vista es la derecha, como lo espera la página
e.render.resolution_x, e.render.resolution_y, e.render.resolution_percentage = 768, 384, 100
e.view_settings.view_transform = "Raw"
e.render.image_settings.file_format = "HDR"
c.samples = 48 if RAPIDO else 220
e.render.filepath = str(SITIO / "datos/vista.hdr")
bpy.ops.render.render(write_still=True)

# ---- la luz rebotada, sobre el atlas
im = bpy.data.images.new("Luz", ATLAS, ATLAS, alpha=True, float_buffer=True)
im.colorspace_settings.name = "Non-Color"
for m in SALON.data.materials:
    n = m.node_tree.nodes.new("ShaderNodeTexImage")
    n.image = im
    m.node_tree.nodes.active = n
bpy.ops.object.select_all(action="DESELECT")
SALON.select_set(True)
bpy.context.view_layer.objects.active = SALON
e.render.bake.margin = 6
c.samples = 24 if RAPIDO else 110


def hornear(que):
    im.generated_color = (0, 0, 0, 0)
    im.pixels.foreach_set(np.zeros(ATLAS * ATLAS * 4, np.float32))
    bpy.ops.object.bake(type="DIFFUSE", pass_filter=que, use_clear=True, margin=0)
    a = np.empty(ATLAS * ATLAS * 4, np.float32)
    im.pixels.foreach_get(a)
    return a.reshape(ATLAS, ATLAS, 4)


a = hornear({"INDIRECT"})
sol.hide_render = True
b = hornear({"DIRECT"})
np.savez_compressed(TRABAJO / "luz.npz", luz=(a[..., :3] + b[..., :3]).astype(np.float16), hay=a[..., 3] > 0.5)

# ---- la forma, por material
bin_ = bytearray()
meta = dict(
    sol=dict(hacia=[SOL.x, SOL.z, -SOL.y], fuerza=SOL_FUERZA, color=SOL_COLOR),
    colores={k: int(v, 16) for k, v in TINTES.items()},
    piezas=[],
)


def guardar(o, luz):
    d = o.data
    d.calc_loop_triangles()
    nl = len(d.loops)
    co, no, vi = np.empty(len(d.vertices) * 3), np.empty(nl * 3), np.empty(nl, int)
    d.vertices.foreach_get("co", co)
    d.corner_normals.foreach_get("vector", no)
    d.loops.foreach_get("vertex_index", vi)
    uv = np.zeros(nl * 2)
    if d.uv_layers:
        d.uv_layers[0].data.foreach_get("uv", uv)
    T = np.empty(len(d.loop_triangles) * 3, int)
    d.loop_triangles.foreach_get("loops", T)
    mi = np.empty(len(d.loop_triangles), int)
    d.loop_triangles.foreach_get("material_index", mi)
    co, no, uv, T = co.reshape(-1, 3)[vi], no.reshape(-1, 3), uv.reshape(-1, 2), T.reshape(-1, 3)
    gira = lambda p: np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1)
    todo = np.c_[gira(co), gira(no), uv]
    for k, m in enumerate(d.materials):
        t = T[mi == k]
        if not len(t):
            continue
        q, inv = np.unique(np.round(todo[t.ravel()], 5), axis=0, return_inverse=True)
        p = dict(material=m.name.split(".")[0], n=len(q), luz=luz)
        for c_, x in (
            ("pos", q[:, :3].astype(np.float32)),
            ("nor", np.c_[(q[:, 3:6] * 127).round(), np.zeros(len(q))].astype(np.int8)),
            ("uv", (q[:, 6:] * 65535).round().clip(0, 65535).astype(np.uint16)),
            ("caras", inv.astype(np.uint32)),
        ):
            while len(bin_) % 4:
                bin_.append(0)
            p[c_] = [len(bin_), int(x.size)]
            bin_.extend(x.tobytes())
        meta["piezas"].append(p)


guardar(SALON, True)
for o in sueltas:
    pass
bpy.ops.object.select_all(action="DESELECT")
for o in sueltas:
    o.select_set(True)
bpy.context.view_layer.objects.active = sueltas[0]
bpy.ops.object.join()
guardar(bpy.context.view_layer.objects.active, False)
open(SITIO / "datos/club.bin", "wb").write(bin_)
json.dump(meta, open(SITIO / "datos/club.json", "w"), separators=(",", ":"))
print("club MB", round(len(bin_) / 1e6, 2), [(p["material"], p["n"]) for p in meta["piezas"]])
