"""Pasa al juego lo que sacó `partes.py`: python3 a_la_pagina.py <carpeta interfaz/prototipos> [vista…]

Deja en oficina-01/ las fotos de las dos oficinas y `medidas.js` (dónde cae cada cosa, los contornos y las zonas que se tocan). La persona la pasa `personas_a_la_pagina.py`, que va antes.
"""
import json, sys
from pathlib import Path
import cv2, numpy as np
from al_juego import GRIS, Fotos, escribir_medidas, imagen

R = Path(sys.argv[1]); VISTAS = sys.argv[2:] or ['celular', 'celular-p', 'pc', 'pc-p']; PIEZA = R / 'oficina-01'
medidas_ = PIEZA / 'medidas.js'; MEDIDAS = json.loads(medidas_.read_text().split('= ', 1)[1].rstrip(' ;\n')) if medidas_.exists() else {}


def oficina(cual):
    vista, principal = cual.split('-')[0], cual.endswith('-p'); f = Fotos(Path('partes') / cual, PIEZA / 'imagenes' / cual, vista); S, L, W, H, A = f.S, f.L, f.W, f.H, f.A
    pintados = ['tela', 'hoja', *([] if principal else ['bolsillo'])]; grises = {n: f.gris_de(n) for n in pintados}
    claro = 1 + (255 / GRIS - 1) * np.maximum.reduce(list(grises.values())); o = f.vineta(); terminar = lambda a: f.oscurecer(a[..., :3] * claro[..., None], o)
    co = A('cuarto'); imagen(terminar(f.con_la_sombra(co, A('sombra')))).save(S / 'cuarto.webp', quality=88, method=6)
    f.lo_que_cambia('argentina', A('argentina'), co, terminar, 5)
    for i in range(1, 6): f.lo_que_cambia(f'lata-{i}', A(f'lata-{i}'), co, terminar, 4)
    for n in pintados: f.mascara(n, grises[n])
    # el escudo de la laptop va encima, con la luz que le llega a la tapa
    calco = f.gris_de('calco') > .5; luz = float(np.clip(A('luz')[..., :3].mean(-1)[calco].mean() / GRIS, .55, 1.1))
    con = {n: f.contorno(f'borde-{n}') for n in ('bandera', 'pizarra', 'laptop', 'tablilla', 'album')}; con['lata'] = [f.contorno(f'borde-lata-{i}') for i in range(6)]
    zo = {n: f.caja(f'borde-{n}', a) for n, a in (('bandera', 5), ('pizarra', 4), ('laptop', 4), ('tablilla', 6), ('album', 8))}; zo['lata'] = f.caja('borde-lata-3', 9)
    x, y, ancho, alto = zo['bandera']; zo['bandera'] = [x, y + alto * .24, ancho, alto * .76]   # sin el cordón del que cuelga, que queda debajo de la fecha
    MEDIDAS[cual] = dict(foto=[W, H], compuesto=[f.X, f.Y, f.CW, f.CH], puntas={n: L[n] for n in L if n not in ('foto', 'compuesto')}, luzDeLaLaptop=round(luz, 3), parches=f.parches, zonas={n: f.en(q) for n, q in zo.items()}, contornos=con)
    print(cual, 'listo', luz)


for v in VISTAS: oficina(v)
escribir_medidas(medidas_, MEDIDAS)
