"""Pone cada imagen sobre el fondo del juego, con el cartel de la obra donde corresponde. Se corre en la carpeta de trabajo, después de salon.py."""
import glob, json, os
from PIL import Image, ImageDraw, ImageFont

FONDO = (34, 23, 18)
NOMBRES = dict(inicial='recien-empezado', mejorado='muy-mejorado', cantina='acercamiento-cantina')
LETRA = [f for f in glob.glob('/usr/share/fonts/**/*Bold*.ttf', recursive=True) if 'Sans' in f][0]

for vista in ('celular', 'pc'):
    for estado, nombre in NOMBRES.items():
        origen = f'salon-{vista}-{estado}.png'
        if not os.path.exists(origen): continue
        im = Image.open(origen).convert('RGBA'); base = Image.new('RGBA', im.size, FONDO + (255,)); base.alpha_composite(im)
        with open(f'salon-{vista}-{estado}.json') as f: marcas = json.load(f)
        if 'obra' in marcas:
            d = ImageDraw.Draw(base); ancho, alto = base.size; texto = 'En obra · faltan 3 semanas'
            letra = ImageFont.truetype(LETRA, 22 if vista == 'celular' else 19); w = d.textlength(texto, font=letra); x, y = marcas['obra'][0] * ancho, marcas['obra'][1] * alto
            d.rounded_rectangle((x - w / 2 - 14, y - 20, x + w / 2 + 14, y + 20), 10, fill=(243, 231, 205, 245), outline=(122, 31, 61, 255), width=3)
            d.text((x, y), texto, font=letra, fill=(122, 31, 61, 255), anchor='mm')
        base.convert('RGB').save(f'muestra-{nombre}-{vista}.png')
