"""La pared de las fotos: las repisas, los marcos, los adornos y la chinche: python3 repisa.py <carpeta imagenes> [preview] [sueltas]

Se mira de frente y sin perspectiva, así lo que la página apoya encima cae justo. Un metro de Blender son 1000 puntos de la foto.
`ESTANTES` es el alto de cada repisa, de arriba (0) a abajo (1): la página apoya los cuadros ahí (`estilos/repisa.css`).
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'comun/taller'))
from taller import *
from PIL import Image

S = Path(sys.argv[1]); PREVIEW = 'preview' in sys.argv; S.mkdir(parents=True, exist_ok=True)
VISTAS = dict(celular=(1290, 2400), pc=(1920, 1080))
ESTANTES = dict(celular=[(.43, .04, .96), (.68, .04, .96)], pc=[(.52, .05, .62), (.90, .05, .62)])   # alto, desde, hasta
MARCO = (.40, .50, .036)   # ancho, alto y moldura


def preparar():
    s = limpiar(); s.render.image_settings.color_mode = 'RGBA'; return s


def camara_de_frente(w, h, z=0):
    c = camara((0, -5, z), (0, 0, z), 30); c.data.type = 'ORTHO'; c.data.ortho_scale = max(w, h) / 1000; return c


def luces():
    mundo(.6, 0xfff3e0, 0x9a8470)
    area((-1.5, -2.2, 1.5), (0, 0, .1), 1.3, 46, 0xffe4c2); area((1.7, -1.8, -.4), (0, 0, -.3), 1.6, 15, 0xdceaff); area((.9, -1.2, 1.4), (.3, 0, .5), .5, 12, 0xfff6e6)


def madera(nombre, color, rug=.45, coat=.25):
    return mat(nombre, color, rug, coat=coat, bump=('onda', (1, 1, 30), .05, .002))


def empapelado(w, h, y=.16):
    """El living: papel pintado a rayas, y abajo el zócalo de madera."""
    fondo = mat('pared', 0x93ae93, .95, bump=('ruido', 260, .25, .002)); raya = mat('raya', 0x87a488, .95, bump=('ruido', 260, .25, .002))
    caja('pared', fondo, 0, y + .05, 0, w + .4, .08, h + .4, 0)
    for i in range(-int(w / .32) - 1, int(w / .32) + 2):
        caja('r', raya, i * .16, y + .008, 0, .055, .004, h + .4, 0)
    base = -h / 2; alto = h * .055
    caja('zocalo', madera('zocalo', 0x6b3f22), 0, y - .03, base + alto / 2, w + .4, .05, alto, .006, 2)
    caja('moldura', madera('moldura', 0x8a5630), 0, y - .045, base + alto, w + .4, .07, .022, .008, 3)


def repisa(x, z, an, y=.16):
    """Una tabla apenas volcada hacia el que mira (se le ve la tapa, donde se apoyan los cuadros) con sus dos ménsulas."""
    m = madera('repisa', 0xa8683a)
    g = vacio('g', (x, y - .08, z), (math.radians(11), 0, 0))
    caja('tabla', m, 0, 0, -.022, an, .16, .044, .008, 3, padre=g)
    for s in (-1, 1):
        px = x + s * (an / 2 - .09)
        caja('brazo', m, px, y - .035, z - .085, .028, .07, .11, .006, 2); tubo('pie-de-amigo', [(px, y - .14, z - .045), (px, y - .06, z - .075), (px, y - .02, z - .135)], .012, m)


def planta(x, z, sem=5):
    ba = mat('maceta', 0xc8623c, .8, bump=('ruido', 30, .2, .004)); ve = [mat(f'h{i}', c, .5, coat=.25) for i, c in enumerate((0x2f7d55, 0x4f9b4c, 0x74ad48))]; rs = np.random.RandomState(sem)
    cil('m', ba, (x, -.02, z + .055), .055, .11, r2=.078, bisel=.008); cil('m2', ba, (x, -.02, z + .12), .085, .03, bisel=.008)
    for i in range(22):
        a = i * 2.4; L = rs.uniform(.10, .20); inc = rs.uniform(.2, 1.2); P = []
        for t in np.linspace(0, 1, 10):
            r = L * t * math.sin(inc * (.55 + .7 * t)); h = L * t * math.cos(inc * (.35 + .8 * t)); w = .026 * math.sin(pi * min(1, t * .93 + .07)) ** .8
            P.append([(x + r * math.cos(a) - q * w * math.sin(a), -.02 + r * math.sin(a) * .6 + q * w * math.cos(a), z + .13 + h) for q in (-1, 0, 1)])
        v, f, uv = rejilla(P); o = objeto('hoja', v, f, ve[rs.randint(3)], uv); mod(o, 'SOLIDIFY', thickness=.004)


def mate_y_termo(x, z):
    ac = mat('acero', 0x2f6d66, .3, .6); cr = mat('cromo-t', 0xd9dde0, .2, 1); cu = mat('calabaza', 0x6b3a1e, .55, coat=.2); ye = mat('yerba', 0x6f8f3a, 1, bump=('ruido', 220, .8, .004))
    cil('termo', ac, (x, -.02, z + .15), .062, .30, bisel=.02); cil('cuello', cr, (x, -.02, z + .318), .045, .04, bisel=.008); cil('tapa', ac, (x, -.02, z + .355), .052, .038, bisel=.012)
    tubo('asa', [(x - .05, -.02, z + .27), (x - .105, -.02, z + .25), (x - .11, -.02, z + .14), (x - .058, -.02, z + .09)], .012, ac)
    m = x + .15; cil('mate', cu, (m, -.04, z + .055), .045, .11, r2=.062, bisel=.02); cil('boca', cr, (m, -.04, z + .115), .064, .016, bisel=.005); cil('y', ye, (m, -.04, z + .122), .055, .006)
    tubo('bombilla', [(m + .01, -.04, z + .11), (m + .035, -.045, z + .19), (m + .075, -.05, z + .215)], .007, cr)


def libros(x, z):
    for i, (an, al, color) in enumerate(((.045, .25, 0x8a2438), (.036, .22, 0x2d62b8), (.052, .27, 0xd9a23c), (.034, .21, 0x2f7d55))):
        caja('libro', mat(f'tapa{i}', color, .5, coat=.2), x, -.02, z + al / 2, an, .15, al, .006, 2)
        caja('faja', mat(f'faja{i}', 0xf3e6cc, .6), x, -.097, z + al * .74, an * .8, .004, .022, 0)
        x += an + .004


def pared(vista):
    preparar(); w, h = VISTAS[vista]; camara_de_frente(w, h); empapelado(w / 1000, h / 1000); luces()
    en = lambda fx, fy: ((fx - .5) * w / 1000, (.5 - fy) * h / 1000)
    for fy, desde, hasta in ESTANTES[vista]:
        x0, z = en(desde, fy); x1, _ = en(hasta, fy); repisa((x0 + x1) / 2, z, x1 - x0)
    if vista == 'pc':   # lo de la casa, donde no van cuadros
        x, z = en(.86, .90); repisa(x, z, .40); mate_y_termo(x - .11, z); libros(x + .08, z)
    s = bpy.context.scene; s.render.film_transparent = False
    k = .35 if PREVIEW else 1; sacar(str(S / f'repisa-{vista}.png'), round(w * k), round(h * k), 12 if PREVIEW else 40)
    if not PREVIEW:
        Image.open(S / f'repisa-{vista}.png').convert('RGB').save(S / f'repisa-{vista}.webp', quality=88, method=6); (S / f'repisa-{vista}.png').unlink()


# ---------- lo que va suelto, con fondo transparente ----------
def suelta(nombre, armar, w, h, z=0):
    """Una pieza de frente, de w × h puntos; `z`: la altura que queda en el medio."""
    s = preparar(); camara_de_frente(w, h, z)
    mundo(.65, 0xfff3e0, 0x9a8470); area((-.6, -.9, .7), (0, 0, z), .5, 9, 0xffe6c8); area((.7, -.7, -.1), (0, 0, z), .6, 3, 0xdceaff)
    armar(); s.render.film_transparent = True; sacar(str(S / f'{nombre}.png'), w, h, 12 if PREVIEW else 48)
    Image.open(S / f'{nombre}.png').save(S / f'{nombre}.webp', quality=90, alpha_quality=95, method=6); (S / f'{nombre}.png').unlink()


def marco(moldura):
    """La moldura a inglete: el mismo perfil (hacia adentro, hacia el que mira) corrido por los cuatro lados."""
    def armar():
        an, al, g = MARCO; m = moldura()
        perfil = [(0, 0), (.001, .020), (.007, .028), (.015, .022), (.018, .021), (.024, .030), (.031, .024), (.034, .012), (g, .002)]
        esquinas = lambda d, h: [(-an / 2 + d, -h, al / 2 - d), (an / 2 - d, -h, al / 2 - d), (an / 2 - d, -h, -al / 2 + d), (-an / 2 + d, -h, -al / 2 + d)]
        for lado in range(4):
            v, f, uv = rejilla([[esquinas(d, h)[lado], esquinas(d, h)[(lado + 1) % 4]] for d, h in perfil]); objeto('lado', v, f, m, uv)
    return armar


MOLDURAS = dict(
    oro=lambda: mat('oro', 0xe0a840, .32, .85, bump=('ruido', 90, .25, .003)),
    madera=lambda: madera('nogal', 0x7a4a26, .4, .35),
    verde=lambda: mat('laca-verde', 0x1f6d6a, .3, coat=.5),
    bordo=lambda: mat('laca-bordo', 0x8a2438, .3, coat=.5),
)


def trofeo():
    """Una copa en su base: el adorno de la repisa cuando no hay ecografía."""
    oro = mat('copa', 0xe8b545, .22, 1); base = madera('base', 0x4a2b17, .35, .4)
    caja('base', base, 0, 0, .025, .13, .09, .05, .006, 3); caja('chapa', oro, 0, -.047, .025, .07, .004, .022, 0)
    perfil = [(.001, .05), (.045, .052), (.045, .062), (.016, .078), (.012, .11), (.022, .122), (.014, .134), (.036, .15), (.064, .185), (.074, .245), (.080, .252), (.070, .255), (.062, .238), (.052, .196), (.028, .168), (.001, .162)]
    v, f, uv = rejilla([[(r * math.cos(a), r * math.sin(a), z) for a in np.linspace(0, 2 * pi, 48, endpoint=False)] for r, z in perfil], cierra_v=True); objeto('copa', v, f, oro, uv)
    for s in (-1, 1): tubo('asa', [(s * .066, 0, .235), (s * .115, 0, .232), (s * .112, 0, .19), (s * .055, 0, .172)], .008, oro)


def chinche():
    m = mat('chinche', 0xc4332b, .18, coat=.7, coatr=.05)
    cil('ala', m, (0, 0, 0), .085, .02, 'y', bisel=.008, seg=96); cil('cuerpo', m, (0, -.035, 0), .045, .06, 'y', r2=.055, bisel=.008, seg=96); cil('tapa', m, (0, -.075, 0), .062, .028, 'y', bisel=.012, seg=96)


if 'sueltas' not in sys.argv:
    for v in VISTAS: pared(v)
for color, m in MOLDURAS.items(): suelta(f'marco-{color}', marco(m), 400, 500)
suelta('adorno-trofeo', trofeo, 300, 300, .15)
suelta('adorno-planta', lambda: planta(0, 0), 440, 440, .22)
suelta('chinche', chinche, 200, 200)
print('LISTO')
