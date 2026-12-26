"""Las dos postales de la mudanza, dibujadas por código como los afiches planos de la laptop: python3 postales.py [carpeta de salida]
Mirandela, con el puente viejo sobre el río; y el barrio de siempre, con los jacarandás en flor."""
import sys, random, math
from pathlib import Path
from PIL import Image
import numpy as np
from playwright.sync_api import sync_playwright

SALIDA = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).parent.parent / 'imagenes'); W, H = 1200, 800
azar = random.Random(5)

def rayos(x, y, n, uno, dos, r=1500):
    s = f'<rect width="{W}" height="{H}" fill="{uno}"/>'
    for i in range(0, n, 2):
        a, b = (2 * math.pi * k / n for k in (i, i + 1)); s += f'<path d="M{x} {y}L{x + r * math.cos(a):.0f} {y + r * math.sin(a):.0f}L{x + r * math.cos(b):.0f} {y + r * math.sin(b):.0f}Z" fill="{dos}"/>'
    return s

def casa(x, base, w, h, pared, techo, ventanas=2, alto_techo=None):
    t = alto_techo or w * .34; s = f'<path d="M{x} {base}V{base - h}H{x + w}V{base}Z" fill="{pared}"/><path d="M{x + w * .72} {base}V{base - h}H{x + w}V{base}Z" fill="#00000018"/><path d="M{x - 6} {base - h}L{x + w * .5} {base - h - t}L{x + w + 6} {base - h}Z" fill="{techo}"/>'
    paso = w / (ventanas + 1)
    for fila in range(max(1, int(h // 46))):
        for i in range(ventanas): s += f'<path d="M{x + paso * (i + 1) - 6} {base - h + 16 + fila * 42}h12v18h-12z" fill="#2c4a63"/>'
    return s

def mirandela():
    s = rayos(880, 330, 40, '#f8d58a', '#fbe3ad') + '<circle cx="880" cy="330" r="128" fill="#fdf1cf"/><circle cx="880" cy="330" r="96" fill="#f08a3c"/>'
    s += '<path d="M0 430C160 330 300 340 430 400S700 300 860 380S1090 340 1200 380V640H0Z" fill="#8b6aa6"/><path d="M0 480C200 410 380 470 560 440S900 410 1200 450V660H0Z" fill="#5d7f8f"/>'
    # el pueblo sobre la loma, con el palacio arriba
    s += '<path d="M0 560C120 480 300 440 480 455S760 520 900 540S1120 540 1200 530V660H0Z" fill="#3f7d55"/>'
    paredes, techos = ['#fff3dc', '#f6e2bd', '#fbeacb', '#efd3a4'], ['#c8502e', '#b8432a', '#d6653a']
    for x, base, w, h in [(40, 575, 70, 62), (104, 556, 62, 74), (164, 540, 74, 60), (560, 510, 68, 64), (622, 530, 60, 74), (680, 545, 76, 58), (752, 560, 62, 66), (812, 566, 74, 54), (226, 528, 58, 66), (505, 500, 60, 62)]: s += casa(x, base, w, h, azar.choice(paredes), azar.choice(techos))
    s += '<path d="M286 520V372H500V520Z" fill="#fff6e3"/><path d="M430 520V372H500V520Z" fill="#0000001a"/><path d="M340 372V336H446V372Z" fill="#fff6e3"/><path d="M332 338L393 300L454 338Z" fill="#c8502e"/><path d="M280 374H506V384H280Z" fill="#b98a4a"/>'
    for f in (400, 446):
        for i in range(6): s += f'<path d="M{302 + i * 33} {f}h16v24h-16z" fill="#2c4a63"/>'
    s += '<path d="M380 520v-30a13 13 0 0 1 26 0v30z" fill="#6b3b22"/><path d="M286 372l12-22 12 22zM476 372l12-22 12 22z" fill="#fff6e3"/>'
    for x, y, r in [(20, 560, 34), (545, 520, 24), (900, 560, 38), (950, 552, 46), (1010, 562, 36), (1090, 556, 48), (1160, 560, 40), (262, 545, 22)]: s += f'<path d="M{x - 4} {y}h8v34h-8z" fill="#5b3a22"/><circle cx="{x}" cy="{y - 6}" r="{r}" fill="#2f6a47"/><circle cx="{x + r * .3}" cy="{y - r * .4}" r="{r * .55}" fill="#3f8557"/>'
    # el río y el puente de arcos, cada uno de su tamaño
    s += '<path d="M0 590H1200V800H0Z" fill="#1f7f94"/><path d="M0 590H1200V612H0Z" fill="#17687c"/>'
    arcos = [(30, 92), (142, 70), (230, 100), (350, 78), (448, 108), (576, 84), (680, 112), (812, 80), (912, 100), (1032, 74), (1124, 90)]
    tapa = lambda x: 572 - 26 * math.sin(math.pi * x / W)
    arriba = ' '.join(f'L{x} {tapa(x):.1f}' for x in range(0, 1201, 40)); huecos = ''
    for x, w in arcos: huecos += f'M{x} 720V{640}A{w / 2} {w * .52:.0f} 0 0 1 {x + w} 640V720Z'
    s += f'<path d="M0 720{arriba}L1200 720Z{huecos}" fill="#d9b98a" fill-rule="evenodd"/>'
    for x, w in arcos:
        s += f'<path d="M{x} 640A{w / 2} {w * .52:.0f} 0 0 1 {x + w} 640" fill="none" stroke="#b08a58" stroke-width="9"/><path d="M{x} 720V640A{w / 2} {w * .52:.0f} 0 0 1 {x + w * .3:.0f} {640 - w * .44:.0f}L{x + w * .3:.0f} 720Z" fill="#7d5f3a" opacity=".55"/>'
        s += f'<path d="M{x + w} 722l12 -56l12 56z" fill="#c6a372"/>'
    s += ''.join(f'<path d="M{x} {tapa(x) - 14:.1f}h26v16h-26z" fill="#e8cda2"/>' for x in range(4, 1200, 32)) + '<path d="M0 720H1200V734H0Z" fill="#14586a"/>'
    for _ in range(46): x, y = azar.randint(-40, 1180), azar.randint(742, 794); l = azar.randint(30, 130); s += f'<path d="M{x} {y}h{l}" stroke="{azar.choice(["#5fb7c2", "#2c94a7", "#f3b35f"])}" stroke-width="4" stroke-linecap="round" opacity=".7"/>'
    return s

def barrio():
    s = rayos(300, 300, 40, '#8fd0ef', '#a9dcf4') + '<circle cx="300" cy="300" r="118" fill="#fff3c9"/><circle cx="300" cy="300" r="88" fill="#ffc94d"/>'
    for x, y, e in [(760, 130, 1), (1010, 210, .8), (120, 120, .6)]: s += f'<g transform="translate({x} {y}) scale({e})" fill="#fff"><circle r="40"/><circle cx="48" cy="8" r="32"/><circle cx="-46" cy="10" r="28"/><path d="M-70 10H78A18 18 0 0 1 78 40H-60A18 18 0 0 1 -70 10Z"/></g>'
    s += '<path d="M0 470C240 430 460 450 640 440S1000 430 1200 450V640H0Z" fill="#6fae7c"/>'
    def frente(x, w, h, color, puerta, reja=True, cartel=None):
        b = 660; t = f'<path d="M{x} {b}V{b - h}H{x + w}V{b}Z" fill="{color}"/><path d="M{x - 5} {b - h - 16}H{x + w + 5}V{b - h + 6}H{x - 5}Z" fill="#fff6e3"/><path d="M{x} {b - 34}H{x + w}V{b}H{x}Z" fill="#00000022"/>'
        t += f'<path d="M{x + w * .12:.0f} {b}V{b - 128}H{x + w * .12 + 62:.0f}V{b}Z" fill="{puerta}"/><path d="M{x + w * .12 + 8:.0f} {b - 118}h46v34h-46z" fill="#ffe7a8"/><circle cx="{x + w * .12 + 52:.0f}" cy="{b - 60}" r="4" fill="#ffd98a"/>'
        vx = x + w * .5; t += f'<path d="M{vx - 6:.0f} {b - 134}h{w * .36 + 12:.0f}v84h-{w * .36 + 12:.0f}z" fill="#fff6e3"/><path d="M{vx:.0f} {b - 128}h{w * .36:.0f}v72h-{w * .36:.0f}z" fill="#2c4a63"/><path d="M{vx:.0f} {b - 128}h{w * .36:.0f}l-{w * .2:.0f} 72h-{w * .16:.0f}z" fill="#ffffff22"/>'
        if reja: t += ''.join(f'<path d="M{vx + k * w * .06:.0f} {b - 128}v72" stroke="#1d2a33" stroke-width="3"/>' for k in range(1, 6))
        return t
    s += frente(-30, 256, 210, '#e88a5a', '#2f5d50') + frente(224, 236, 176, '#f3cf73', '#7a1532') + frente(458, 276, 232, '#7fb7b0', '#8a4b24', False) + frente(732, 226, 182, '#e6a4a0', '#24506b') + frente(956, 270, 214, '#d9c48c', '#6b2f2a')
    # la bandera en el balcón del medio
    s += '<path d="M612 452h96v66h-96z" fill="#fff"/><path d="M612 452h96v22h-96zM612 496h96v22h-96z" fill="#7cc0ea"/><circle cx="660" cy="485" r="8" fill="#f2b01e"/>'
    s += '<path d="M0 660H1200V704H0Z" fill="#d8cdb8"/><path d="M0 700H1200V712H0Z" fill="#b5a88f"/><path d="M0 712H1200V800H0Z" fill="#5b6570"/>' + ''.join(f'<path d="M{x} 752h70v8h-70z" fill="#f4e6b8"/>' for x in range(20, 1200, 130))
    s += ''.join(f'<path d="M{x} 660v44" stroke="#c4b79d" stroke-width="3"/>' for x in range(60, 1200, 90))
    def jacaranda(x, e):
        t = f'<g transform="translate({x} 690) scale({e})"><path d="M-12 0C-10-60-8-110-14-170L-60-240L-48-246L-4-190L2-260H14L12-186L62-242L72-234L18-160C12-100 14-50 16 0Z" fill="#5b3a2a"/>'
        copas = [(-90, -260, 62), (-40, -310, 72), (34, -322, 76), (96, -270, 64), (0, -250, 66), (-120, -226, 40), (128, -232, 42)]
        for c, colores in ((copas, '#7b52b0'), ([(a - 8, b - 16, r * .72) for a, b, r in copas], '#9a73cf'), ([(a - 16, b - 28, r * .36) for a, b, r in copas], '#bda0e6')): t += ''.join(f'<circle cx="{a}" cy="{b}" r="{r}" fill="{colores}"/>' for a, b, r in c)
        return t + '</g>'
    s += jacaranda(214, 1.05) + jacaranda(958, 1.2)
    for _ in range(90): x = azar.choice([214, 958]) + azar.gauss(0, 120); s += f'<ellipse cx="{x:.0f}" cy="{azar.randint(668, 730)}" rx="7" ry="3.500" fill="{azar.choice(["#9a73cf", "#7b52b0", "#bda0e6"])}"/>'
    return s

def con_grano(ruta):
    a = np.asarray(Image.open(ruta).convert('RGB')).astype(np.int16); r = np.random.default_rng(3).normal(0, 7, a.shape[:2])[..., None]
    y, x = np.mgrid[0:a.shape[0], 0:a.shape[1]]; borde = 1 - .16 * np.clip(np.hypot((x / a.shape[1] - .5) * 1.5, (y / a.shape[0] - .5) * 1.5) - .55, 0, 1)[..., None]
    return Image.fromarray(np.clip((a + r) * borde, 0, 255).astype(np.uint8))

SALIDA.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    g = p.chromium.launch(executable_path='/usr/bin/google-chrome').new_page(viewport={'width': W, 'height': H})
    for nombre, dibujo in (('mirandela', mirandela()), ('barrio', barrio())):
        g.set_content(f'<body style="margin:0"><svg width="{W}" height="{H}" viewBox="0 0 {W} {H}">{dibujo}</svg>'); g.screenshot(path='/tmp/postal.png'); con_grano('/tmp/postal.png').save(SALIDA / f'postal-{nombre}.webp', quality=84)
