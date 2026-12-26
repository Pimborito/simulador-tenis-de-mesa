"""De los renders a lo que usa la página: python3 recortar.py <carpeta de salida> <club>…, o sin clubes para los patrones de `patrones.py`.
Se recorta al ras."""
import glob, sys
from PIL import Image
AL_RAS = (590, 1020)
def de_cerca(club, salida):
    im = Image.open(f'r-camiseta-{club}.png').convert('RGBA'); im = im.crop(im.getchannel('A').point(lambda a: 255 * (a > 8)).getbbox())
    im.resize(AL_RAS, Image.LANCZOS).save(f'{salida}/{club}.webp', quality=86, method=6)
def patrones(salida):
    """La tela y los mapas de `patrones.py`, todos con el mismo recorte. Los mapas van sin pérdida: un borde manchado se vería como otro color."""
    tela = Image.open('r-tela.png').convert('RGBA'); ras = tela.getchannel('A').point(lambda a: 255 * (a > 8)).getbbox()
    tela.crop(ras).resize(AL_RAS, Image.LANCZOS).save(f'{salida}/tela.webp', quality=88, method=6)
    for a in glob.glob('r-patron-*.png'): Image.open(a).convert('RGBA').crop(ras).resize(AL_RAS, Image.LANCZOS).save(f'{salida}/{a[9:-4]}.webp', lossless=True, method=6)
if __name__ == '__main__':
    if len(sys.argv) == 2: patrones(sys.argv[1])
    for club in sys.argv[2:]: de_cerca(club, sys.argv[1])
