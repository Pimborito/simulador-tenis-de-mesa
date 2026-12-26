"""Toque corto de derecha, recibiendo un saque: todo lo que es propio de esta toma. El video va en trabajo/corto/ y no se sube."""

LENTE = 6773.0
POR_SEGUNDO = 50.0  # velocidad real
VISTAS = {
    # la única: cuerpo entero, desde atrás y a su derecha. La cámara acompaña el juego, muy poco. Arriba a la derecha hay un cartel borrado
    "costado": dict(video="partido.mp4", cuadros=(640, 768), imagen=(3840, 2160), lente=LENTE, fijos=[(3300, 0, 3840, 340)]),
}

# Puntos de la mesa en un cuadro del video, en píxeles: de ahí sale la cámara.
MESA = {
    "costado": dict(
        cuadro=72, esquina=(1047, 1100), otra_esquina=(1702, 1125), otra_esquina_del_rival=(2691, 1069), otra_punta=(2307, 1006), punta_de_la_red=(1541, 990),
        pie_de_la_red=(1543, 1075),
    ),
}  # fmt: skip
TOCA = 71.6  # cuadro en que la pelota toca la hoja
SUAVE = 2.4  # cuadros en que se promedia el brazo al tocar: es un gesto lento, y lo que salta de un cuadro a otro es la captura
LISTO = 103  # hasta acá sirve: después ya está armando el golpe siguiente

# La hoja, marcada a mano. Cada fila: cuadro, esquina del recorte (x, y en el video), y dentro del recorte de 392 puntos: centro de la hoja (x, y),
# ángulo del eje largo, ancho (1 redonda, 0 de canto), cara a la vista (1 derecha; -1 revés, roja; 0 no se sabe) y punta del mango (x, y), si se
# ve. Lo último es hacia dónde se ve el canto, en grados (0 a la derecha, 90 abajo): dice para qué lado está inclinada.
# lado: cuántos píxeles del video abarca el recorte.
_ = None  # no se ve
MARCAS = {
    "costado": dict(
        lado=260,
        hojas=[
            (0, 920, 924, 212, 217, 95, 0.90, -1, 85, 255, -135), (4, 924, 911, 215, 195, 95, 0.90, -1, 90, 238, -135),
            (8, 932, 896, 214, 190, 95, 0.90, -1, 90, 238, -135), (12, 938, 890, 219, 186, 95, 0.91, -1, 90, 235, -135),
            (16, 936, 883, 233, 194, 95, 0.94, -1, 98, 238, -135), (20, 929, 861, 250, 194, 0, 0.95, -1, 103, 240, _),
            (24, 931, 829, 251, 177, 0, 0.97, -1, 112, 238, _), (28, 939, 808, 250, 164, 0, 0.96, -1, 115, 235, _),
            (32, 945, 813, 264, 183, 0, 0.96, -1, 117, 240, _), (36, 956, 837, 273, 206, 0, 0.96, -1, 125, 247, _),
            (40, 980, 863, 268, 216, 60, 0.94, -1, _, _, -5), (44, 1012, 881, 257, 217, 70, 0.85, -1, _, _, -5),
            (48, 1075, 883, 217, 219, 68, 0.60, -1, _, _, -22), (52, 1160, 877, 197, 195, 65, 0.52, -1, _, _, -25),
            (56, 1282, 863, 183, 178, 65, 0.50, -1, _, _, -25), (58, 1350, 852, 172, 175, 65, 0.48, -1, _, _, -25),
            (60, 1417, 840, 176, 177, 63, 0.50, -1, _, _, -27), (62, 1481, 831, 175, 172, 60, 0.52, -1, _, _, -30),
            (64, 1539, 829, 185, 165, 55, 0.57, -1, _, _, -35), (66, 1593, 831, 200, 166, 50, 0.62, -1, _, _, -40),
            (68, 1642, 839, 215, 178, 45, 0.70, -1, _, _, -45), (70, 1680, 854, 245, 195, 35, 0.75, -1, _, _, -55),
            (72, 1701, 867, 268, 225, 20, 0.72, -1, _, _, -70), (74, 1707, 872, 276, 228, 12, 0.68, -1, _, _, -78),
            (76, 1703, 865, 258, 220, 5, 0.70, -1, _, _, -85), (78, 1689, 851, 246, 207, 2, 0.67, -1, _, _, -88),
            (80, 1669, 838, 235, 199, 172, 0.68, -1, _, _, -98), (82, 1645, 829, 225, 184, 165, 0.68, -1, _, _, -105),
            (84, 1623, 824, 212, 165, 150, 0.70, -1, _, _, -120), (86, 1604, 824, 198, 148, 130, 0.70, -1, 80, 237, -140),
            (88, 1587, 827, 168, 138, 118, 0.65, -1, 85, 262, -152), (91, 1551, 842, 161, 147, 105, 0.53, -1, 98, 268, -165),
            (94, 1505, 857, 185, 148, 103, 0.53, -1, 100, 248, -167), (97, 1467, 855, 170, 147, 105, 0.53, -1, 97, 253, -165),
            (100, 1423, 856, 165, 140, 118, 0.33, -1, 85, 240, -152),
        ],
    ),
}  # fmt: skip
