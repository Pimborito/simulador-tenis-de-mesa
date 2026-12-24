"""El cuaderno aprobado (`libreta.webp`, Semana 13), en capas para poder abrirlo: la tapa, la hoja en blanco, la hoja que gira y los anillos. Todo sale de esa misma imagen.

    python3 abierto.py            (cv2, numpy y Pillow)

Cada pieza es la mitad derecha del cuaderno abierto, con los anillos en x = 0; la izquierda es la misma, espejada. Mide 960 x 1672, en la escala de la libreta.
"""
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

AQUI = Path(__file__).resolve().parent
ANCHO, ALTO = 960, 1672
foto = np.array(Image.open(AQUI.parent.parent.parent / 'semana-13/interfaz/inicio/libreta.webp').convert('RGB')).astype(np.float32)
foto = cv2.copyMakeBorder(foto, 0, 0, 0, ANCHO - foto.shape[1], cv2.BORDER_REPLICATE)
azar = np.random.default_rng(7)

# Medido sobre la imagen. Las curvas de las esquinas salen de redondear el polígono.
TAPA = [(-40, 129), (890, 135), (926, 135), (928, 340), (947, 1420), (948, 1591), (-40, 1591)]
HOJA = [(33, 147), (893, 147), (903, 340), (922, 1422), (922, 1558), (6, 1560), (7, 1422), (9, 1370), (11, 1170), (13, 970), (16, 770), (18, 570), (20, 370), (22, 200)]
ANILLOS = [(199, 0), (294.2, 0), (390.7, -.7), (488.2, -2), (586.2, -3), (685.5, -3), (786.2, -4), (884.5, -4.5), (986.2, -5), (1091.2, -5), (1196.2, -5), (1303, -7), (1411, -7)]  # arriba del alambre y corrimiento del agujero
# Un par de alambres, contra el primero, en cuartos de pixel.
ALAMBRES = [
    [(-8, 0), (90, 2), (170, 7), (222, 26), (268, 56), (296, 92), (300, 130), (284, 166), (262, 160), (262, 122), (236, 88), (190, 63), (110, 50), (-8, 49)],
    [(-8, 86), (100, 84), (180, 98), (238, 124), (266, 152), (276, 172), (262, 180), (238, 181), (208, 176), (170, 155), (120, 140), (-8, 139)],
]


def forma(puntos, radio, suave=1.2):
    """Un polígono con las esquinas redondeadas, de 0 a 1."""
    m = np.zeros((ALTO, ANCHO + 80), np.uint8); cv2.fillPoly(m, [np.round(np.array(puntos) * 16 + (40 * 16, 0)).astype(np.int32)], 255, cv2.LINE_AA, 4)
    if radio:
        k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * radio + 1,) * 2); m = cv2.morphologyEx(cv2.copyMakeBorder(m, radio, radio, radio, radio, cv2.BORDER_CONSTANT), cv2.MORPH_OPEN, k)[radio:-radio, radio:-radio]
    return cv2.GaussianBlur(m, (0, 0), suave)[:, 40:40 + ANCHO].astype(np.float32) / 255


def tejer(muestra, alto, ancho, lado):
    """Cubre un tamaño cualquiera con pedacitos de una muestra, fundidos en los bordes."""
    borde = lado // 3; rampa = np.minimum(1, (np.minimum(np.arange(lado), np.arange(lado)[::-1]) + 1) / borde); peso = np.outer(rampa, rampa)[..., None].astype(np.float32)
    suma = np.zeros((alto + lado, ancho + lado, 3), np.float32); pesos = np.zeros((alto + lado, ancho + lado, 1), np.float32); paso = lado - borde
    for y in range(0, alto, paso):
        for x in range(0, ancho, paso):
            a, b = azar.integers(0, muestra.shape[0] - lado + 1), azar.integers(0, muestra.shape[1] - lado + 1)
            suma[y:y + lado, x:x + lado] += muestra[a:a + lado, b:b + lado] * peso; pesos[y:y + lado, x:x + lado] += peso
    return (suma / np.maximum(pesos, 1e-4))[:alto, :ancho]


def hoja_en_blanco():
    """La foto de la hoja sin lo dibujado: queda su luz, con el grano del mismo papel."""
    f = foto.copy()
    f[1490:1600, 700:884] = f[1490:1600, 500:684]; f[1468:1528, 866:897] = f[1400:1460, 866:897]  # el escudo y la cinta
    r, g, b = f[..., 0], f[..., 1], f[..., 2]; ruido = np.abs(f - cv2.GaussianBlur(f, (0, 0), 6)).mean(2)
    papel = ((r > 228) & (g > 188) & (g < 238) & (b > 135) & (r - b > 35) & (r - b < 105) & (ruido < 9)).astype(np.uint8)
    papel = cv2.erode(cv2.morphologyEx(papel, cv2.MORPH_CLOSE, np.ones((3, 3))), np.ones((15, 15)))
    papel[:, :95] = 0; papel[:160] = 0; papel[1500:] = 0; papel[:, 880:] = 0; p = papel.astype(np.float32)[..., None]
    luz = np.zeros_like(f); falta = np.ones(f.shape[:2] + (1,), np.float32)
    for sigma in (120, 260):  # la luz de alrededor, sin la franja de sol: en dos hojas espejadas se notaría
        q = cv2.GaussianBlur(p[..., 0], (0, 0), sigma)[..., None]; cerca = np.clip(q * 3, 0, 1) * falta; luz += cv2.GaussianBlur(f * p, (0, 0), sigma) / np.maximum(q, 1e-5) * cerca; falta -= cerca
    luz = cv2.GaussianBlur(luz / np.maximum(1 - falta, 1e-3), (0, 0), 14)
    fino = f - cv2.GaussianBlur(f, (0, 0), 5); limpios = [fino[y:y + 40, x:x + 40] for y in range(170, 1480, 13) for x in range(100, 840, 13) if papel[y:y + 40, x:x + 40].all() and np.abs(fino[y:y + 40, x:x + 40]).max() < 9]
    print('pedazos de papel limpio:', len(limpios)); muestra = np.concatenate(limpios[:: max(1, len(limpios) // 60)][:60], 1)
    nueva = luz + tejer(muestra, ALTO, ANCHO, 40)
    # Los bordes son los de la foto, con la luz llevada a la de adentro.
    def emparejar(orilla, dentro, eje): return np.clip(cv2.GaussianBlur(np.median(dentro, eje, keepdims=True), (0, 0), 12) / cv2.GaussianBlur(np.median(orilla, eje, keepdims=True), (0, 0), 12), .8, 1.25)
    f[160:1538, :96] *= emparejar(f[:, 84:88], luz[:, 88:96], 1)[160:1538]; f[:170, 96:884] *= emparejar(f[152:160, 96:884], luz[166:176, 96:884], 0)
    f[1494:1548, 96:900] *= emparejar(f[1500:1510, 96:900], luz[1488:1498, 96:900], 0)
    adentro = np.zeros(f.shape[:2], np.float32); adentro[163:1500, 90:887] = 1; adentro = cv2.GaussianBlur(adentro, (0, 0), 3)[..., None]
    return f * (1 - adentro) + nueva * adentro, nueva


def tapa():
    tela = foto[1564:1587, 60:690]; llano = tela - cv2.GaussianBlur(tela, (0, 0), 9); color = np.median(foto[420:1300, 908:924].reshape(-1, 3), 0)
    t = tejer(llano, ALTO, ANCHO, 22) * 1.1 + color * 1.15
    m = forma(TAPA, 34); borde = cv2.GaussianBlur(m, (0, 0), 7); t *= (.42 + .58 * np.clip((borde - .5) * 2, 0, 1))[..., None]
    x = np.arange(ANCHO)[None, :, None]; t *= 1 - .62 * np.exp(-(x / 17) ** 2)  # el lomo, en sombra
    return t, m


def pares():
    """Dónde hay alambre, de 0 a 1."""
    m = np.zeros((ALTO * 4, 110 * 4), np.uint8)
    for y, dx in ANILLOS:
        for a in ALAMBRES: cv2.fillPoly(m, [np.round([(px + dx * 4, py + y * 4) for px, py in a]).astype(np.int32)], 255)
    m = cv2.resize(m, (110, ALTO), interpolation=cv2.INTER_AREA); return cv2.GaussianBlur(np.pad(m, ((0, 0), (0, ANCHO - 110))), (0, 0), .7).astype(np.float32) / 255


def guardar(nombre, color, alfa):
    Image.fromarray(np.dstack([np.clip(color, 0, 255), np.clip(alfa, 0, 1) * 255]).astype(np.uint8), 'RGBA').save(AQUI.parent / f'imagenes/{nombre}.webp', quality=90, method=6, alpha_quality=95)


papel, lisa = hoja_en_blanco(); cloth, m_tapa = tapa(); m_hoja = forma(HOJA, 0); m_hoja = np.minimum(m_hoja, forma(HOJA, 40)); alambre = pares()
sombra = cv2.GaussianBlur(np.roll(m_hoja, (6, 5), (0, 1)), (0, 0), 9)[..., None]
abajo = cloth * (1 - .5 * sombra); base = abajo * (1 - m_hoja[..., None]) + papel * m_hoja[..., None]
guardar('tapa', cloth, m_tapa)
guardar('hojas', base, m_tapa)  # la tapa con todas las hojas encima
# La que gira: una sola hoja, sin el canto de las de abajo y con los agujeros calados.
UNA = [(33, 147), (893, 147), (898, 340), (914, 1422), (914, 1547), (22, 1547), (22, 1422), (24, 1170), (27, 770), (31, 370), (33, 200)]
suelta = np.minimum(forma(UNA, 0), forma(UNA, 40)); calado = np.zeros((ALTO * 4, 110 * 4), np.uint8)
for y, dx in ANILLOS: cv2.ellipse(calado, (int((64 + dx) * 4), int((y + 24.5) * 4)), (72, 82), 0, 0, 360, 255, -1)
calado = np.pad(cv2.resize(calado, (110, ALTO), interpolation=cv2.INTER_AREA), ((0, 0), (0, ANCHO - 110))).astype(np.float32) / 255
k = np.clip((104 - np.arange(ANCHO)) / 12, 0, 1)[None, :, None]; suelto = papel * (1 - k) + lisa * k  # sin los alambres de la foto
c = calado[..., None]; suelto = suelto * (1 - c) + np.array([58, 34, 18], np.float32) * c
guardar('hoja-suelta', suelto, suelta * (1 - calado * .25))
guardar('anillos', foto, alambre)
# El escudo pegado a la hoja asoma por abajo: va aparte, para que no lo corte el borde.
ESCUDO = [(28, 98), (33, 93), (70, 93), (101.6, 79), (133, 93), (171, 93), (174, 98), (174, 166), (168, 190), (150, 215), (126, 231.5), (101.6, 241.5), (77, 231.5), (52, 213), (33, 187), (28, 166)]
CINTA = [(117, 58.5), (204, 56.5), (204, 88), (118, 92)]
m = np.zeros((ALTO * 4, ANCHO * 4), np.uint8)
for p in (ESCUDO, CINTA): cv2.fillPoly(m, [np.round((np.array(p) + (691, 1422)) * 4).astype(np.int32)], 255)
guardar('escudo', foto, cv2.GaussianBlur(cv2.resize(m, (ANCHO, ALTO), interpolation=cv2.INTER_AREA), (0, 0), .7).astype(np.float32) / 255)
