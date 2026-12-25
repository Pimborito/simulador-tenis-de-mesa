import numpy as np


def curva_de_color(t, destino, zona):
    """El color medio de cada nivel de luz, emparejado y completado en las puntas."""
    i = (t[zona] * 255).astype(int); n = np.bincount(i, minlength=256).astype(float); w = np.exp(-(np.arange(-12, 13) / 5.) ** 2); peso = np.convolve(n, w, 'same'); vale = peso > min(12, peso.max() * .2); x = np.arange(256); salida = []
    for k in range(3):
        v = np.convolve(np.bincount(i, destino[..., k][zona], 256), w, 'same') / np.maximum(peso, 1e-6); a, z = x[vale][0], x[vale][-1]; y = np.interp(x, np.r_[0, x[vale], 255], np.r_[v[a] * .0, v[vale], min(1, v[z] + (1 - v[z]) * (255 - z) / 255 * 1.4)]); salida.append(y)
    return [[round(float(c[min(255, j * 8)]) * 255) for c in salida] for j in range(33)]


