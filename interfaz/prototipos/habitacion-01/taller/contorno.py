"""El borde de lo que se toca, como camino de SVG, y su zona. `u`: lo que mide un punto de la pantalla en la foto."""
import cv2, numpy as np


def contorno_de(m, u):
    H, W = m.shape; E = 2; g = cv2.GaussianBlur(cv2.resize(m, (W * E, H * E), interpolation=cv2.INTER_CUBIC), (0, 0), .67 * u + .4); d = cv2.distanceTransform((g < 128).astype(np.uint8), cv2.DIST_L2, 5) / E; cs, _ = cv2.findContours((d <= u).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); sal = []
    for c in cs:
        if cv2.contourArea(c) < 84 * u * u: continue
        q = c[:, 0].astype(np.float32) / E; k = np.ones(9) / 9; q = np.stack([np.convolve(np.r_[q[-4:, j], q[:, j], q[:4, j]], k, 'valid') for j in (0, 1)], 1); q = cv2.approxPolyDP(q[:, None].astype(np.float32), .2 * u, True)[:, 0]; sal.append((cv2.contourArea(c), 'M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in q) + 'Z'))
    return ''.join(s for _, s in sorted(sal, reverse=True))


def caja_de(m, aire): z = np.argwhere(m > 20); (y, x), (y2, x2) = z.min(0), z.max(0); return [x - aire, y - aire, x2 - x + 2 * aire, y2 - y + 2 * aire]


def zona_del_celular(contorno, u, costado=21):
    """Crece para los costados y para abajo, sobre las manos y las piernas: el pecho es del jugador."""
    q = np.array(contorno.strip('MZ').replace('L', ' ').split(), float).reshape(-1, 2); (x, y), (x2, y2) = q.min(0), q.max(0); return [x - costado * u, y - 5 * u, x2 - x + 2 * costado * u, y2 - y + 31 * u]
