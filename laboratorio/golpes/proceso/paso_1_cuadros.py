"""Corta los tramos de los videos y saca los cuadros repetidos: muchos videos lentos repiten imágenes y eso se vería como tirones.

Después de este paso, cada tramo pasa por ../../proceso/captura_1_detectar.py y ../../proceso/captura_2_cuerpo.py (con el lente de toma.py).
"""

import cv2, numpy as np
from comun import *

for v, d in VISTAS.items():
    c = cv2.VideoCapture(str(TRABAJO / d["video"]))
    a, b = d["cuadros"]
    c.set(1, a)
    antes, sale, van = None, None, 0
    while c.get(1) < b:
        ok, x = c.read()
        if not ok:
            break
        g = cv2.cvtColor(x, cv2.COLOR_BGR2GRAY)[300:1500]  # sin los carteles de arriba y de abajo
        g = cv2.resize(g, (270, 300)).astype(float)
        y0, y1 = d.get("alto", (0, x.shape[0]))
        x = x[y0:y1]
        igual = antes is not None and np.abs(g - antes).mean() <= d.get("repetido", -1)
        antes = g
        if igual:
            continue
        if sale is None:
            sale = cv2.VideoWriter(str(TRABAJO / f"{v}.avi"), cv2.VideoWriter_fourcc(*"MJPG"), 25, (x.shape[1], x.shape[0]))
            sale.set(cv2.VIDEOWRITER_PROP_QUALITY, 96)
        sale.write(x)
        van += 1
        for _ in range(d.get("cada", 1) - 1):  # si el video es muy lento alcanza con uno de cada tantos
            c.grab()
    sale.release()
    print(v, "cuadros distintos", van)
