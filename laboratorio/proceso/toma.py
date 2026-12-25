"""Todo lo que es propio de esta toma: otro golpe o otro video cambia solo este archivo y datos/."""

TOMA = {
    "video": "de-frente.mp4",  # en trabajo/; solo hace falta para el video del muñeco
    "desde": 95,  # primer cuadro que se usa del video de frente
    "cuadros_por_segundo": 50,
    "lente": 4000.0,  # distancia focal en píxeles
    "centro_de_imagen": [540, 960],
    "muestras_lentas_por_segundo": 120.0,  # el video en cámara lenta, de 240, leído cada 2 cuadros
    # cuánto se estira el latigazo alrededor del impacto (en golpes): frena el brazo para que llegue con el cuerpo
    "compas": (0.115, 0.115),
    # corrimiento del brazo en cada golpe, en cuadros
    "sincronia": [-0.5, -2, -2, -1, -0.5, -2.5, -2, -1],
    # qué repetición del video lento usa cada golpe: ninguno repite al anterior
    "repeticiones": [1, 2, 3, 1, 2, 3, 1, 2, 3],
    "direccion_de_camara": 139.8,  # grados entre la cámara y el eje de la mesa
    "ubicacion": ["-0.2", "0.3", "0"],  # dónde se para respecto de la mesa y qué golpe del rival recibe
}
