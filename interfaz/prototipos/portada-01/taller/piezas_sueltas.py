# Las piezas que mueve la página: la pelota rodando, con la luz de cada mesa, y la luz de la ventana del comedor (el recuadro y las hojas).
# Uso: python3 piezas_sueltas.py. Deja s-pelota-comedor.png, s-pelota-club.png, s-ventana.png y s-hojas.png.
import importlib
import cairocffi as C
from PIL import Image, ImageFilter
from taller import *
from paleta import pelota
from portada import VISTAS


CUADROS, POR_FILA, LADO = 72, 12, 128


def suelta(mesa):
    """La pelota rodando una vuelta entera hacia la derecha, en una lámina de cuadros. La luz queda quieta y lo que gira es la pelota, así el dibujo da la vuelta."""
    limpiar(); e = dict(VISTAS['pc'], vista='pc'); importlib.import_module(mesa).luces(e); o = pelota((0, -.95, .14), .14, rot=(.4, .3, .5)); caja('piso', mat('p', 0x9a6a40 if mesa == 'comedor' else 0x2a7a56, .7), 0, 0, -.05, 9, 9, .1, 0).visible_camera = False
    camara((0, -8.8, 5.1), (0, -.95, .14), 2.1); quieta = o.rotation_euler.to_matrix(); lamina = Image.new('RGBA', (LADO * POR_FILA, LADO * (CUADROS // POR_FILA)))
    for i in range(CUADROS): o.rotation_euler = (Matrix.Rotation(2 * pi * i / CUADROS, 3, 'Y') @ quieta).to_euler(); sacar('s-cuadro.png', LADO, LADO, 32); lamina.paste(Image.open('s-cuadro.png').convert('RGBA'), (i % POR_FILA * LADO, i // POR_FILA * LADO))
    lamina.save(f's-pelota-{mesa}.png')


def lienzo(w, h): s = C.ImageSurface(C.FORMAT_ARGB32, w, h); return s, C.Context(s)
def a_imagen(s): h, w = s.get_height(), s.get_width(); return Image.fromarray(np.frombuffer(s.get_data(), np.uint8).reshape(h, w, 4)[..., [2, 1, 0, 3]].copy())


def ventana():
    """La luz de una ventana de seis vidrios, blanda en los bordes: es la máscara."""
    s, c = lienzo(900, 700)
    for i in range(3):
        for j in range(2): c.rectangle(90 + i * 250, 70 + j * 290, 222, 262)
    c.set_source_rgba(1, 1, 1, 1); c.fill(); a_imagen(s).filter(ImageFilter.GaussianBlur(13)).save('s-ventana.png')


def hojas():
    """Luz cálida con la sombra de unas ramas."""
    s, c = lienzo(1200, 1000); c.set_source_rgb(1, .86, .56); c.paint(); rs = np.random.RandomState(12); c.set_source_rgba(.16, .09, .03, .9)
    for x0, y0, a0, n in ((-40, 180, .25, 15), (1240, 60, 2.75, 16), (200, 1040, -1.2, 13), (1180, 760, 3.4, 12), (560, -40, 1.7, 11)):
        x, y, a = x0, y0, a0
        for i in range(n):
            q = 52; x2, y2 = x + q * math.cos(a), y + q * math.sin(a); c.set_line_width(max(3, 13 - i * .8)); c.move_to(x, y); c.line_to(x2, y2); c.stroke(); x, y = x2, y2; a += rs.uniform(-.2, .22)
            for l in (-1, 1): c.save(); c.translate(x, y); c.rotate(a + l * rs.uniform(.6, 1.1)); t = rs.uniform(70, 125); c.move_to(0, 0); c.curve_to(t * .3, -t * .34, t * .75, -t * .24, t, 0); c.curve_to(t * .75, t * .24, t * .3, t * .34, 0, 0); c.fill(); c.restore()
    a_imagen(s).filter(ImageFilter.GaussianBlur(9)).convert('RGB').save('s-hojas.png')


if __name__ == '__main__': suelta('comedor'); suelta('club'); ventana(); hojas()
