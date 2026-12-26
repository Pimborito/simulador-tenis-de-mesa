"""Pasa al juego lo que sacó `partes.py`: python3 a_la_pagina.py <carpeta interfaz/prototipos> [vista…] [cuarto]

Deja las partes de la persona sentada en comun/persona/sentado/ y, en habitacion-01/, las fotos y `medidas.js` (dónde cae cada cosa, los contornos y las zonas que se tocan).
Con `cuarto`, pasa solo el cuarto y deja a la persona como estaba.
"""
import json, shutil, sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image

R = Path(sys.argv[1]); SOLO_EL_CUARTO = 'cuarto' in sys.argv; VISTAS = [v for v in sys.argv[2:] if v != 'cuarto'] or ['celular', 'pc']; PERSONA, PIEZA = R / 'comun/persona/sentado', R / 'habitacion-01'; GRIS = 214   # el gris con que sale lo que después pinta la página
luz = lambda x: x[..., 0] * .3 + x[..., 1] * .59 + x[..., 2] * .11
medidas_ = PIEZA / 'medidas.js'; MEDIDAS = json.loads(medidas_.read_text().split('= ', 1)[1].rstrip(' ;\n')) if medidas_.exists() and 'compuesto' in medidas_.read_text() else {}


def persona(v):
    D = Path('partes') / v; S = PERSONA / v; shutil.rmtree(S, ignore_errors=True); (S / 'piezas').mkdir(parents=True); abrir = lambda n: Image.open(D / f'{n}.png').convert('RGBA'); W, H = json.loads((D / 'lugares.json').read_text())['foto']; med = dict(foto=[W, H], piezas={}, sombras={})
    def recorte(i): x, y, a, b = i.getchannel('A').point(lambda q: 255 if q > 3 else 0).getbbox(); return x & ~1, y & ~1, min(W, a + 1 & ~1), min(H, b + 1 & ~1)
    for r in sorted(D.glob('*.png')):
        n = r.stem
        if n.split('-')[0] not in ('cuerpo', 'cabeza', 'cerrados', 'pelo', 'anteojos') or n.endswith('-clases'): continue
        i = abrir(n); c = recorte(i); med['piezas'][n] = [c[0], c[1], c[2] - c[0], c[3] - c[1]]; i.crop(c).save(S / 'piezas' / f'{n}.webp', quality=88, alpha_quality=92, method=6)
        if (D / f'{n}-clases.png').exists(): abrir(f'{n}-clases').convert('RGB').crop(c).save(S / 'piezas' / f'{n}-clases.webp', quality=82, method=6)
    for r in sorted(D.glob('sombra-c*.png')):
        n = r.stem
        if '-sin' in n: continue
        parte = n.split('-')[1]; cuerpo = n.split('-')[3] if n.count('-') == 3 else 'normal'; con, sin = (np.asarray(abrir(q)).astype(np.float32) / 255 for q in (n, 'sombra-cabeza-sin' if parte == 'cabeza' else f'sombra-cuerpo-sin-{cuerpo}'))
        vale = ((con[..., 3] > .9) & (sin[..., 3] > .9)).astype(np.float32); s = np.clip(luz(con) / np.maximum(luz(sin), .02), 0, 1)
        for radio in (2, 4, 8, 16):   # afuera de la silueta sigue la sombra más cercana: así sirve también para las otras caras
            borroso = lambda a: cv2.blur(a.astype(np.float32), (radio * 2 + 1,) * 2); p = borroso(vale); s = np.where(vale > 0, s, np.where(p > .02, borroso(s * vale) / np.maximum(p, 1e-4), 1)); vale = np.maximum(vale, (p > .02).astype(np.float32))
        b = np.argwhere(s < .985)
        if len(b) < 40: continue
        (y, x), (y2, x2) = b.min(0), b.max(0) + 1; k = W / s.shape[1]; med['sombras'][n[7:]] = [round(q * k) for q in (x, y, x2 - x, y2 - y)]; Image.fromarray((s * 255).astype(np.uint8)).crop((x, y, x2, y2)).convert('RGB').save(S / 'piezas' / f'{n}.webp', quality=80, method=6)
    (S / 'medidas.json').write_text(json.dumps(med, separators=(',', ':'))); shutil.copy('partes/curvas.json', PERSONA / 'curvas.json'); print(v, len(med['piezas']), 'piezas', len(med['sombras']), 'sombras')


def pieza(v):
    D = Path('partes') / v; S = PIEZA / 'imagenes' / v; S.mkdir(parents=True, exist_ok=True); L = json.loads((D / 'lugares.json').read_text()); W, H = L['foto']; X, Y, CW, CH = L['compuesto']; A = lambda n: np.asarray(Image.open(D / f'{n}.png' if not str(n).endswith('.png') else n).convert('RGBA')).astype(np.float32); u = CW / (393 if v == 'celular' else 1366)   # un punto de la pantalla
    poner = lambda a, c, al: a * (1 - al[..., None]) + c * al[..., None]
    def en_su_lugar(im, q): h, w = im.shape[:2]; f = max(1, w / np.hypot(*np.subtract(q[1], q[0]))); g = cv2.GaussianBlur(im, (0, 0), f * .42) if f > 1.4 else im; return cv2.warpPerspective(g, cv2.getPerspectiveTransform(np.float32([[0, 0], [w, 0], [w, h], [0, h]]), np.float32(q)), (W, H), flags=cv2.INTER_LINEAR)
    # --- lo que se ve por la ventana: el cielo y la cuadra
    af = A('afuera.png'); h_, w_ = af.shape[:2]; t = np.linspace(0, 1, h_)[:, None, None]; c1, c2, c3 = (np.array(c, np.float32) for c in ((104, 178, 226), (190, 224, 236), (255, 232, 200))); cie = (np.where(t < .45, c1 * (1 - t / .45) + c2 * (t / .45), c2 * (1 - (t - .45) / .55) + c3 * ((t - .45) / .55)) * np.ones((1, w_, 1))).astype(np.float32)
    barrio = en_su_lugar(af[..., 3:] * np.ones((1, 1, 4), np.float32), L['afuera'])[..., 3] / 255; vis = en_su_lugar(poner(cie, af[..., :3] * .94 + np.array((255, 236, 205), np.float32) * .06, af[..., 3] / 255), L['afuera']); ve = A('ventana'); ve = ve[..., 3] / 255 * (ve[..., 0] / 255)
    # --- los grises que después se multiplican por el color del club quedan como blancos
    tela, bo = (q[..., 0] / 255 * (q[..., 3] / 255) for q in (A('tela'), A('bolsillo'))); claro = 1 + (255 / GRIS - 1) * np.maximum(tela, bo)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); o = np.clip(np.hypot(((xx - X) / CW - .5) * 1.25, ((yy - Y) / CH - .52) * 1.15) - .42, 0, .5) * .85; terminar = lambda a: np.clip(poner(poner(a[..., :3], vis, ve) * claro[..., None], np.array((28, 10, 5), np.float32), o), 0, 255)
    co, so = A('cuarto'), A('sombra'); razon = np.where(so[..., 3:] > 200, np.clip((so[..., :3] + 2) / (co[..., :3] + 2), 0, 1.02), 1).astype(np.float32); razon = cv2.GaussianBlur(razon, (0, 0), .27 * u); llega = cv2.GaussianBlur(cv2.erode((so[..., 3] > 200).astype(np.float32), np.ones((3, 3)), iterations=int(17 * u)), (0, 0), 6 * u)[..., None]   # la sombra del jugador se apaga antes del borde de su recuadro
    base = terminar(co[..., :3] * (1 + (razon - 1) * llega)); img = lambda a: Image.fromarray(a.astype(np.uint8)); cuarto = img(base); cuarto.save(S / 'cuarto.webp', quality=88, method=6); parches = {}
    if v == 'pc': cuarto.resize((320, round(320 * H / W)), Image.LANCZOS).save(PIEZA / 'imagenes' / 'de-fondo.webp', quality=80, method=6)   # borrosa atrás del celular
    def parche(n, a, caja, borde=5, cerca=None):
        x, y, x2, y2 = caja; al = np.zeros((y2 - y, x2 - x), np.float32); al[borde:-borde, borde:-borde] = 255; al = cv2.GaussianBlur(al, (0, 0), borde * .45); al = al if cerca is None else al * np.clip(1.25 - cv2.distanceTransform((~cerca[y:y2, x:x2]).astype(np.uint8), cv2.DIST_L2, 5) / (9 * u), 0, 1); img(np.dstack([a[y:y2, x:x2], al])).save(S / f'{n}.webp', quality=88, method=6); parches[n] = [x, y, x2 - x, y2 - y]
    def distinto(a, minimo=7): d = np.abs(a[..., :3] - co[..., :3]).max(-1) * (a[..., 3] > 200); return cv2.morphologyEx((cv2.GaussianBlur(d, (0, 0), u * .5) > minimo).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3)))
    def entera(q): return np.where(cv2.erode((q[..., 3] > 200).astype(np.uint8), np.ones((7, 7)))[..., None] > 0, q, co)   # afuera de su recuadro sigue el cuarto vacío
    # --- lo ganado: cada medalla y la copa por separado
    ga = A('ganado'); d = distinto(ga); k, e, st, ce = cv2.connectedComponentsWithStats(cv2.dilate(d, np.ones((int(3 * u) | 1,) * 2))); cosas = sorted([st[i] for i in range(1, k) if st[i][4] > 60 * u * u], key=lambda q: q[0]); print(v, 'lo ganado:', [list(map(int, q)) for q in cosas]); g = terminar(entera(ga))
    copa = min(cosas, key=lambda q: q[1]); med = [q for q in cosas if q is not copa]; x0 = min(q[0] for q in med); x1 = max(q[0] + q[2] for q in med); y0 = min(q[1] for q in med); y1 = max(q[1] + q[3] for q in med); a_ = 6; paso = (x1 - x0) / 3
    suya = np.abs(ga[..., :3] - co[..., :3]).max(-1) * (ga[..., 3] > 200) > 40; fina = suya[y0:y1].sum(0); corte = [x0 - a_, *(int(m + np.argmin(cv2.blur(fina[m:m + round(paso * .7)].astype(np.float32)[None], (5, 1))[0])) for m in (round(x0 + paso * k - paso * .35) for k in (1, 2))), x1 + a_]   # se cortan por donde menos se tocan
    for i, n in enumerate(('oro', 'plata', 'bronce')): parche(f'medalla-{n}', g, (corte[i] - 1, y0 - a_, corte[i + 1] + 1, y1 + a_), 2, suya)   # la sombra se va perdiendo: si falta la de al lado no queda un corte
    parche('copa', g, (copa[0] - a_, copa[1] - a_, copa[0] + copa[2] + a_, copa[1] + copa[3] + a_))
    q = A('argentina'); z = np.argwhere(distinto(q, 5)); (y, x), (y2, x2) = z.min(0), z.max(0); parche('argentina', terminar(entera(q)), (int(x) - 8, int(y) - 8, int(x2) + 8, int(y2) + 8))
    for i in range(1, 6): q = A(f'lata-{i}'); z = np.argwhere(distinto(q, 4)); (y, x), (y2, x2) = z.min(0), z.max(0); parche(f'lata-{i}', terminar(entera(q)), (int(x) - 8, int(y) - 8, int(x2) + 8, int(y2) + 8))
    # --- las máscaras: la bandera, el bolsillo y el cielo por donde pasan las nubes
    def mascara(n, m): z = np.argwhere(m > .02); (y, x), (y2, x2) = z.min(0), z.max(0) + 1; img(np.dstack([np.full((y2 - y, x2 - x, 3), 255.), m[y:y2, x:x2] * 255])).save(S / f'{n}.webp', quality=90, method=6); parches[n] = [int(x), int(y), int(x2 - x), int(y2 - y)]
    mascara('tela', tela); mascara('bolsillo', bo); mascara('cielo', ve * (1 - np.clip(barrio, 0, 1)))
    # --- los contornos
    def contorno(m):
        E = 2; g = cv2.GaussianBlur(cv2.resize(m, (W * E, H * E), interpolation=cv2.INTER_CUBIC), (0, 0), .67 * u + .4); d = cv2.distanceTransform((g < 128).astype(np.uint8), cv2.DIST_L2, 5) / E; cs, _ = cv2.findContours((d <= u).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); sal = []
        for c in cs:
            if cv2.contourArea(c) < 84 * u * u: continue
            q = c[:, 0].astype(np.float32) / E; k = np.ones(9) / 9; q = np.stack([np.convolve(np.r_[q[-4:, j], q[:, j], q[:4, j]], k, 'valid') for j in (0, 1)], 1); q = cv2.approxPolyDP(q[:, None].astype(np.float32), .2 * u, True)[:, 0]; sal.append((cv2.contourArea(c), 'M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in q) + 'Z'))
        return ''.join(s for _, s in sorted(sal, reverse=True))
    al = lambda n: np.asarray(Image.open(D / f'{n}.png').convert('RGBA'))[..., 3]
    con = {n: contorno(al(f'borde-{n}')) for n in ('bandera', 'laptop', 'cuaderno', 'album')}; con['lata'] = [contorno(al(f'borde-lata-{i}')) for i in range(6)]; con['celular'] = MEDIDAS[v]['contornos']['celular'] if SOLO_EL_CUARTO else {c: contorno(al(f'celular-{c}')) for c in ('delgado', 'normal', 'atletico', 'robusto')}
    # --- lo que se toca: un poco más que el dibujo, sin pisarse. El celular va encima del jugador.
    def caja(m, aire): z = np.argwhere(m > 20); (y, x), (y2, x2) = z.min(0), z.max(0); return [x - aire * u, y - aire * u, x2 - x + 2 * aire * u, y2 - y + 2 * aire * u]
    zo = {n: caja(al(f'borde-{n}'), a) for n, a in (('bandera', 5), ('laptop', 4), ('cuaderno', 6), ('album', 5))}; zo['lata'] = caja(al('borde-lata-3'), 9)
    piezas = json.loads((PERSONA / v / 'medidas.json').read_text())['piezas']; suyas = [piezas[n] for n in piezas if n.startswith(('cuerpo-normal', 'cabeza-'))]; x, y = (min(q[k] for q in suyas) for k in (0, 1)); zo['jugador'] = [x, y, max(q[0] + q[2] for q in suyas) - x, max(q[1] + q[3] for q in suyas) - y]
    q = np.array(con['celular']['normal'].strip('MZ').replace('L', ' ').split(), float).reshape(-1, 2); (x, y), (x2, y2) = q.min(0), q.max(0); zo['celular'] = [x - 21 * u, y - 5 * u, x2 - x + 42 * u, y2 - y + 31 * u]   # crece para los costados y para abajo, sobre las manos y las piernas: el pecho es del jugador
    en = lambda q: [round(float(q[0]) / W, 4), round(float(q[1]) / H, 4), round(float(q[2]) / W, 4), round(float(q[3]) / H, 4)]
    MEDIDAS[v] = dict(foto=[W, H], compuesto=[X, Y, CW, CH], puntas={n: L[n] for n in ('bandera', 'parche', 'pantalla')}, parches=parches, zonas={n: en(q) for n, q in zo.items()}, contornos=con)


def pantalla():
    """El escritorio de la laptop, en tres capas: el fondo y la banda, que toman los colores del club, y los íconos y afiches, que van encima."""
    a = np.asarray(Image.open('t-pantalla.png').convert('RGB').resize((758, 482), Image.LANCZOS)); hs = cv2.cvtColor(a, cv2.COLOR_RGB2HSV).astype(np.float32); suave = lambda m: cv2.GaussianBlur(cv2.morphologyEx(m.astype(np.float32), cv2.MORPH_CLOSE, np.ones((3, 3))), (0, 0), .7)
    fondo = suave((hs[..., 0] > 158) & (hs[..., 1] > 110) & (hs[..., 2] < 150)); banda = suave((hs[..., 0] > 14) & (hs[..., 0] < 27) & (hs[..., 1] > 120) & (hs[..., 2] > 90)); k, e, s, _ = cv2.connectedComponentsWithStats((banda > .5).astype(np.uint8)); g = [i for i in range(1, k) if s[i][2] > 60]; banda = banda * np.isin(cv2.dilate(np.isin(e, g).astype(np.uint8), np.ones((3, 3))), 1); encima = np.clip(1 - fondo - banda, 0, 1)
    luz_ = np.clip(cv2.GaussianBlur(hs[..., 2], (0, 0), 3) / 118, 0, 1) * 255; S = PIEZA / 'imagenes'; Image.fromarray(np.dstack([luz_] * 3).astype(np.uint8)).save(S / 'pantalla-luz.webp', quality=80); Image.fromarray(np.dstack([np.full(a.shape, 255), banda * 255]).astype(np.uint8)).save(S / 'pantalla-banda.webp', quality=85); Image.fromarray(np.dstack([a, encima * 255]).astype(np.uint8)).save(S / 'pantalla-encima.webp', quality=88)


if __name__ == '__main__':
    pantalla()
    for v in VISTAS:
        if not SOLO_EL_CUARTO: persona(v)
        pieza(v)
    medidas_.write_text('// Dónde cae cada cosa en las fotos de la pieza, en sus puntos (`zonas`, de 0 a 1), los contornos y las zonas que se tocan. Lo escribe taller/a_la_pagina.py.\nexport const MEDIDAS = ' + json.dumps(MEDIDAS, separators=(',', ':'), default=lambda v: v.item()) + ';\n')
