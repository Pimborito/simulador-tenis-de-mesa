# La mesa de tenis de mesa de verdad y su red: la usan el club (gastada) y el gran torneo (impecable).
from taller import *
from PIL import Image


def _pano():
    """El tejido de la red, con transparencia."""
    if not os.path.exists('t-red.png'):
        a = np.zeros((128, 128, 4), np.uint8); a[..., :3] = (22, 30, 34); a[:26, :, 3] = 255; a[:, :26, 3] = 255; Image.fromarray(a).save('t-red.png')
    m = mat('pano', img=os.path.abspath('t-red.png'), rug=.9); n = m.node_tree.nodes; im = [x for x in n if x.type == 'TEX_IMAGE'][0]; b = [x for x in n if x.type == 'BSDF_PRINCIPLED'][0]
    m.node_tree.links.new(im.outputs['Alpha'], b.inputs['Alpha']); return m


def tablero(W, M, k, color, gastada=0):
    """El tablero con sus líneas. `gastada`, de 0 a 1: manchas mates, roces y el canto golpeado."""
    m = mat('tablero', color, .5 + .2 * gastada, coat=.12 * (1 - gastada), coatr=.35); n = m.node_tree.nodes; l = m.node_tree.links; b = [x for x in n if x.type == 'BSDF_PRINCIPLED'][0]
    if gastada:
        co = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.55, .35, 1); z = n.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value = 1.4; z.inputs['Detail'].default_value = 7; z.inputs['Roughness'].default_value = .68; r = n.new('ShaderNodeValToRGB')
        l.new(co.outputs['Object'], mp.inputs[0]); l.new(mp.outputs[0], z.inputs[0]); l.new(z.outputs[0], r.inputs[0]); cr = r.color_ramp; base = lin(color); cr.elements[0].position = .32; cr.elements[0].color = tuple(c * .62 for c in base[:3]) + (1,); cr.elements[1].position = .7; cr.elements[1].color = tuple(min(1, c * 1.25 + .025) for c in base[:3]) + (1,); l.new(r.outputs[0], b.inputs['Base Color'])
    for s in (-1, 1): caja('tablero', m, 0, s * (M / 2 + .008), -.1, W, M - .016, .2, .02)
    bl = mat('linea', 0xf4f5f0 if not gastada else 0xe4e4d6, .6); an = .13 * max(k, .6)
    caja('linea', bl, 0, 0, .001, an * .55, 2 * M - .03, .006, 0)
    for s in (-1, 1): caja('linea', bl, s * (W / 2 - an / 2 - .012), 0, .001, an, 2 * M - .03, .006, 0); caja('linea', bl, 0, s * (M - an / 2 - .012), .002, W - .03, an, .006, 0)
    fi = mat('faldon', 0x20262c, .5); [caja('faldon', fi, s * (W / 2 - .12), 0, -.32, .1, 2 * M - .3, .26, .01) for s in (-1, 1)]; [caja('faldon', fi, 0, s * (M - .15), -.32, W - .3, .1, .26, .01) for s in (-1, 1)]


def red(W, k, metal, floja=0):
    """La red, con sus soportes. `floja`: cuánto cae en el medio."""
    h = .96 * k if k > .6 else .56; x1 = W / 2 + .42 * k; caida = lambda x: h - floja * h * (1 - (x / x1) ** 2); X = np.linspace(-x1, x1, 61); nx, nz = 2 * x1 / (h / 11), 11
    v, f, uv = rejilla([[(x, .012 * math.sin(x * 5), z * caida(x)) for z in (0.02, .33, .66, .97)] for x in X]); uv = np.c_[uv[:, 0] * nx, uv[:, 1] * nz]; objeto('pano', v, f, _pano(), uv)
    for y in (-.012, .012): v, f, uv = rejilla([[(x, y + .012 * math.sin(x * 5), caida(x) - z) for z in (.13 * h, 0)] for x in X]); objeto('banda', v, f, mat('banda', 0xf6f5ef, .8), uv)
    m = mat('soporte', *metal)
    for s in (-1, 1): cil('poste', m, (s * (x1 + .03 * k), 0, h / 2 - .1 * k), .06 * k, h + .3 * k, bisel=.015 * k); caja('brazo', m, s * (W / 2 + .14 * k), 0, -.02, .72 * k, .2 * k, .1 * k, .03 * k); caja('prensa', m, s * (W / 2 + .02 * k), 0, -.3 * k, .3 * k, .26 * k, .4 * k, .04 * k); cil('perilla', m, (s * (W / 2 - .1 * k), 0, -.6 * k), .1 * k, .16 * k)
