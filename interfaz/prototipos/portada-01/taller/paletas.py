# Las paletas de la portada: la vieja del comedor, la normal (la del jugador) y la nueva del gran torneo.
from taller import *
from paleta import an, gr, paleta
from PIL import Image, ImageDraw, ImageFilter


def _goma_vieja():
    """La goma de la paleta del jugador gastada: el medio lustroso y claro, roces, y el borde comido, con la esponja a la vista."""
    im = Image.open('t-goma.png').convert('RGB'); w, h = im.size; e = w / 1600; rs = np.random.RandomState(8); cx, cy, r = 800 * e, 826 * e, 742 * e
    im = Image.blend(im, Image.new('RGB', im.size, '#5e1713'), .42)
    claro = Image.new('L', im.size); d = ImageDraw.Draw(claro); d.ellipse((cx - 430 * e, cy - 470 * e, cx + 430 * e, cy + 390 * e), fill=95); im.paste(Image.new('RGB', im.size, '#b5604c'), mask=claro.filter(ImageFilter.GaussianBlur(130 * e)))
    d = ImageDraw.Draw(im, 'RGBA')
    for _ in range(60): x, y, t = rs.normal(cx, 300 * e), rs.normal(cy, 300 * e), rs.uniform(0, 6.28); q = rs.uniform(30, 150) * e; d.line((x, y, x + q * math.cos(t), y + q * math.sin(t)), fill=(225, 170, 150, int(rs.uniform(30, 90))), width=int(rs.uniform(2, 7) * e))
    for t0, largo, hondo in ((-2.5, .34, 74), (-1.1, .2, 52), (.15, .42, 88), (2.2, .24, 60), (-1.75, .1, 40), (.95, .12, 46)):
        P = [(cx + (r + 60 * e) * math.cos(t), cy + (r + 60 * e) * math.sin(t)) for t in np.linspace(t0, t0 + largo, 16)]; I = [(cx + (r - hondo * e * math.sin(pi * k) ** .6 * rs.uniform(.7, 1)) * math.cos(t), cy + (r - hondo * e * math.sin(pi * k) ** .6 * rs.uniform(.7, 1)) * math.sin(t)) for k, t in zip(np.linspace(0, 1, 16), np.linspace(t0, t0 + largo, 16))]
        d.polygon(P + I[::-1], fill='#e2a24c'); d.line(I, fill='#4a120f', width=int(9 * e))
    im.save('t-goma-vieja.png')


def _cinta(g):
    """El mango envuelto con cinta de tela, en vueltas que se pisan."""
    m = mat('cinta-mango', 0xe9e0c8, .95, bump=('ruido', 90, .5, .002)); n = 9
    for i in range(n):
        z0 = .055 + i * .03; P = []
        for a in np.linspace(0, 2 * pi, 49):
            fila = []
            for z in np.linspace(z0, z0 + .036, 6): t = (z - z0) / .036; e = .0035 + .0022 * (1 - t); q = z + .016 * a / (2 * pi); fila.append(((float(an(min(.43, q))) + e) * math.copysign(abs(math.cos(a)) ** .62, math.cos(a)), (float(gr(min(.43, q))) + e) * math.copysign(abs(math.sin(a)) ** .62, math.sin(a)), q))
            P.append(fila)
        v, f, uv = rejilla(P); mod(objeto('vuelta', v, f, m, uv, padre=g), 'SOLIDIFY', thickness=.0016)


def acostada(estado, x, y, giro, esc):
    """Una paleta sobre la mesa: `vieja`, `normal` o `nueva` (goma brillante y mango azul)."""
    g = paleta(vacio('pal', (x, y, .047 * esc), (-pi / 2, 0, giro), esc))
    if estado == 'normal': return
    if estado == 'vieja': _goma_vieja()
    for m in {m for o in g.children_recursive if o.type == 'MESH' for m in o.data.materials}:
        n = m.node_tree.nodes; b = [q for q in n if q.type == 'BSDF_PRINCIPLED'][0]; im = [q for q in n if q.type == 'TEX_IMAGE']; clase = m.name.split('.')[0]
        if not im: continue
        if estado == 'vieja' and clase == 'goma': im[0].image = bpy.data.images.load(os.path.abspath('t-goma-vieja.png'), check_existing=True); b.inputs['Coat Weight'].default_value = 0; b.inputs['Roughness'].default_value = .62; continue
        h = n.new('ShaderNodeHueSaturation'); m.node_tree.links.new(im[0].outputs[0], h.inputs['Color']); m.node_tree.links.new(h.outputs[0], b.inputs['Base Color'])
        if estado == 'vieja': h.inputs['Value'].default_value = .6; b.inputs['Coat Weight'].default_value = 0
        elif clase == 'goma': h.inputs['Value'].default_value = 1.12; b.inputs['Coat Weight'].default_value = .9; b.inputs['Coat Roughness'].default_value = .08
        elif clase.startswith('mango'): m.node_tree.links.remove(h.outputs[0].links[0]); b.inputs['Base Color'].default_value = lin({'mango': 0x1b2c5e, 'mango2': 0xe8ecf2}[clase])
    if estado == 'vieja': _cinta(g)
