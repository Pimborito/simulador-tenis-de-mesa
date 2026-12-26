"""Toque largo de derecha, contra una pelota que el rival dejó corta: todo lo que es propio de esta toma. El video va en trabajo/largo/ y no se sube."""

LENTE = 6773.0
POR_SEGUNDO = 50.0  # velocidad real
VISTAS = {
    # el que se copia: cuerpo entero, desde atrás. Al tocar, el cuerpo tapa la paleta
    "atras": dict(video="partido.mp4", cuadros=(2222, 2308), imagen=(3840, 2160), lente=LENTE, fijos=[]),
    # el mismo gesto en otro punto, de frente: corrige la profundidad y muestra la paleta y la pelota
    "frente": dict(video="partido.mp4", cuadros=(3488, 3568), imagen=(3840, 2160), lente=LENTE, fijos=[]),
}

# Puntos de la mesa en un cuadro del video, en píxeles: de ahí sale la cámara. El tercer número es el cuadro, si se marcó en otro.
MESA = {
    "atras": dict(
        cuadro=18, esquina=(2183, 971), otra_esquina=(2966, 971, 0), esquina_del_rival=(837, 865), punta_de_la_red=(1367, 799),
        otra_punta=(2314, 793),
    ),
    "frente": dict(
        cuadro=24, otra_esquina=(856, 1085), otra_esquina_del_rival=(2234, 1177), esquina_del_rival=(3065, 1132), otra_punta=(1400, 1012),
        punta_de_la_red=(2386, 985),
    ),
}  # fmt: skip
TOCA, TOCA_OTRA = 54.9, 42.55  # cuadro en que la pelota toca la hoja, en cada vista
OTRO_LUGAR = True  # son dos puntos distintos: el jugador no está parado en el mismo lugar
SUAVE = 2.0  # cuadros en que se promedia el brazo al tocar: lo que salta de un cuadro a otro es la captura
DESCARTA = 6.0  # las marcas de las dos vistas son de golpes distintos: ninguna se descarta por no coincidir del todo
FIRME = 0.1
PESO_DE_LA_HOJA = (0.6, 1.0)  # de atrás la tapa el cuerpo justo al pegar
# Cuadros en que una cámara no ve una parte y la inventa: ahí manda la otra. Articulaciones: 19 codo, 21 muñeca y 23 mano del brazo que pega.
TAPADO = {"atras": [(10, 40, (19, 21, 23)), (47, 57, (19, 21, 23)), (75, 95, (19, 21, 23))]}

# Dónde está la muñeca que pega (x, y) en los cuadros en que el brazo apunta a la cámara y la captura la pone corrida.
MUNECA = {
    "atras": {42: (3029, 790), 45: (2999, 743), 48: (2950, 746), 54: (2684, 770)},
    "frente": {
        18: (1125, 997), 20: (1110, 981), 22: (1108, 959), 24: (1107, 932), 34: (1214, 898), 36: (1257, 902), 38: (1299, 923), 40: (1340, 929),
        42: (1378, 930), 44: (1413, 930), 46: (1442, 902),
    },
}  # fmt: skip

# La hoja, marcada a mano. Cada fila: cuadro, esquina del recorte (x, y en el video), y dentro del recorte de 392 puntos: centro de la hoja (x, y),
# ángulo del eje largo, ancho (1 redonda, 0 de canto), cara a la vista (1 derecha, negra; -1 revés, roja; 0 no se sabe), punta del mango (x, y), si
# se ve, y hacia dónde se ve el canto, en grados (0 a la derecha, 90 abajo). lado: cuántos píxeles del video abarca el recorte.
_ = None  # no se ve
MARCAS = {
    "atras": dict(
        lado=300,
        hojas=[
            (0, 2517, 687, 123, 315, 110, 0.80, -1, 163, 150, _), (3, 2547, 657, 133, 283, 118, 0.68, -1, 180, 133, _),
            (42, 2845, 637, 284, 186, 125, 0.75, -1, _, _, -70), (45, 2869, 586, 236, 191, 135, 0.72, -1, _, _, -60),
            (48, 2805, 612, 237, 136, 135, 0.60, -1, _, _, -65), (64, 2359, 631, 108, 175, 110, 0.60, 1, _, _, -10),
            (66, 2393, 641, 102, 138, 80, 0.75, 1, 153, 236, -10), (68, 2431, 648, 109, 123, 75, 0.77, 1, 173, 245, -15),
            (70, 2472, 649, 109, 123, 70, 0.78, 1, 194, 248, -20), (72, 2515, 648, 89, 138, 60, 0.80, 1, 200, 248, -30),
            (74, 2561, 664, 60, 148, 45, 0.80, 1, 205, 206, -45),
        ],
    ),
    "frente": dict(
        lado=300,
        hojas=[
            (2, 991, 811, 302, 195, 10, 0.85, -1, _, _, -75),
            (4, 993, 820, 291, 203, 10, 0.68, -1, _, _, -85), (6, 985, 835, 291, 218, 12, 0.58, -1, _, _, -80),
            (8, 978, 854, 289, 228, 17, 0.55, -1, _, _, -75), (18, 965, 846, 197, 240, 88, 0.35, 0, _, _, _),
            (20, 957, 830, 175, 238, 55, 0.75, 1, _, _, 160), (22, 955, 808, 140, 235, 40, 0.85, 1, 243, 222, 135),
            (24, 962, 794, 118, 224, 35, 0.87, 1, 245, 219, 140), (26, 974, 786, 110, 201, 35, 0.85, 1, 238, 216, 150),
            (28, 989, 775, 109, 189, 35, 0.80, 1, 244, 211, 150), (30, 1000, 772, 124, 181, 35, 0.75, 1, 254, 204, 150),
            (32, 1018, 775, 139, 171, 35, 0.72, 1, 270, 188, 160), (34, 1055, 776, 147, 174, 35, 0.68, 1, 272, 190, 165),
            (36, 1100, 783, 149, 181, 35, 0.65, 1, 268, 185, 165), (38, 1130, 797, 183, 192, 35, 0.68, 1, 291, 178, 165),
            (40, 1157, 803, 229, 208, 35, 0.68, 1, 314, 165, 165), (42, 1201, 792, 237, 235, 30, 0.65, 1, 320, 185, _),
            (44, 1237, 781, 238, 240, 15, 0.60, 1, 315, 187, _), (46, 1262, 772, 243, 225, 10, 0.52, 1, 305, 173, 130),
            (50, 1281, 742, 234, 141, 43, 0.35, -1, 286, 215, _), (52, 1253, 753, 256, 105, 58, 0.58, -1, 277, 223, -40),
            (54, 1212, 766, 274, 91, 88, 0.50, -1, 260, 235, -10), (56, 1169, 767, 277, 105, 95, 0.43, -1, 247, 248, -5),
            (58, 1126, 761, 283, 134, 105, 0.45, -1, _, _, -10), (60, 1089, 753, 280, 166, 110, 0.55, -1, _, _, -15),
        ],
    ),
}  # fmt: skip
