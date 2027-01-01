"""La puerta de la heladera y sus imanes: python3 heladera.py <carpeta imagenes> [preview]

Se mira de frente y sin perspectiva, así lo que la página pega encima cae justo. Un metro de Blender son 1000 puntos de la foto.
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'comun/taller'))
from taller import *
from PIL import Image

S = Path(sys.argv[1]); PREVIEW = 'preview' in sys.argv; S.mkdir(parents=True, exist_ok=True)
VISTAS = dict(celular=(1290, 2400), pc=(1920, 1080))
ESMALTE, CROMO, AZULEJO, JUNTA, MADERA = 0x8cc4b8, 0xd9dde0, 0xf3e6cc, 0x8f7c66, 0xa8683a


def preparar():
    s = limpiar(); s.render.image_settings.color_mode = 'RGBA'; return s


def camara_de_frente(w, h):
    c = camara((0, -5, 0), (0, 0, 0), 30); c.data.type = 'ORTHO'; c.data.ortho_scale = max(w, h) / 1000; return c


def azulejos(w, h, y=.16):
    """La pared de la cocina: azulejos con su junta y una guarda."""
    caja('junta', mat('junta', JUNTA, .9), 0, y + .05, 0, w + .4, .08, h + .4, 0)
    l = .145; a = mat('azulejo', AZULEJO, .16, coat=.5); g = mat('guarda', 0x2a7a72, .2, coat=.5); rs = np.random.RandomState(3)
    for i in range(-int(w / 2 / l) - 2, int(w / 2 / l) + 2):
        for j in range(-int(h / 2 / l) - 2, int(h / 2 / l) + 2):
            caja('az', g if j == 2 else a, i * l + l / 2, y + rs.uniform(-.001, .001), j * l + l / 2, l - .006, .03, l - .006, .008, 2)


def puerta(x, z, an, al, color, radio=.055):
    """Una hoja de la heladera, panzona, con su burlete."""
    caja('burlete', mat('burlete', 0x3a4443, .8), x, .05, z, an - .018, .05, al - .018, .01, 2)
    return caja('puerta', color, x, -.02, z, an, .11, al, radio, 10)


def manija(x, z0, z1, m):
    """Una manija de cromo, separada de la puerta en sus dos puntas."""
    for z in (z0 + .03, z1 - .03):
        cil('pie', m, (x, -.095, z), .017, .05, 'y', bisel=.004)
        cil('roseta', m, (x, -.078, z), .030, .008, 'y', bisel=.003)
    tubo('manija', [(x, -.13, z0 - .012), (x, -.132, z0 + .04), (x, -.142, (z0 + z1) / 2), (x, -.132, z1 - .04), (x, -.13, z1 + .012)], .022, m, n=24, suaviza=16)


def luces():
    mundo(.62, 0xfff3e0, 0x9a8470)
    area((-1.5, -2.2, 1.5), (0, 0, .1), 1.3, 48, 0xffe4c2); area((1.7, -1.8, -.4), (0, 0, -.3), 1.6, 16, 0xdceaff); area((.9, -1.2, 1.4), (.3, 0, .5), .5, 12, 0xfff6e6)


def mate_y_termo(x, z):
    """En el estante: el termo y el mate."""
    ac = mat('acero', 0x2f6d66, .3, .6); cr = mat('cromo-t', CROMO, .2, 1); cu = mat('calabaza', 0x6b3a1e, .55, coat=.2); ye = mat('yerba', 0x6f8f3a, 1, bump=('ruido', 220, .8, .004))
    cil('termo', ac, (x, -.02, z + .15), .062, .30, bisel=.02); cil('cuello', cr, (x, -.02, z + .318), .045, .04, bisel=.008); cil('tapa', ac, (x, -.02, z + .355), .052, .038, bisel=.012)
    tubo('asa', [(x - .05, -.02, z + .27), (x - .105, -.02, z + .25), (x - .11, -.02, z + .14), (x - .058, -.02, z + .09)], .012, ac)
    m = x + .15; cil('mate', cu, (m, -.04, z + .055), .045, .11, r2=.062, bisel=.02); cil('boca', cr, (m, -.04, z + .115), .064, .016, bisel=.005); cil('y', ye, (m, -.04, z + .122), .055, .006)
    tubo('bombilla', [(m + .01, -.04, z + .11), (m + .035, -.045, z + .19), (m + .075, -.05, z + .215)], .007, cr)


def planta(x, z):
    ba = mat('maceta', 0xc8623c, .8, bump=('ruido', 30, .2, .004)); ve = [mat(f'h{i}', c, .5, coat=.25) for i, c in enumerate((0x2f7d55, 0x4f9b4c, 0x74ad48))]; rs = np.random.RandomState(5)
    cil('m', ba, (x, -.02, z + .055), .055, .11, r2=.078, bisel=.008); cil('m2', ba, (x, -.02, z + .12), .085, .03, bisel=.008)
    for i in range(22):
        a = i * 2.4; L = rs.uniform(.10, .20); inc = rs.uniform(.2, 1.2); P = []
        for t in np.linspace(0, 1, 10):
            r = L * t * math.sin(inc * (.55 + .7 * t)); h = L * t * math.cos(inc * (.35 + .8 * t)); w = .026 * math.sin(pi * min(1, t * .93 + .07)) ** .8
            P.append([(x + r * math.cos(a) - q * w * math.sin(a), -.02 + r * math.sin(a) * .6 + q * w * math.cos(a), z + .13 + h) for q in (-1, 0, 1)])
        v, f, uv = rejilla(P); o = objeto('hoja', v, f, ve[rs.randint(3)], uv); mod(o, 'SOLIDIFY', thickness=.004)


def estante(x, z, an):
    m = mat('estante', MADERA, .45, coat=.25, bump=('onda', (1, 1, 30), .05, .002))
    caja('tabla', m, x, -.02, z - .018, an, .20, .036, .008, 3)
    for s in (-1, 1): caja('mensula', m, x + s * an * .36, .06, z - .07, .025, .10, .075, .006, 2)


def heladera(vista):
    preparar(); w, h = VISTAS[vista]; camara_de_frente(w, h); azulejos(w / 1000, h / 1000); luces()
    e = mat('esmalte', ESMALTE, .19, coat=.6, coatr=.06); cr = mat('cromo', CROMO, .16, 1)
    if vista == 'celular':
        an = 1.208; puerta(0, .93, an, .40, e); puerta(0, -.283, an, 2.0, e, .06)
        manija(.525, .78, 1.0, cr); manija(.525, .24, .64, cr)
    else:
        an = 1.24; puerta(0, .56, an, .34, e); puerta(0, -.232, an, 1.21, e, .06)
        manija(.545, .44, .62, cr); manija(.545, -.02, .33, cr)
        estante(-.79, -.06, .29); mate_y_termo(-.85, -.06); estante(.79, .10, .27); planta(.80, .10)
    s = bpy.context.scene; s.render.film_transparent = False
    k = .35 if PREVIEW else 1; sacar(str(S / f'heladera-{vista}.png'), round(w * k), round(h * k), 12 if PREVIEW else 40)
    if not PREVIEW:
        Image.open(S / f'heladera-{vista}.png').convert('RGB').save(S / f'heladera-{vista}.webp', quality=88, method=6); (S / f'heladera-{vista}.png').unlink()


# ---------- imanes ----------
def iman(nombre, armar):
    s = preparar(); c = camara((0, -2, 0), (0, 0, 0), 30); c.data.type = 'ORTHO'; c.data.ortho_scale = .24
    mundo(.7, 0xfff3e0, 0x9a8470); area((-.5, -.7, .6), (0, 0, 0), .4, 7, 0xffe6c8); area((.5, -.5, -.2), (0, 0, 0), .5, 2, 0xdceaff)
    armar(); s.render.film_transparent = True; sacar(str(S / f'iman-{nombre}.png'), 200, 200, 12 if PREVIEW else 48)
    Image.open(S / f'iman-{nombre}.png').save(S / f'iman-{nombre}.webp', quality=90, alpha_quality=95, method=6); (S / f'iman-{nombre}.png').unlink()


def boton(color):
    def armar():
        m = mat('iman', color, .15, coat=.7, coatr=.05); cil('d', m, (0, 0, 0), .095, .05, 'y', bisel=.022, seg=96)
        cil('c', mat('brillo', color, .1, coat=1), (0, -.027, 0), .052, .012, 'y', bisel=.005)
    return armar


def pelota_iman():
    m = mat('pelota', 0xff9a2e, .35, coat=.3); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=32, radius=.092); me = bpy.data.meshes.new('p'); bm.to_mesh(me); bm.free(); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); o = bpy.data.objects.new('p', me); bpy.context.scene.collection.objects.link(o); me.materials.append(m); o.scale = (1, .6, 1)
    t = mat('tinta', 0x2c2430, .6)
    for i in (-1, 0, 1):   # las tres estrellas impresas, grandes para que se lean de lejos
        v = [(i * .044, -.060, -.008)] + [(i * .044 + r * math.sin(k * pi / 5), -.060, -.008 + r * math.cos(k * pi / 5)) for k in range(10) for r in [.022 if k % 2 == 0 else .0095]]
        objeto('estrella', v, [(0, k + 1, (k + 1) % 10 + 1) for k in range(10)], t, suave=False)


def paleta_iman():
    g = vacio('g', (0, 0, 0), (0, math.radians(38), 0))
    cil('madera', mat('madera', 0xd9a86a, .45, coat=.2), (0, 0, .022), .068, .022, 'y', bisel=.004, padre=g)
    cil('goma', mat('goma', 0xc4261d, .42, coat=.15), (0, -.015, .022), .064, .012, 'y', bisel=.004, padre=g)
    caja('mango', mat('mango', 0x8a4f28, .4, coat=.3), 0, 0, -.072, .034, .026, .075, .010, 4, padre=g)
    caja('franja', mat('franja', 0x1f6d6a, .3, coat=.4), 0, -.001, -.075, .036, .028, .020, .004, 2, padre=g)


for v in [] if 'imanes' in sys.argv else VISTAS: heladera(v)
for n, f in dict(rojo=boton(0xc4332b), azul=boton(0x2d62b8), amarillo=boton(0xf0b323), verde=boton(0x2f8f57), pelota=pelota_iman, paleta=paleta_iman).items(): iman(n, f)
print('LISTO')
