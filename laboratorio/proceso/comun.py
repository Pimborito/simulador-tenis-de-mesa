"""Lo que comparten los pasos de captura."""

import numpy as np
from scipy.ndimage import gaussian_filter1d as G
from scipy.signal import find_peaks

U = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True)


def marco(J):
    x = U(J[:, 17] - J[:, 16])
    y = (J[:, 16] + J[:, 17]) / 2 - (J[:, 1] + J[:, 2]) / 2
    y = U(y - x * (y * x).sum(-1, keepdims=True))
    return np.stack([x, y, np.cross(y, x)], 2)


def eventos(J, up, fps, mn):
    y = (J[:, 21] - J[:, 0]) @ up
    v = np.gradient(G(y, 0.012 * fps)) * fps
    return find_peaks(v, height=mn, distance=int(0.5 * fps))[0], v
