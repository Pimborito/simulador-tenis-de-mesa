# La camiseta doblada de los clubes nuevos: la tela gris con sus pliegues y, por patrón, el mapa de qué color va en cada lugar. La página los pinta como la del placard (`comun/identidad/camiseta.js`).
# Uso: python3 camisetas_para_armar.py <ancho de la foto de PC> <muestras>. Deja k-tela-<lugar>.png y k-patron-<patrón>-<lugar>.png, con los recuadros de camisetas.py.
import sys
from PIL import Image
import camisetas, doblada
from taller import *
from patrones import GRIS, PATRONES, solo_color

if __name__ == '__main__':
    w, muestras = int(sys.argv[1]), int(sys.argv[2])
    camisetas.tomar('tela', w, muestras, tela=('t-gris.png', int(GRIS[1:], 16)))
    for p in PATRONES: camisetas.tomar(f'patron-{p}', w, 16, tela=(f't-p-{p}.png', 0x0000ff), mapa=True)
