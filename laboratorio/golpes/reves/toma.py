"""Top de revés: todo lo que es propio de esta toma. Los videos van en trabajo/reves/ y no se suben."""

LENTE = 2600.0  # distancia focal en píxeles

# alto: la parte de la imagen que se usa. repetido: diferencia por debajo de la cual un cuadro es copia del anterior.
# recorte: lado, en píxeles, del cuadrado que se mira alrededor de la muñeca. rojo: hasta dónde un color cuenta como goma.
VISTAS = {
    # cuerpo entero, desde adelante a su izquierda; la cámara se mueve apenas y la imagen lleva logos fijos
    "diagonal": dict(
        video="cuerpo-entero.mp4", cuadros=(0, 348), repetido=1.2, por_segundo=25.0, imagen=(1080, 1920),
        fijos=[(0, 0, 400, 240), (740, 1640, 1080, 1920), (0, 0, 1080, 70), (440, 560, 740, 1100)],
    ),
    "frente": dict(
        video="tres-vistas.mp4", cuadros=(4, 228), alto=(360, 1560), por_segundo=23.976, imagen=(1080, 1200),
        recorte=330, rojo=dict(saturacion=105, brillo=(70, 215), azul=14),
    ),
    "costado": dict(
        video="tres-vistas.mp4", cuadros=(676, 918), alto=(360, 1560), por_segundo=23.976, imagen=(1080, 1200),
        recorte=250, rojo=dict(saturacion=135, brillo=(60, 200), azul=16),
    ),
    # un solo golpe: se ubica en el ciclo comparando la pose
    "lenta": dict(video="tres-vistas.mp4", cuadros=(1728, 2034), alto=(360, 1560), repetido=0.2, imagen=(1080, 1200), lenta=True),
}  # fmt: skip

CONTACTO = 0.08  # fase del toque; la fase 0 es cuando la mano sube más rápido

# La hoja donde la goma queda de canto y no se detecta sola. Se marca en un recorte de 330 puntos centrado en la muñeca que abarca
# `lado` píxeles del video: cuadro, centro x, centro y, ángulo, ancho (1 redonda, 0 de canto) y cara a la vista (1 revés, -1 derecha, 0 no
# se sabe).
MARCAS = {
    "diagonal": dict(
        lado=440,
        hojas=[
            (130, 160, 205, 30, 0.40, -1), (131, 167, 207, 28, 0.38, -1), (132, 178, 215, 25, 0.45, -1), (133, 195, 215, 20, 0.50, -1),
            (134, 212, 213, 18, 0.50, -1), (135, 228, 203, 15, 0.50, -1), (136, 241, 190, 15, 0.35, -1), (137, 269, 182, 3, 0.25, 0),
            (138, 281, 210, -3, 0.30, 1), (139, 270, 203, 12, 0.65, 1), (141, 88, 120, 35, 0.30, 1),
        ],
    ),
    "costado": dict(
        lado=220,
        hojas=[
            (23, 239, 228, 12, 0.36, 1), (24, 221, 227, 8, 0.30, 1), (25, 200, 224, 5, 0.22, 1), (26, 166, 205, 5, 0.18, 0),
            (27, 155, 213, -12, 0.30, 0), (28, 140, 220, -25, 0.30, 0), (29, 201, 174, -43, 0.08, 0),
        ],
    ),
    "lenta": dict(
        lado=330,
        hojas=[
            (32, 248, 207, 8, 0.15, 1), (36, 233, 198, 3, 0.08, 0), (40, 224, 193, 1, 0.06, 0), (42, 210, 190, -2, 0.08, 0),
            (43, 198, 188, -5, 0.12, 0), (45, 172, 184, -10, 0.20, 0), (47, 171, 185, -5, 0.30, 0), (49, 156, 190, -10, 0.35, 0),
            (50, 164, 195, -10, 0.30, 0), (52, 205, 203, -35, 0.06, 0), (53, 238, 190, -30, 0.20, 1), (54, 272, 197, -33, 0.45, 1),
            (55, 287, 190, -15, 0.70, 1), (56, 290, 165, -15, 0.50, 1), (57, 285, 138, -25, 0.45, 1), (58, 260, 123, -25, 0.45, 1),
            (59, 233, 113, -28, 0.50, 1),
        ],
    ),
}  # fmt: skip
