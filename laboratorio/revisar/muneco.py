"""Video del muñeco al lado del video real: se corre dos veces (0 y 1), una por cada mitad de los cuadros.

Después: ffmpeg -framerate 50 -i trabajo/muneco/%04d.jpg -c:v libx264 -crf 19 -pix_fmt yuv420p muneco.mp4
"""

import acceso
import numpy as np, cv2, sys
from scipy.ndimage import gaussian_filter1d as G
from rutas import DATOS, TRABAJO
from toma import TOMA

# maniquí sombreado por software: capsulas con profundidad
D = np.load(TRABAJO / "toma-completa.npz")
Q = D["Q"]
FI = int(D["FI"])
n = (len(Q) - 1) // FI + 1
cap = cv2.VideoCapture(str(TRABAJO / TOMA["video"]))
cap.set(1, TOMA["desde"])
P = np.load(DATOS / "detector-de-frente.npz")["P"][TOMA["desde"] : TOMA["desde"] + n]
SEG = [
    (0, 3, 0.125, 0.12, 2),
    (3, 6, 0.12, 0.13, 2),
    (6, 9, 0.13, 0.135, 2),
    (9, 12, 0.09, 0.055, 2),
    (12, 15, 0.055, 0.06, 3),
    (1, 2, 0.105, 0.105, 2),
    (16, 17, 0.075, 0.075, 2),
    (9, 16, 0.09, 0.07, 2),
    (9, 17, 0.09, 0.07, 2),
    (1, 4, 0.085, 0.058, 1),
    (4, 7, 0.056, 0.038, 1),
    (7, 10, 0.042, 0.032, 1),
    (2, 5, 0.085, 0.058, 0),
    (5, 8, 0.056, 0.038, 0),
    (8, 11, 0.042, 0.032, 0),
    (16, 18, 0.056, 0.043, 1),
    (18, 20, 0.042, 0.030, 1),
    (20, 22, 0.034, 0.036, 1),
    (17, 19, 0.056, 0.043, 0),
    (19, 21, 0.042, 0.030, 0),
]
CO = np.array(
    [[60, 120, 250], [230, 150, 60], [205, 205, 205], [215, 220, 235], [110, 165, 205], [90, 150, 255]], float
)  # der naranja, izq azul, tronco gris
S = 2


def dibujar(q, cam, mira, fov, w, h, c0, pal=None):
    W, H = w * S, h * S
    f = H / 2 / np.tan(np.radians(fov / 2))
    z = mira - cam
    z /= np.linalg.norm(z)
    x = np.cross(z, [0, 1, 0])
    x /= np.linalg.norm(x)
    y = np.cross(x, z)
    R = np.stack([x, -y, z])
    pr = lambda p: (lambda v: (v[..., 0] / v[..., 2] * f + W / 2, v[..., 1] / v[..., 2] * f + H / 2, v[..., 2]))((p - cam) @ R.T)
    im = np.zeros((H, W, 3), np.uint8)
    im[:] = (38, 30, 26)
    for g in np.arange(-5, 5.01, 0.5):
        for a, b in (
            ([c0[0] + g, 0, c0[2] - 5], [c0[0] + g, 0, c0[2] + 5]),
            ([c0[0] - 5, 0, c0[2] + g], [c0[0] + 5, 0, c0[2] + g]),
        ):
            t = np.linspace(0, 1, 40)[:, None]
            p = np.array(a) * (1 - t) + np.array(b) * t
            u, v, d = pr(p)
            ok = d > 0.3
            for i in range(39):
                if ok[i] and ok[i + 1]:
                    cv2.line(im, (int(u[i]), int(v[i])), (int(u[i + 1]), int(v[i + 1])), (70, 60, 54), 1, cv2.LINE_AA)
    sh = im.copy()
    its = []
    for a, b, ra, rb, c in SEG:
        for t in np.linspace(0, 1, 34):
            p = q[a] * (1 - t) + q[b] * t
            r = ra * (1 - t) + rb * t
            its.append((p, r, c))
    hd = q[15] + (q[15] - q[12]) * 0.35
    its.append((hd, 0.105, 3))
    if pal is not None:
        mano, hoja, cara, cen = pal
        mu = q[21]
        for t in np.linspace(0, 1, 14):
            its.append((mu + mano * 0.095 * t, 0.034 + 0.006 * np.sin(np.pi * t), 4 + 1))
        for t in np.linspace(0, 1, 18):
            its.append((cen - hoja * (0.075 + 0.105 * t), 0.0145, 4))
    for p, r, c in its:
        s = p + np.array([0.25, -1, 0.15]) * p[1]
        s[1] = 0
        u, v, d = pr(s)
        cv2.ellipse(sh, (int(u), int(v)), (int(r * f / d), max(1, int(r * f / d * 0.4))), 0, 0, 360, (16, 13, 11), -1)
    im = cv2.addWeighted(sh, 0.8, im, 0.2, 0)
    zz = [(pr(p), r, c) for p, r, c in its]
    if pal is not None:
        l_ = np.cross(hoja, cara)
        an = np.linspace(0, 2 * np.pi, 40)
        ro = cen + 0.076 * np.cos(an)[:, None] * l_ + 0.080 * np.sin(an)[:, None] * hoja
        fr_ = (cam - cen) @ cara > 0
        zz.append(
            (
                pr(cen),
                0,
                (
                    np.stack(pr(ro + cara * 0.006 * (1 if fr_ else -1))[:2], 1),
                    np.stack(pr(ro - cara * 0.006 * (1 if fr_ else -1))[:2], 1),
                    fr_,
                ),
            )
        )
        s = ro + np.array([0.25, -1, 0.15]) * ro[:, 1:2]
        s[:, 1] = 0
    zz.sort(key=lambda t: -t[0][2])
    for (u, v, d), r, c in zz:
        if r == 0:
            cv2.fillPoly(im, [c[1].astype(np.int32)], (90, 150, 190), cv2.LINE_AA)
            cv2.fillPoly(im, [c[0].astype(np.int32)], (28, 24, 22) if c[2] else (40, 30, 205), cv2.LINE_AA)
            cv2.polylines(im, [c[0].astype(np.int32)], True, (150, 200, 230), 2, cv2.LINE_AA)
            continue
        R_ = r * f / d
        k = CO[c]
        for g, m in ((1, 0.42), (0.86, 0.68), (0.66, 0.86), (0.42, 1.0)):
            cv2.circle(
                im,
                (int(u - (1 - g) * R_ * 0.35), int(v - (1 - g) * R_ * 0.5)),
                max(1, int(R_ * g)),
                tuple(int(a) for a in np.clip(k * m, 0, 255)),
                -1,
                cv2.LINE_AA,
            )
    return cv2.resize(im, (w, h), interpolation=cv2.INTER_AREA)


if __name__ == "__main__":
    from scipy.interpolate import CubicSpline

    w, h = 440, 620
    ce = G(Q[:, 0], 14 * FI, axis=0)
    ce[:, 1] = 0.9
    t_ = np.arange(len(Q)) / FI
    SQ, SC = CubicSpline(t_, Q), CubicSpline(t_, ce)
    SV = [CubicSpline(t_, D[k_]) for k_ in ("mano", "hoja", "cara", "cen")]
    lo, hi = np.nanmin(P[:, :, :2], 1), np.nanmax(P[:, :, :2], 1)
    m = G((lo + hi) / 2, 12, axis=0)
    RE = []
    for i in range(n):
        f = cap.read()[1]
        f = cv2.copyMakeBorder(f, 700, 700, 700, 700, cv2.BORDER_REPLICATE)
        H_ = 1000
        W_ = H_ * w / h
        x, y = m[i] + 700
        RE.append(
            cv2.imencode(
                ".jpg",
                cv2.resize(
                    f[int(y - H_ / 2) : int(y + H_ / 2), int(x - W_ / 2) : int(x + W_ / 2)], (w, h), interpolation=cv2.INTER_AREA
                ),
            )[1]
        )

    def cuadro(t, vel):
        q, c = SQ(t), SC(t)
        T = [cv2.imdecode(RE[int(round(t))], 1)]
        for dv in ((0, 0.12, 1.0), (1.0, 0.25, -0.55), (-0.75, 0.22, -0.7)):
            v = np.array(dv) / np.linalg.norm(dv)
            T.append(dibujar(q, c + v * 6, c, 18.5, w, h, c, [s(t) for s in SV]))
        for a, s in zip(T, ("REAL  " + vel, "Mismo angulo", "De atras", "De costado")):
            cv2.putText(a, s, (12, 32), 0, 0.9, (0, 0, 0), 5, cv2.LINE_AA)
            cv2.putText(a, s, (12, 32), 0, 0.9, (255, 255, 255), 2, cv2.LINE_AA)
        return np.hstack(T)

    k = int(sys.argv[1])
    tt = (
        [(i, "x1") for i in range(8, n - 6)]
        + [(68 + i / 4, "x1/4") for i in range(4 * 84)]
        + [(76 + i / 10, "x1/10") for i in range(10 * 36)]
    )
    tt = tt[k::2]
    (TRABAJO / "muneco").mkdir(exist_ok=True)
    for i, (t, v) in enumerate(tt):
        cv2.imwrite(str(TRABAJO / "muneco" / f"{i*2+k:04d}.jpg"), cuadro(t, v), [1, 93])
