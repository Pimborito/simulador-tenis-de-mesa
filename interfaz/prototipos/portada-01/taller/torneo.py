# La mesa grande: la de un gran torneo, azul e impecable, con vallas de colores y la tribuna llena. La gente son manchas de color, sin caras; nada lleva marcas ni nombres.
import cairocffi as C
from PIL import Image, ImageDraw, ImageFilter
from taller import *
from paleta import guardar_s, pelota, rgb
from reglamentaria import red, tablero

ROPA = (0xb23a42, 0xc79a45, 0xc9ccd6, 0x3284a0, 0x3652ab, 0x633f94, 0x34836c, 0xb87340, 0x22355e, 0xa35484); PIEL = (0xd9b196, 0xbd9072, 0x8f604a, 0x614236)


def _gente(ancho, alto, k, momento):
    """La tribuna vista de lejos y fuera de foco: ropa, caras apenas insinuadas, brazos en alto, alguna bandera y los pasillos. En el `momento` 1 están los mismos, pero movidos: la página pasa de una a otra."""
    e = 34; W, H = int(ancho * e), int(alto * e); im = Image.new('RGB', (W, H), '#14233f'); d = ImageDraw.Draw(im); rs = np.random.RandomState(5); mv = np.random.RandomState(9 + momento); u = e * k; paso = .62 * u
    col = lambda c, f: tuple(int(min(255, ((c >> s) & 255) * f)) for s in (16, 8, 0))
    for i, y in enumerate(np.arange(-u, H + u, paso)):
        d.rectangle((0, y + .35 * u, W, y + paso + .35 * u), fill=col(0x1b2f55, rs.uniform(.8, 1.1)))
        for x in np.arange(-u, W + u, .72 * u):
            if (x / u + i * .06) % 13 < 1.1: continue
            if rs.rand() < .06: continue
            x += rs.normal(0, .13) * u; q = y + rs.normal(0, .09) * u; f = rs.uniform(.75, 1.15); x += momento * mv.normal(0, .13) * u; q += momento * mv.normal(0, .16) * u; c, p = ROPA[rs.randint(len(ROPA))], PIEL[rs.randint(len(PIEL))]; a = rs.uniform(.3, .4) * u
            d.rounded_rectangle((x - a, q - .1 * u, x + a, q + .95 * u), .28 * u, fill=col(c, f)); d.ellipse((x - .17 * u, q - .48 * u, x + .17 * u, q - .08 * u), fill=col(p, f)); d.pieslice((x - .19 * u, q - .52 * u, x + .19 * u, q - .1 * u), 180, 360, fill=col((0x2a1c14, 0x5a3a20, 0x141414, 0x8a6a3a)[rs.randint(4)], 1))
            if mv.rand() < .16: [d.line((x + s * a * .8, q + .1 * u, x + s * a * mv.uniform(.9, 1.4), q - .75 * u), fill=col(p, f), width=int(.12 * u)) for s in ((-1, 1) if mv.rand() < .6 else (1,))]
            if rs.rand() < .022: d.rectangle((x - .8 * u, q - 1.0 * u, x + .8 * u, q - .35 * u), fill=col(ROPA[rs.randint(len(ROPA))], 1.25))
    im.filter(ImageFilter.GaussianBlur(.17 * u)).save('t-gente.png')


def tribuna(y, ancho, z0, alto, k, momento=0):
    _gente(ancho, alto, k, momento); v, f, uv = rejilla([[(x, y + (z - z0) * .5, z) for z in (z0, z0 + alto)] for x in (-ancho / 2, ancho / 2)]); objeto('tribuna', v, f, mat('gente', img=os.path.abspath('t-gente.png'), rug=1), uv)


def vallas(y, x1, z, alto, k):
    c = [mat(f'valla{i}', q, .55) for i, q in enumerate((0x1b4fa3, 0xc8382a, 0x17305f, 0x12828c))]; w = 3.4 * k; n = math.ceil(x1 / w)
    for i in range(-n, n + 1): caja('valla', c[i % len(c)], i * w, y, z + alto / 2, w - .08 * k, .12 * k, alto, .02 * k); caja('franja', c[(i + 2) % len(c)], i * w, y - .07 * k, z + alto * .2, w - .08 * k, .03 * k, alto * .14, 0)


def marcador(x, y, z, esc, giro):
    """El tanteador de paletas: dos números grandes y los sets."""
    s = C.ImageSurface(C.FORMAT_RGB24, 1200, 620); c = C.Context(s); c.set_source_rgb(*rgb('#14181f')); c.paint(); c.select_font_face('DejaVu Sans', C.FONT_SLANT_NORMAL, C.FONT_WEIGHT_BOLD)
    for x0, w, t, f, tam in ((40, 400, '10', '#d8402f', 300), (760, 400, '9', '#1b4fa3', 300), (460, 125, '3', '#f0ede2', 150), (615, 125, '3', '#f0ede2', 150)):
        c.set_source_rgb(*rgb(f)); h = 540 if w > 200 else 250; c.rectangle(x0, 40, w, h); c.fill(); c.set_font_size(tam); q = c.text_extents(t); c.set_source_rgb(*rgb('#ffffff' if w > 200 else '#14181f')); c.move_to(x0 + w / 2 - q[2] / 2 - q[0], 40 + h / 2 - q[3] / 2 - q[1]); c.show_text(t)
    guardar_s(s, 't-marcador.png'); g = vacio('marcador', (x, y, z), (-.22, 0, giro), esc); n = mat('marcador-n', 0x14181f, .4); caja('cuerpo', n, 0, .06, .55, 2.1, .1, 1.1, .03, padre=g); v, f, uv = rejilla([[(a, 0, b) for b in (.02, 1.08)] for a in (-1.03, 1.03)]); objeto('cara', v, f, mat('cara', img=os.path.abspath('t-marcador.png'), rug=.5), uv, padre=g); bpy.context.view_layer.update()
    return [tuple(g.matrix_world @ Vector(q)) for q in ((-1.03, -.004, 1.08), (1.03, -.004, 1.08), (-1.03, -.004, .02), (1.03, -.004, .02))]


def luces(e):
    mundo(.55, 0xf6f8ff, 0x9aa4b8); M, cel = e['mitad'], e['vista'] == 'celular'; [area((x, y, 11), (x * .5, y * .5, 0), 4, 620, 0xffffff) for x in (-6, 6) for y in (-5, 6)]; area((0, M - 1, 9), (0, M + 9, 0), 8, 620 if not cel else 260, 0xffffff)


def armar(e):
    W, M, k = e['ancho'], e['mitad'], e['k']; cel = e['vista'] == 'celular'; tablero(W, M, k, 0x1450a8); red(W, k, (0x14171c, .4, .3))
    piso = -4.8 * k; caja('piso', mat('piso', 0x9c2a38, .75), 0, 10, piso - .05, 80, 80, .1, 0)
    # las vallas a su altura de verdad, 70 cm: casi la del tablero, para que la mesa no parezca más alta de lo que es
    vallas(M + (1.2 if cel else 2.6), 9 if cel else 19, piso, 4.4 * k, .7 if cel else 1.7); tribuna(*((M + 2.4, 13, -1.4, 7, .5) if cel else (M + 4.6, 36, -3.4, 8, .85)), momento=e.get('momento', 0))
    caja('fondo', mat('fondo', 0x16294a, .9), 0, M + 16, 4, 80, .2, 40, 0)
    tanteador = marcador(*((1.2, 1.15, 0, .55, -.15) if cel else (3.5, 1.7, 0, 1.0, -.2))); pelota((-.3, 1.1, .11) if cel else (.9, 2.6, .14), .11 if cel else .14, rot=(.4, .3, .5))
    luces(e); return dict(marcador=tanteador)
