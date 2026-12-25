"""La puerta del botón para volver a la habitación.
Uso, en una carpeta de trabajo con lo de placard-01/taller y album-01/taller: python3 puerta.py <dónde guardar puerta.webp>"""
import sys
from PIL import Image
from piezas import *

def puerta(g):
    """La puerta de la habitación entreabierta, con luz adentro y un banderín colgado."""
    m = madera(); marco = liso(0xF3E6C4, .5, .4)
    for s in (-1, 1): caja('jamba', marco, s * .66, .06, 0, .16, .30, 2.02, .03, padre=g)
    caja('dintel', marco, 0, .06, 1.0, 1.52, .32, .18, .03, padre=g); caja('umbral', m, 0, .02, -1.0, 1.5, .46, .08, .02, padre=g)
    luz = m_('luz', 0xFFD27A, .9, Emission_Color=(1, .62, .2, 1), Emission_Strength=1.5); caja('adentro', luz, 0, .19, -.02, 1.18, .02, 1.92, .002, padre=g)
    h = vacio('hoja', (-.58, -.06, 0), (0, 0, -.62), padre=g); c = liso(0x5E0A26, .38, .7)
    caja('hoja', c, .57, 0, -.02, 1.12, .10, 1.88, .03, padre=h)
    for z, a in ((.46, .62), (-.44, .82)): caja('panel', liso(0x741033, .38, .7), .57, -.055, z, .80, .04, a, .025, padre=h)
    bola((1.0, -.12, -.06), .085, metal('oro', .2), h); cil('eje', metal('oro', .25), (1.0, -.07, -.06), .035, .1, 'y', padre=h)
    placa([(.33, .82), (.81, .82), (.57, .28)], .03, liso(0xE8940F, .5, .3), h, (0, -.10, 0), bisel=.006); estrella(.11, metal('oro', .2), h, (.57, -.125, .66), .04)
limpiar(); mundo(.6, 0xFFF9EE, 0x8A7A70); area((-3, -4, 4.2), (0, 0, 0), 2.6, 560, 0xFFF0DC); area((4, -3, 1.2), (0, 0, 0), 2.2, 220, 0xE8F2FF); area((-1.7, -9.5, 2.9), (0, 0, 0), 4.2, 560, 0xFFFAF0)
g = vacio('g', rot=(0, 0, .28)); puerta(g); camara((0, -7.4, 1.6), (0, 0, 0), 22); sacar('i-puerta.png', 640, 640, 48)
im = Image.open('i-puerta.png').convert('RGBA'); im = im.crop(im.getchannel('A').point(lambda a: 255 if a > 12 else 0).getbbox()); im.thumbnail((240, 240), Image.LANCZOS); im.save(sys.argv[1], quality=90, method=6)
