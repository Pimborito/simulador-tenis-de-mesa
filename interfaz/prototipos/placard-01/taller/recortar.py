"""De los renders a lo que usa la página: python3 recortar.py <carpeta de salida> <club>…
De cerca se recorta al ras; las colgadas se funden en el borde, para que no se note dónde se pegan sobre la foto."""
import sys, numpy as np
from PIL import Image
AL_RAS, FUNDIDO = (590, 1020), 14
def de_cerca(club, salida):
    im = Image.open(f'r-camiseta-{club}.png').convert('RGBA'); im = im.crop(im.getchannel('A').point(lambda a: 255 * (a > 8)).getbbox())
    im.resize(AL_RAS, Image.LANCZOS).save(f'{salida}/{club}.webp', quality=86, method=6)
def colgada(cual, club, salida):
    im = Image.open(f'r-{cual}-{club}.png').convert('RGB'); w, h = im.size
    borde = np.minimum(np.minimum(np.arange(w), np.arange(w)[::-1])[None, :], np.minimum(np.arange(h), np.arange(h)[::-1])[:, None])
    im.putalpha(Image.fromarray((np.clip(borde / FUNDIDO, 0, 1) * 255).astype('uint8'))); im.save(f'{salida}/{club}-{cual}.webp', quality=84, method=6)
if __name__ == '__main__':
    for club in sys.argv[2:]:
        de_cerca(club, sys.argv[1])
        if club != 'tmr': colgada('pc', club, sys.argv[1]); colgada('celular', club, sys.argv[1])
