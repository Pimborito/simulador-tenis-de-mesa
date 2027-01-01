"""Pasa al juego lo que sacó `partes.py`: python3 a_la_pagina.py <carpeta interfaz/prototipos> [vista…] [cuarto]

Deja las partes de la persona sentada en comun/persona/sentado/ y, en habitacion-01/, las fotos y `medidas.js` (dónde cae cada cosa, los contornos y las zonas que se tocan).
Con `cuarto`, pasa solo el cuarto y deja a la persona como estaba. Con `retrato`, solo el portarretratos.
"""
import json, shutil, sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image
from al_juego import GRIS, Fotos, escribir_medidas, imagen, poner, sumar_retrato
from contorno import zona_del_celular
from sombra import luz, sombra_del_pelo

R = Path(sys.argv[1]); SOLO_EL_CUARTO = 'cuarto' in sys.argv; SOLO_EL_RETRATO = 'retrato' in sys.argv; VISTAS = [v for v in sys.argv[2:] if v not in ('cuarto', 'retrato')] or ['celular', 'pc']; PERSONA, PIEZA = R / 'comun/persona/sentado', R / 'habitacion-01'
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
        s = sombra_del_pelo(con, sin)
        b = np.argwhere(s < .985)
        if len(b) < 40: continue
        (y, x), (y2, x2) = b.min(0), b.max(0) + 1; k = W / s.shape[1]; med['sombras'][n[7:]] = [round(q * k) for q in (x, y, x2 - x, y2 - y)]; Image.fromarray((s * 255).astype(np.uint8)).crop((x, y, x2, y2)).convert('RGB').save(S / 'piezas' / f'{n}.webp', quality=80, method=6)
    (S / 'medidas.json').write_text(json.dumps(med, separators=(',', ':'))); shutil.copy('partes/curvas.json', PERSONA / 'curvas.json'); print(v, len(med['piezas']), 'piezas', len(med['sombras']), 'sombras')


def pieza(v):
    f = Fotos(Path('partes') / v, PIEZA / 'imagenes' / v, v); S, L, W, H, u, A = f.S, f.L, f.W, f.H, f.u, f.A
    def en_su_lugar(im, q): h, w = im.shape[:2]; k = max(1, w / np.hypot(*np.subtract(q[1], q[0]))); g = cv2.GaussianBlur(im, (0, 0), k * .42) if k > 1.4 else im; return cv2.warpPerspective(g, cv2.getPerspectiveTransform(np.float32([[0, 0], [w, 0], [w, h], [0, h]]), np.float32(q)), (W, H), flags=cv2.INTER_LINEAR)
    # --- lo que se ve por la ventana: el cielo y la cuadra
    af = A('../../afuera'); h_, w_ = af.shape[:2]; t = np.linspace(0, 1, h_)[:, None, None]; c1, c2, c3 = (np.array(c, np.float32) for c in ((104, 178, 226), (190, 224, 236), (255, 232, 200))); cie = (np.where(t < .45, c1 * (1 - t / .45) + c2 * (t / .45), c2 * (1 - (t - .45) / .55) + c3 * ((t - .45) / .55)) * np.ones((1, w_, 1))).astype(np.float32)
    barrio = en_su_lugar(af[..., 3:] * np.ones((1, 1, 4), np.float32), L['afuera'])[..., 3] / 255; vis = en_su_lugar(poner(cie, af[..., :3] * .94 + np.array((255, 236, 205), np.float32) * .06, af[..., 3] / 255), L['afuera']); ve = A('ventana'); ve = ve[..., 3] / 255 * (ve[..., 0] / 255)
    # --- los grises que después se multiplican por el color del club quedan como blancos
    tela, bo = f.gris_de('tela'), f.gris_de('bolsillo'); claro = 1 + (255 / GRIS - 1) * np.maximum(tela, bo); o = f.vineta(); terminar = lambda a: f.oscurecer(poner(a[..., :3], vis, ve) * claro[..., None], o)
    co = A('cuarto'); base = terminar(f.con_la_sombra(co, A('sombra'))); cuarto = imagen(base); cuarto.save(S / 'cuarto.webp', quality=88, method=6)
    if v == 'pc': cuarto.resize((320, round(320 * H / W)), Image.LANCZOS).save(PIEZA / 'imagenes' / 'de-fondo.webp', quality=80, method=6)   # borrosa atrás del celular
    # --- lo ganado: cada medalla y la copa por separado
    ga = A('ganado'); d = f.distinto(ga, co); k, e, st, ce = cv2.connectedComponentsWithStats(cv2.dilate(d, np.ones((int(3 * u) | 1,) * 2))); cosas = sorted([st[i] for i in range(1, k) if st[i][4] > 60 * u * u], key=lambda q: q[0]); print(v, 'lo ganado:', [list(map(int, q)) for q in cosas]); g = terminar(f.entera(ga, co))
    copa = min(cosas, key=lambda q: q[1]); med = [q for q in cosas if q is not copa]; x0 = min(q[0] for q in med); x1 = max(q[0] + q[2] for q in med); y0 = min(q[1] for q in med); y1 = max(q[1] + q[3] for q in med); a_ = 6; paso = (x1 - x0) / 3
    suya = np.abs(ga[..., :3] - co[..., :3]).max(-1) * (ga[..., 3] > 200) > 40; fina = suya[y0:y1].sum(0); corte = [x0 - a_, *(int(m + np.argmin(cv2.blur(fina[m:m + round(paso * .7)].astype(np.float32)[None], (5, 1))[0])) for m in (round(x0 + paso * k - paso * .35) for k in (1, 2))), x1 + a_]   # se cortan por donde menos se tocan
    for i, n in enumerate(('oro', 'plata', 'bronce')): f.parche(f'medalla-{n}', g, (corte[i] - 1, y0 - a_, corte[i + 1] + 1, y1 + a_), 2, suya)   # la sombra se va perdiendo: si falta la de al lado no queda un corte
    f.parche('copa', g, (copa[0] - a_, copa[1] - a_, copa[0] + copa[2] + a_, copa[1] + copa[3] + a_))
    f.lo_que_cambia('argentina', A('argentina'), co, terminar, 5)
    for i in range(1, 6): f.lo_que_cambia(f'lata-{i}', A(f'lata-{i}'), co, terminar, 4)
    # --- las máscaras: la bandera, el bolsillo y el cielo por donde pasan las nubes
    f.mascara('tela', tela); f.mascara('bolsillo', bo); f.mascara('cielo', ve * (1 - np.clip(barrio, 0, 1)))
    # --- los contornos
    con = {n: f.contorno(f'borde-{n}') for n in ('bandera', 'laptop', 'cuaderno', 'album')}; con['lata'] = [f.contorno(f'borde-lata-{i}') for i in range(6)]; con['celular'] = MEDIDAS[v]['contornos']['celular'] if SOLO_EL_CUARTO else {c: f.contorno(f'celular-{c}') for c in ('delgado', 'normal', 'atletico', 'robusto')}
    # --- lo que se toca: un poco más que el dibujo, sin pisarse. El celular va encima del jugador.
    zo = {n: f.caja(f'borde-{n}', a) for n, a in (('bandera', 5), ('laptop', 4), ('cuaderno', 6), ('album', 5))}; zo['lata'] = f.caja('borde-lata-3', 9)
    piezas = json.loads((PERSONA / v / 'medidas.json').read_text())['piezas']; suyas = [piezas[n] for n in piezas if n.startswith(('cuerpo-normal', 'cabeza-'))]; x, y = (min(q[k] for q in suyas) for k in (0, 1)); zo['jugador'] = [x, y, max(q[0] + q[2] for q in suyas) - x, max(q[1] + q[3] for q in suyas) - y]
    zo['celular'] = zona_del_celular(con['celular']['normal'], u)
    MEDIDAS[v] = dict(foto=[W, H], compuesto=[f.X, f.Y, f.CW, f.CH], puntas={n: L[n] for n in ('bandera', 'parche', 'pantalla')}, parches=f.parches, zonas={n: f.en(q) for n, q in zo.items()}, contornos=con)
    sumar_retrato(f, MEDIDAS[v], 'lata')


def pantalla():
    """El escritorio de la laptop, en tres capas: el fondo y la banda, que toman los colores del club, y los íconos y afiches, que van encima."""
    a = np.asarray(Image.open('t-pantalla.png').convert('RGB').resize((758, 482), Image.LANCZOS)); hs = cv2.cvtColor(a, cv2.COLOR_RGB2HSV).astype(np.float32); suave = lambda m: cv2.GaussianBlur(cv2.morphologyEx(m.astype(np.float32), cv2.MORPH_CLOSE, np.ones((3, 3))), (0, 0), .7)
    fondo = suave((hs[..., 0] > 158) & (hs[..., 1] > 110) & (hs[..., 2] < 150)); banda = suave((hs[..., 0] > 14) & (hs[..., 0] < 27) & (hs[..., 1] > 120) & (hs[..., 2] > 90)); k, e, s, _ = cv2.connectedComponentsWithStats((banda > .5).astype(np.uint8)); g = [i for i in range(1, k) if s[i][2] > 60]; banda = banda * np.isin(cv2.dilate(np.isin(e, g).astype(np.uint8), np.ones((3, 3))), 1); encima = np.clip(1 - fondo - banda, 0, 1)
    luz_ = np.clip(cv2.GaussianBlur(hs[..., 2], (0, 0), 3) / 118, 0, 1) * 255; S = PIEZA / 'imagenes'; Image.fromarray(np.dstack([luz_] * 3).astype(np.uint8)).save(S / 'pantalla-luz.webp', quality=80); Image.fromarray(np.dstack([np.full(a.shape, 255), banda * 255]).astype(np.uint8)).save(S / 'pantalla-banda.webp', quality=85); Image.fromarray(np.dstack([a, encima * 255]).astype(np.uint8)).save(S / 'pantalla-encima.webp', quality=88)


if __name__ == '__main__':
    if SOLO_EL_RETRATO:
        for v in VISTAS: sumar_retrato(Fotos(Path('partes') / v, PIEZA / 'imagenes' / v, v), MEDIDAS[v], 'lata')
        escribir_medidas(medidas_, MEDIDAS); sys.exit()
    pantalla()
    for v in VISTAS:
        if not SOLO_EL_CUARTO: persona(v)
        pieza(v)
    escribir_medidas(medidas_, MEDIDAS)
