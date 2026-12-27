"""El ícono "Equipos" del escritorio y la mesa que encabeza el sitio de la Liga y la Copa, con las piezas y la luz del álbum.
Uso, en una carpeta de trabajo con lo de comun/taller y album-01/taller: python3 equipos.py icono|mesa <carpeta imagenes> [ancho] [muestras]"""
import sys
from PIL import Image
from piezas import *

LADO, AIRE = 320, .03
ANCHO, FORMA = 1800, 1800 / 440  # la mesa: el ancho y cuántas veces es más ancha que alta

def icono(archivo, lado, muestras):
    """Dos paletas cruzadas y su pelota. El escudo del club va encima, lo pone la página."""
    limpiar(); mundo(.6, 0xFFF9EE, 0x8A7A70); area((-3, -4, 4.2), (0, 0, 0), 2.6, 560, 0xFFF0DC); area((4, -3, 1.2), (0, 0, 0), 2.2, 200, 0xE8F2FF); area((1.8, 3.4, 3.2), (0, 0, 0), 2.2, 380, 0xFFE0B8); area((-1.7, -9.5, 2.9), (0, 0, 0), 4.2, 560, 0xFFFAF0)
    g = vacio('g', rot=(0, 0, .12)); negra = liso(0x1D2430, .36, .3)
    mini_paleta(g, (.16, .14, 0), 2.15, (0, .62, 0), goma=negra); mini_paleta(g, (-.16, -.08, 0), 2.15, (0, -.62, 0)); pelota((0, -.30, -.86), .2, g, (.3, .2, .4))
    camara((0, -7.4, 1.2), (0, 0, 0), 22); sacar('i-equipos.png', lado, lado, muestras)
    im = Image.open('i-equipos.png').convert('RGBA'); im = im.crop(im.getchannel('A').point(lambda a: 255 if a > 12 else 0).getbbox()); k = round(max(im.size) * (1 + 2 * AIRE))
    o = Image.new('RGBA', (k, k)); o.paste(im, ((k - im.width) // 2, (k - im.height) // 2)); o.resize((LADO, LADO), Image.LANCZOS).save(archivo, quality=88, method=6)

def mesa(archivo, ancho, muestras):
    """La mesa a ras: las paletas y las pelotas a la derecha, y a la izquierda lugar para el título."""
    limpiar(); mundo(.22, 0xCFE0F0, 0x1A2230); area((2.6, -.6, 2.6), (1, .6, 0), 1.6, 105, 0xFFE9CC); area((-2.4, 2.8, 1.7), (.2, .6, 0), 1.8, 46, 0x9CC4F0); area((3.2, 3.4, 1.4), (1, .5, 0), 1.2, 60, 0xFFD9A8)
    tablero = mat('tablero', 0x17405C, .42, coat=.12, coatr=.35, bump=('ruido', 240, .06, .002)); raya = mat('raya', 0xF4F1E6, .5)
    caja('tablero', tablero, 0, 2, -.02, 14, 7, .04, .004); caja('raya', raya, 0, 1.52, .0012, 14, .034, .0016, .0004)
    red = mat('red', 0x0E1A26, .8); caja('red', red, 0, 2.7, .16, 14, .012, .32, .003); caja('cinta', raya, 0, 2.7, .325, 14, .022, .035, .006)
    def acostada(p, giro, alto, z=0, goma=None, rot=0): return mini_paleta(None, (p[0], p[1], .0475 * alto + z), alto, (-pi / 2 + rot, 0, giro), goma)
    acostada((1.12, .34), .95, 1.0, goma=liso(0x1D2430, .36, .3)); acostada((.98, .78), -1.25, 1.0)
    for x, y in ((.52, .12), (1.55, .98), (.40, .95)): pelota((x, y, .0665), .066, rot=(x * 3, y * 2, x))
    camara((.30, -1.75, .74), (.30, .55, .03), 47); c = bpy.context.scene.camera.data; c.dof.use_dof = True; c.dof.focus_distance = 2.25; c.dof.aperture_fstop = 1.8
    bpy.context.scene.render.film_transparent = False; sacar('mesa-equipos.png', ancho, round(ancho / FORMA), muestras)
    Image.open('mesa-equipos.png').convert('RGB').save(archivo, quality=84, method=6)

if __name__ == '__main__':
    que, carpeta = sys.argv[1:3]; ancho = int(sys.argv[3]) if len(sys.argv) > 3 else (640 if que == 'icono' else ANCHO); muestras = int(sys.argv[4]) if len(sys.argv) > 4 else 64
    (icono if que == 'icono' else mesa)(f'{carpeta}/{"icono" if que == "icono" else "sitio"}-equipos.webp', ancho, muestras)
