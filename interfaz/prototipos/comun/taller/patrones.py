"""Las camisetas para armar: un render de la tela gris con sus pliegues y, por patrón, un mapa de qué color va en cada lugar (rojo: el principal; verde: el segundo; azul: el de los detalles).
La página pinta cada mapa con los colores elegidos y lo multiplica por la tela, así cualquier combinación sale con la misma calidad.
Uso: python3 patrones.py <alto> [patrón…]. Deja r-tela.png y r-patron-<patrón>.png."""
import io, os, sys, cairosvg, bpy
from PIL import Image
from clubes import ANCHO, ALTO, K, camino, mangas, punios, costados, espejo, rell, tra, px, RAGLAN, trama
from vestir import camiseta
from taller import limpiar, estudio, vacio, camara, sacar

UNO, DOS, TRES = '#f00', '#0f0', '#00f'; GRIS = '#bcbcbc'
def caja(x, y, w, h, c): return f'<rect x="{(x + .44) * K:.0f}" y="{(.02 + y) * K:.0f}" width="{w * K:.0f}" height="{h * K:.0f}" fill="{c}"/>'
def franja(puntos, c): return rell(camino('M', puntos[0], *sum((['L', p] for p in puntos[1:]), []), 'Z'), c)
def quebrada(puntos, c, w): return f'<path d="M{"L".join(px(*p) for p in puntos)}" fill="none" stroke="{c}" stroke-width="{w * K:.0f}" stroke-linejoin="miter" stroke-miterlimit="9"/>'
CUERPO = mangas(UNO)  # tapa lo que el dibujo del cuerpo deja sobre las mangas
UVE = lambda y: [(-.3, -y + .15), (0, -y), (.3, -y + .15)]
RAYO = [(-.30, -.52), (-.05, -.40), (-.09, -.50), (.30, -.27)]
PATRONES = dict(
    lisa='',
    bastones=''.join(caja(x - .03, -.1, .06, 1, DOS) for x in (-.24, -.12, 0, .12, .24)) + CUERPO,
    finas=''.join(caja(x * .05 - .004, -.1, .008, 1, TRES) for x in range(-6, 7)) + CUERPO,
    aros=''.join(caja(-.44, y, .88, .062, DOS) for y in (.09, .215, .34, .465, .59, .715)) + CUERPO,
    banda=franja([(-.3, -.60), (.3, -.24), (.3, -.40), (-.3, -.76)], DOS) + quebrada([(-.3, -.60), (.3, -.24)], TRES, .008) + quebrada([(-.3, -.76), (.3, -.40)], TRES, .008) + CUERPO,
    faja=caja(-.3, .25, .6, .125, DOS) + caja(-.3, .243, .6, .009, TRES) + caja(-.3, .373, .6, .009, TRES) + CUERPO,
    mitades=caja(0, -.1, .5, 1, DOS) + rell(camino('M', (.225, .03), 'L', (.215, -.17), 'L', (.262, -.27), 'L', (.36, -.36), 'L', (.5, -.2), 'L', (.4, .03), 'Z'), DOS),
    cuartos=caja(0, -.1, .5, .47, DOS) + caja(-.5, .37, .5, .5, DOS) + rell(camino('M', (.225, .03), 'L', (.215, -.17), 'L', (.262, -.27), 'L', (.36, -.36), 'L', (.5, -.2), 'L', (.4, .03), 'Z'), DOS),
    uve=quebrada(UVE(.42), DOS, .062) + quebrada(UVE(.485), TRES, .012) + CUERPO,
    mangas=mangas(DOS, RAGLAN, TRES, .006),
    costados=costados(DOS, TRES, .006),
    rayo=quebrada(RAYO, TRES, .092) + quebrada(RAYO, DOS, .072) + CUERPO,
)
def dibujar(nombre, cuerpo): Image.open(io.BytesIO(cairosvg.svg2png(bytestring=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {ANCHO} {ALTO}">{cuerpo}</svg>'.encode(), output_width=ANCHO))).convert('RGB').save(nombre)
def solo_color(m):
    """El material deja de recibir luz: sale el color del mapa tal cual."""
    n, l = m.node_tree.nodes, m.node_tree.links; e = n.new('ShaderNodeEmission'); im = next((x for x in n if x.type == 'TEX_IMAGE'), None)
    e.inputs[0].default_value = (0, 0, 1, 1) if m.name.startswith('remate') else (0, 0, 0, 1)
    if im: im.image.colorspace_settings.name = 'Non-Color'; l.new(im.outputs[0], e.inputs[0])
    l.new(e.outputs[0], next(x for x in n if x.type == 'OUTPUT_MATERIAL').inputs[0])
def fotografiar(frente, espalda, remate, archivo, alto, muestras, mapa=False):
    limpiar(); s = bpy.context.scene; s.render.use_simplify = True; s.render.simplify_subdivision_render = 1; estudio(.5, 1.15); g = vacio('g', (0, 0, .31), (0, 0, .14)); camiseta('tela-e.npz', frente, espalda, remate, g); camara((0, -3.2, .05), (0, 0, -.02), 17.5)
    if mapa:
        s.view_settings.view_transform = 'Raw'; s.cycles.use_denoising = False
        for m in bpy.data.materials: solo_color(m)
    sacar(archivo, alto, alto, muestras)
if __name__ == '__main__':
    alto = int(sys.argv[1])
    if not sys.argv[2:]:
        dibujar('t-gris.png', f'<rect width="{ANCHO}" height="{ALTO}" fill="{GRIS}"/>' + trama('#c6c6c6', '#aeaeae')); fotografiar('t-gris.png', 't-gris.png', int(GRIS[1:], 16), 'r-tela.png', alto, 64)
    for p in sys.argv[2:] or PATRONES:
        dibujar(f't-p-{p}.png', f'<rect width="{ANCHO}" height="{ALTO}" fill="{UNO}"/>' + PATRONES[p] + punios(TRES)); fotografiar(f't-p-{p}.png', f't-p-{p}.png', 0x0000ff, f'r-patron-{p}.png', alto, 24, True)
