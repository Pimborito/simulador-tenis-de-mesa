"""Los íconos de Rankings, Clubes y Mis alumnos del escritorio de la laptop, con las piezas y la luz del álbum.
Uso, en una carpeta de trabajo con lo de comun/taller y album-01/taller: python3 iconos.py <carpeta imagenes> [lado] [muestras] [cuáles]"""
import sys
from PIL import Image
from piezas import *

LADO = 320; AIRE = .03; ROJO, TURQUESA, CREMA = 0xC9281C, 0x0E7A6E, 0xF7F5EE

def numero(g, texto, p, alto):
    bpy.ops.object.text_add(location=p, rotation=(pi / 2, 0, 0)); o = bpy.context.object; o.data.body = texto; o.data.size = alto; o.data.extrude = .02; o.data.bevel_depth = .006; o.data.align_x = 'CENTER'; o.data.align_y = 'CENTER'; o.data.shear = .15
    o.data.font = bpy.data.fonts.load('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', check_existing=True); o.data.materials.append(liso(CREMA, .4, .5)); o.parent = g

def rankings(g):
    """El podio con su estrella."""
    w = .66
    for x, h, c, n in ((-w, .74, TURQUESA, '2'), (0, 1.12, AMBAR, '1'), (w, .52, ROJO, '3')):
        caja('escalon', liso(0xE8940F if c == AMBAR else c, .32, .7), x, 0, -1 + h / 2, w - .012, .72, h, .05, padre=g); caja('piso', liso(CREMA, .45, .4), x, 0, -1 + h, w - .012, .74, .06, .02, padre=g); numero(g, n, (x, -.37, -1 + h / 2 - .01), .74 if n == '1' else .54)
    estrella(.44, metal('oro', .2), g, (0, -.02, .62), .14)

def clubes(g):
    """Un banderín colgado de su varilla."""
    A, B = .74, 1.0; N = 40; onda = lambda x, z: -.05 * math.sin(x * 3.4 + .5) * (B - z) / 1.6; bajo = lambda x: -.22 - .74 * (1 - abs(x) / A)
    def pano(x0, x1, z0, z1, m, y=0, piso=True):
        P = [[(x, onda(x, z) + y, z) for z in np.linspace(max(z0, bajo(x)) if piso else z0, z1, 24)] for x in np.linspace(x0, x1, N)]; v, f, uv = rejilla(P); o = objeto('pano', v, f, m, uv, padre=g); mod(o, 'SOLIDIFY', thickness=.03, offset=0); return o
    pano(-A, A, -2, .86, tela(ROJO)); pano(-A * 1.001, A * 1.001, .50, .64, tela(0xE8940F), -.022, False)
    for s in (-1, 1): tubo('ribete', [(s * A, onda(A * s, z), z) for z in np.linspace(.86, bajo(A), 12)] + [(s * A * t, onda(s * A * t, bajo(A * t)), bajo(A * t)) for t in np.linspace(.96, 0, 14)], .026, liso(0xE8940F, .5, .3), padre=g)
    estrella(.36, metal('oro', .2), g, (0, -.09, .06), .1); cil('varilla', madera(), (0, 0, .90), .075, 1.86, 'x', padre=g)
    for s in (-1, 1): bola((s * .96, 0, .90), .11, metal('oro', .25), g)

def alumnos(g):
    """Tres chicos del plantel, de busto, con la camiseta de cada color."""
    pelo = liso(0x4A2C1A, .6, .2); cara = liso(0xE8B08A, .55, .2)
    def busto(x, y, z, color, k):
        torno([(0, 0), (.50 * k, 0), (.47 * k, .30 * k), (.36 * k, .52 * k), (.16 * k, .62 * k), (0, .64 * k)], liso(color, .34, .7), g, (x, y, z))
        bola((x, y, z + .94 * k), .34 * k, cara, g); bola((x, y + .05 * k, z + 1.04 * k), .35 * k, pelo, g, (1.04, 1, .86))
    busto(-.62, .34, -.62, TURQUESA, .86); busto(.62, .34, -.62, AMBAR, .86); busto(0, -.22, -1, ROJO, 1.08)

GIRO = dict(rankings=.30, clubes=-.22, alumnos=0); INCLINA = dict(rankings=0, clubes=.07, alumnos=0)
if __name__ == '__main__':
    destino, lado, muestras = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 640, int(sys.argv[3]) if len(sys.argv) > 3 else 64
    for nombre in sys.argv[4:] or GIRO:
        limpiar(); mundo(.6, 0xFFF9EE, 0x8A7A70); area((-3, -4, 4.2), (0, 0, 0), 2.6, 560, 0xFFF0DC); area((4, -3, 1.2), (0, 0, 0), 2.2, 200, 0xE8F2FF); area((1.8, 3.4, 3.2), (0, 0, 0), 2.2, 380, 0xFFE0B8); area((-1.7, -9.5, 2.9), (0, 0, 0), 4.2, 560, 0xFFFAF0)
        g = vacio('g', rot=(0, INCLINA[nombre], GIRO[nombre])); globals()[nombre](g); camara((0, -7.4, 2.2), (0, 0, 0), 22); sacar(f'i-{nombre}.png', lado, lado, muestras)
        im = Image.open(f'i-{nombre}.png').convert('RGBA'); im = im.crop(im.getchannel('A').point(lambda a: 255 if a > 12 else 0).getbbox()); k = round(max(im.size) * (1 + 2 * AIRE))
        o = Image.new('RGBA', (k, k)); o.paste(im, ((k - im.width) // 2, (k - im.height) // 2)); o.resize((LADO, LADO), Image.LANCZOS).save(f'{destino}/icono-{nombre}.webp', quality=88, method=6)
