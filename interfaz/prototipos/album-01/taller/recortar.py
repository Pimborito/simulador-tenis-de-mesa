"""Pasa lo que sale de Blender a las imágenes del álbum: recorta cada figurita a lo que ocupa, la centra en un cuadrado y la guarda en webp.
Uso, en la carpeta de los renders: python3 recortar.py <carpeta imagenes> [solo-figuritas]"""
import glob, os, sys
from PIL import Image

LADO = 640; AIRE = .02
CUELGAN = {'campeonNacional', 'oroInternacional', 'medallaInternacional', 'medallaConLaSeleccion', 'orosConLaSeleccion', 'medallaOlimpicaConLaSeleccion', 'dinastiaDeCampeones', 'medalla_oro', 'medalla_plata', 'medalla_bronce'}  # la cinta llega hasta arriba
destino = sys.argv[1]; os.makedirs(f'{destino}/figuritas', exist_ok=True)
for archivo in glob.glob('f-*.png'):
    nombre = archivo[2:-4]; im = Image.open(archivo).convert('RGBA'); caja = im.getchannel('A').point(lambda a: 255 if a > 12 else 0).getbbox(); im = im.crop(caja)
    lado = round(max(im.size) * (1 + 2 * AIRE)); o = Image.new('RGBA', (lado, lado)); o.paste(im, ((lado - im.width) // 2, 0 if nombre in CUELGAN else (lado - im.height) // 2))
    o.resize((LADO, LADO), Image.LANCZOS).save(f'{destino}/figuritas/{nombre.replace("_", "-")}.webp', quality=86, method=6)
if len(sys.argv) < 3:
    Image.open('a-mesa.png').convert('RGB').save(f'{destino}/mesa.webp', quality=80, method=6)
    Image.open('a-album.png').save(f'{destino}/album.webp', quality=88, method=6); Image.open('a-sobre.png').save(f'{destino}/sobre.webp', quality=88, method=6)
