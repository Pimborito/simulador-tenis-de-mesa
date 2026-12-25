"""Las capas de la muestra animada, ya pintadas: fondo, persona (cuerpo, cabeza, ojos cerrados y pelo), recortes de cada objeto y sus contornos en SVG. Usa pintar.py."""
import sys, json, re, os
src = open('pintar.py').read(); i = src.index("for n in ('placard', 'album'"); sys.argv = ['x', 'celular', 'uno', 'tmr', '7a1532', 'd9a441', 'tono2', 'castanio', '']; exec(src[:i])
Y, X = np.mgrid[0:h, 0:w]; o = np.clip(np.hypot((X / w - .5) * 1.25, (Y / h - .52) * 1.15) - .42, 0, 1) * .85; a = poner(a, np.array((28, 10, 5), np.float32), o); S = 'muestra/'
Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(S + 'cuarto.webp', quality=88, method=6); datos = dict(ancho=w, alto=h, capas={}, contornos={})
def capa(n, im): i = Image.fromarray(np.clip(im, 0, 255).astype(np.uint8), 'RGBA'); c = i.getchannel('A').point(lambda v: 255 if v > 3 else 0).getbbox(); i.crop(c).save(S + n + '.webp', quality=88, method=6); datos['capas'][n] = [round(q, 4) for q in (c[0] / w, c[1] / h, (c[2] - c[0]) / w, (c[3] - c[1]) / h)]
T = {'cuerpo': [('piel', piel), ('tela', tela), ('tela', vivo)], 'cabeza': [('piel', piel), ('ceja', pelo)], 'pelo-atras': [('pelo', pelo)]}; T['cerrados'] = T['cabeza']; T['pelo-adelante'] = T['pelo-atras']
for p in ('pelo-atras', 'cuerpo', 'cabeza', 'cerrados', 'pelo-adelante'): f = f'{D}{v}-{quien}-{p}'; c = A(f + '.png'); capa(p, np.dstack([colorear(c, A(f + '-clases.png'), T[p]), c[..., 3]]))
def contorno(m, r):
    E = 2; g = cv2.GaussianBlur(cv2.resize(m, (w * E, h * E), interpolation=cv2.INTER_CUBIC), (0, 0), 2.2); d = cv2.distanceTransform((g < 128).astype(np.uint8), cv2.DIST_L2, 5) / E; cs, _ = cv2.findContours((d <= r).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); sal = []
    for c in cs:
        if cv2.contourArea(c) < 900: continue
        q = c[:, 0].astype(np.float32) / E; k = np.ones(9) / 9; q = np.stack([np.convolve(np.r_[q[-4:, j], q[:, j], q[:4, j]], k, 'valid') for j in (0, 1)], 1); q = cv2.approxPolyDP(q[:, None].astype(np.float32), .7, True)[:, 0]; sal.append((cv2.contourArea(c), 'M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in q) + 'Z'))
    return [s for _, s in sorted(sal, reverse=True)]
for n in ('placard', 'album', 'laptop', 'cuaderno', 'lata', 'celular'):
    m = mascara(n) if n != 'celular' else A(D + v + f'-{quien}-celular.png')[..., 3].astype(np.uint8)
    if n == 'placard': _, e, dd, _ = cv2.connectedComponentsWithStats((m > 20).astype(np.uint8)); m = np.where(e == 1 + dd[1:, 4].argmax(), m, 0).astype(np.uint8)
    datos['contornos'][n] = contorno(m, 3.2)
    if n != 'celular': capa('obj-' + n, np.dstack([a, m.astype(np.float32)]))
# el cielo que se ve por la ventana, para que pasen nubes por atrás de las casas
hs = cv2.cvtColor(np.clip(a, 0, 255).astype(np.uint8), cv2.COLOR_RGB2HSV); x0, y0, x1, y1 = (int(t) for t in (.555 * w, .33 * h, .89 * w, .41 * h)); m = np.zeros((h, w), np.uint8); z = hs[y0:y1, x0:x1]; m[y0:y1, x0:x1] = ((z[..., 2] > 205) & (z[..., 1] < 75) & (z[..., 0] > 20)).astype(np.uint8) * 255; m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((7, 7))); capa('cielo', np.dstack([np.full((h, w, 3), 255, np.float32), cv2.GaussianBlur(m, (0, 0), 1.2).astype(np.float32)]))
json.dump(datos, open(S + 'datos.json', 'w')); print({k: v for k, v in datos['capas'].items()}, {k: [len(x) for x in v] for k, v in datos['contornos'].items()})
