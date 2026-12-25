"""Arma la pieza por capas como lo haría la página: cuarto vacío, club, bordes, sombra y la persona pintada. python3 pintar.py <vista> <nombre> <club> <tela> <vivo> <piel> <pelo> <pendientes>"""
import json, sys, io, numpy as np, cv2, cairosvg, colorsys
from PIL import Image
v, quien, club, tela, vivo, piel, pelo, pend = sys.argv[1:9]; pend = pend.split(','); D = 'capas/'
A = lambda n: np.asarray(Image.open(n).convert('RGBA')).astype(np.float32)
cu = json.load(open(D + 'curvas.json')); lug = json.load(open(D + v + '-lugares.json')); a = A(D + v + '-cuarto.png')[..., :3]; h, w = a.shape[:2]; u = w / 393 if v == 'celular' else w / 1366; hexa = lambda c: np.array([int(c[i:i + 2], 16) for i in (0, 2, 4)], np.float32)
def tabla(g, k): p = np.array(cu[g][k], np.float32); x = np.arange(256) / 8; return np.stack([np.interp(x, np.arange(33), p[:, c]) for c in range(3)], 1)
def colorear(c, m, tintes):
    L = np.minimum(255, np.round(c[..., 0] * .3 + c[..., 1] * .59 + c[..., 2] * .11)).astype(int); su = np.zeros(c.shape[:2], np.float32); r = np.zeros(c.shape[:2] + (3,), np.float32)
    for k, (g, t) in enumerate(tintes): n, o = tabla(g, t)[L], tabla(g, 'original')[L]; p = np.where(m[..., k] > 12, m[..., k] / 255, 0); r += n * np.clip((c[..., :3] + 16) / (o + 16), .6, 1.5) * p[..., None]; su += p
    q = np.maximum(0, 1 - su)[..., None]; t = np.maximum(su, 1)[..., None]; return np.where(su[..., None] > 0, r / t + c[..., :3] * q, c[..., :3])
def poner(a, c, al): return a * (1 - al[..., None]) + c * al[..., None]
def en_su_lugar(im, esquinas): H, W = im.shape[:2]; M = cv2.getPerspectiveTransform(np.float32([[0, 0], [W, 0], [W, H], [0, H]]), np.float32(esquinas)); f = max(1, W / np.hypot(*(np.subtract(esquinas[1], esquinas[0])))); g = cv2.GaussianBlur(im, (0, 0), f * .42) if f > 1.4 else im; return cv2.warpPerspective(g, M, (w, h), flags=cv2.INTER_LINEAR)
def premul(i): i = i.copy(); i[..., :3] *= i[..., 3:] / 255; return i
def multiplicar(a, p): al = p[..., 3] / 255; arte = np.divide(p[..., :3], np.maximum(al, 1e-3)[..., None]); return poner(a, a * arte / 214, np.clip(al, 0, 1))   # el gris de la pieza se toma como el blanco
escudo = lambda n: np.asarray(Image.open(io.BytesIO(cairosvg.svg2png(url=f's-{club}.svg', output_width=n))).convert('RGBA')).astype(np.float32)
# --- el afuera: el cielo y la cuadra, por donde deja ver la ventana
af = A('afuera.png'); H_, W_ = af.shape[:2]; t = np.linspace(0, 1, H_)[:, None, None]; cie = np.where(t < .45, np.array((104, 178, 226)) * (1 - t / .45) + np.array((190, 224, 236)) * (t / .45), np.array((190, 224, 236)) * (1 - (t - .45) / .55) + np.array((255, 232, 200)) * ((t - .45) / .55)).astype(np.float32) * np.ones((1, W_, 1), np.float32)
barrio = en_su_lugar(premul(af), lug['afuera'])[..., 3] / 255; vis = poner(cie, af[..., :3] * .94 + np.array((255, 236, 205), np.float32) * .06, af[..., 3] / 255); ve = A(D + v + '-ventana.png'); ve = ve[..., 3] / 255 * (ve[..., 0] / 255); a = poner(a, en_su_lugar(vis, lug['afuera']), ve)
# --- lo del club
B, H_ = 900, 1200; forma = lambda m: np.int32([[m, 0], [B - m, 0], [B - m, H_ * .68], [B / 2, H_ - m * 1.5], [m, H_ * .68]]); ba = np.zeros((H_, B, 4), np.float32); cv2.fillPoly(ba, [forma(0)], (*hexa(vivo).tolist(), 255)); cv2.fillPoly(ba, [forma(38)], (*hexa(tela).tolist(), 255)); e = escudo(520); y, x = 150, (B - e.shape[1]) // 2; z = ba[y:y + e.shape[0], x:x + e.shape[1]]; al = e[..., 3:] / 255; z[..., :3] = z[..., :3] * (1 - al) + e[..., :3] * al
a = multiplicar(a, en_su_lugar(premul(ba), lug['banderin']))
bo = A(D + v + '-bolsillo.png'); m = bo[..., 0] / 255 * (bo[..., 3] / 255); e = en_su_lugar(premul(escudo(400)), lug['parche']); arte = hexa(tela) * (1 - e[..., 3:] / 255) + e[..., :3]; a = poner(a, a * arte / 214, m)
pa = np.asarray(Image.open('t-pantalla.png').convert('RGB')).astype(np.float32)
if club != 'tmr':   # el fondo de la laptop, con los colores del club (provisorio: en el juego lo dibuja la página)
    hs = cv2.cvtColor(pa.astype(np.uint8), cv2.COLOR_RGB2HSV).astype(np.float32); es = ((hs[..., 0] > 158) & (hs[..., 1] > 110) & (hs[..., 2] < 150)).astype(np.float32); am = ((hs[..., 0] > 15) & (hs[..., 0] < 26) & (np.abs(np.arange(pa.shape[0])[:, None] / pa.shape[0] - .5) < .5) & (hs[..., 1] > 120)).astype(np.float32); es = cv2.GaussianBlur(cv2.morphologyEx(es, cv2.MORPH_CLOSE, np.ones((5, 5))), (0, 0), 1); pa = poner(pa, np.clip(hexa(tela) * (hs[..., 2:] / 105), 0, 255), es)
P = en_su_lugar(np.dstack([pa, np.full(pa.shape[:2], 255, np.float32)]), lug['pantalla']); 
if club != 'tmr': a = poner(a, P[..., :3] * .92, P[..., 3] / 255)
# --- los bordes, debajo de la persona
def mascara(n):
    return np.asarray(Image.open(f'b-capas-{v}-{n}.png').convert('RGBA'))[..., 3]
def borde(a, m, p, tapa=None):
    E = 3; g = cv2.GaussianBlur(cv2.resize(m, (w * E, h * E), interpolation=cv2.INTER_CUBIC), (0, 0), E * .55); d = cv2.resize(cv2.distanceTransform((g < 128).astype(np.uint8), cv2.DIST_L2, 5) / E, (w, h), interpolation=cv2.INTER_AREA); fuera = np.clip(1 - m.astype(np.float32) / 255, 0, 1); r = (2.6 if p else 1.9) * u
    a = poner(a, np.array((255, 170, 40) if p else (30, 10, 4), np.float32), np.exp(-(d / ((9 if p else 3.6) * u)) ** 2) * (.75 if p else .45) * fuera); return poner(a, np.array((255, 190, 50) if p else (255, 246, 224), np.float32), np.clip(r + .5 - d, 0, 1) * fuera)
co, so = (A(D + v + n)[..., :3] for n in ('-cuarto.png', '-sombra.png')); s = A(D + v + '-sombra.png'); razon = np.where(s[..., 3:] > 200, np.clip((so + 2) / (co + 2), 0, 1.02), 1); razon = cv2.GaussianBlur(razon.astype(np.float32), (0, 0), .8 * u / 3); llega = cv2.GaussianBlur(cv2.erode((s[..., 3] > 200).astype(np.float32), np.ones((3, 3)), iterations=int(17 * u)), (0, 0), 6 * u)[..., None]; a = a * (1 + (razon - 1) * llega)   # la sombra se apaga antes del borde de su recuadro
for n in ('placard', 'album', 'laptop', 'cuaderno', 'lata'): a = borde(a, mascara(n), n in pend)
# --- la persona
T = dict(cuerpo=[('piel', piel), ('tela', tela), ('tela', vivo)], cabeza=[('piel', piel), ('ceja', pelo)]); T['pelo-atras'] = T['pelo-adelante'] = [('pelo', pelo)]; ps = np.zeros((h, w, 4), np.float32); import os
for parte in ('pelo-atras', 'cuerpo', 'cabeza', 'anteojos', 'pelo-adelante'):
    f = f'{D}{v}-{quien}-{parte}'
    if not os.path.exists(f + '.png'): continue
    c = A(f + '.png'); k = c[..., :3] if parte == 'anteojos' else colorear(c, A(f + '-clases.png'), T[parte]); a = poner(a, k, c[..., 3] / 255)
m = A(D + v + f'-{quien}-celular.png')[..., 3].astype(np.uint8) if os.path.exists(D + v + f'-{quien}-celular.png') else None
if m is not None: a = borde(a, m, 'celular' in pend)
Y, X = np.mgrid[0:h, 0:w]; o = np.clip(np.hypot((X / w - .5) * 1.25, (Y / h - .52) * 1.15) - .42, 0, 1) * .85; a = poner(a, np.array((28, 10, 5), np.float32), o); Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(f'f-{v}-{quien}.png')
