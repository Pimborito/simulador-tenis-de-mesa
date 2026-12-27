"""Cuánto oscurece el pelo al cuerpo o a la cabeza."""
import cv2, numpy as np

luz = lambda x: x[..., 0] * .3 + x[..., 1] * .59 + x[..., 2] * .11


def sombra_del_pelo(con, sin):
    """`con` y `sin`: las dos fotos, de 0 a 1. Devuelve por cuánto hay que multiplicar cada punto."""
    vale = ((con[..., 3] > .9) & (sin[..., 3] > .9) & (luz(sin) > .04)).astype(np.float32); s = np.clip(luz(con) / np.maximum(luz(sin), .02), 0, 1)
    # donde no llega luz (el cuello, adentro de la cabeza) no hay sombra que medir. Afuera de la silueta sigue la sombra más cercana: así sirve también para las otras caras
    for radio in (2, 4, 8, 16, 32):
        borroso = lambda a: cv2.blur(a.astype(np.float32), (radio * 2 + 1,) * 2); p = borroso(vale); s = np.where(vale > 0, s, np.where(p > .02, borroso(s * vale) / np.maximum(p, 1e-4), 1)); vale = np.maximum(vale, (p > .02).astype(np.float32))
    return s
