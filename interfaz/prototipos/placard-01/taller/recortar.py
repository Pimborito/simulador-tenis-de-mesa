"""De los renders a lo que usa la página: python3 recortar.py <carpeta de salida> <club>…, o sin clubes para los patrones de `patrones.py`.
De cerca se recorta al ras; las colgadas se funden en el borde, para que no se note dónde se pegan sobre la foto."""
import glob, sys, numpy as np
from PIL import Image
AL_RAS, FUNDIDO = (590, 1020), 14
def de_cerca(club, salida):
    im = Image.open(f'r-camiseta-{club}.png').convert('RGBA'); im = im.crop(im.getchannel('A').point(lambda a: 255 * (a > 8)).getbbox())
    im.resize(AL_RAS, Image.LANCZOS).save(f'{salida}/{club}.webp', quality=86, method=6)
def colgada(cual, club, salida):
    im = Image.open(f'r-{cual}-{club}.png').convert('RGB'); w, h = im.size
    borde = np.minimum(np.minimum(np.arange(w), np.arange(w)[::-1])[None, :], np.minimum(np.arange(h), np.arange(h)[::-1])[:, None])
    im.putalpha(Image.fromarray((np.clip(borde / FUNDIDO, 0, 1) * 255).astype('uint8'))); im.save(f'{salida}/{club}-{cual}.webp', quality=84, method=6)
def patrones(salida):
    """La tela y los mapas de `patrones.py`, todos con el mismo recorte. Los mapas van sin pérdida: un borde manchado se vería como otro color."""
    tela = Image.open('r-tela.png').convert('RGBA'); ras = tela.getchannel('A').point(lambda a: 255 * (a > 8)).getbbox()
    tela.crop(ras).resize(AL_RAS, Image.LANCZOS).save(f'{salida}/tela.webp', quality=88, method=6)
    for a in glob.glob('r-patron-*.png'): Image.open(a).convert('RGBA').crop(ras).resize(AL_RAS, Image.LANCZOS).save(f'{salida}/{a[9:-4]}.webp', lossless=True, method=6)
if __name__ == '__main__':
    if len(sys.argv) == 2: patrones(sys.argv[1])
    for club in sys.argv[2:]:
        de_cerca(club, sys.argv[1])
        if club != 'tmr': colgada('pc', club, sys.argv[1]); colgada('celular', club, sys.argv[1])
