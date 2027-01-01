"""Arma cada etapa poniendo sus piezas sobre el local, como lo va a hacer la pantalla del juego, y le pone los cartelitos.

    python3 armar.py [celular] [pc]     → muestra-<etapa>-<vista>.png, y la cantina si está dibujada
"""
import glob, json, os, sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFont
from etapas import ETAPAS

FONDO = (34, 23, 18)
LUZ_VIEJA = (235, 212, 181)   # por cuánto se multiplica cada pieza antes de cambiar las luces
VELO, BORDE_SUAVE = 14, 10   # cuánto se le resta a lo transparente y en cuántos píxeles se desvanece el borde
LETRA = [f for f in glob.glob('/usr/share/fonts/**/*Bold*.ttf', recursive=True) if 'Sans' in f][0]


def _limpia(im):
    """La sombra de cada pieza deja un velo tenue en todo su recorte: se le saca y se desvanece hacia los bordes, para que no se
    vea el rectángulo. Lo macizo queda igual."""
    a = np.asarray(im.getchannel('A'), float); a = np.clip((a - VELO) * 255 / (255 - VELO), 0, 255)
    alto, ancho = a.shape
    fila = np.minimum(np.arange(alto), np.arange(alto)[::-1]); columna = np.minimum(np.arange(ancho), np.arange(ancho)[::-1])
    rampa = np.clip(np.minimum(fila[:, None], columna[None, :]) / BORDE_SUAVE, 0, 1)
    a = np.where(a < 110, a * rampa, a); im.putalpha(Image.fromarray(a.round().astype(np.uint8))); return im


def _con_luz_vieja(im):
    rgb = ImageChops.multiply(im.convert('RGB'), Image.new('RGB', im.size, LUZ_VIEJA)); rgb.putalpha(im.getchannel('A')); return rgb


def _orden(datos, nombre):
    """Primero la calle; después de atrás para adelante, y quien está en un lugar, justo después del lugar."""
    p = datos['piezas'][nombre]
    return (p['capa'], -datos['piezas'][p['sobre']]['frente'], 1) if p['sobre'] else (p['capa'], -p['frente'], 0)


def _letrero(d, x, y, texto, letra, ancho_total):
    w = d.textlength(texto, font=letra); m = letra.size * .65; x = min(max(x, w / 2 + m + 6), ancho_total - w / 2 - m - 6)
    d.rounded_rectangle((x - w / 2 - m, y - letra.size * .9, x + w / 2 + m, y + letra.size * .9), 10, fill=(243, 231, 205, 245), outline=(122, 31, 61, 255), width=3)
    d.text((x, y), texto, font=letra, fill=(122, 31, 61, 255), anchor='mm')


def armar(vista, etapa):
    with open(f'piezas-{vista}.json') as f: datos = json.load(f)
    e = ETAPAS[etapa]; base, sueltas = e['piezas'][0], e['piezas'][1:]
    lienzo = Image.new('RGBA', (datos['ancho'], datos['alto']), FONDO + (255,)); lienzo.alpha_composite(Image.open(f'p-{vista}-{base}.png').convert('RGBA'))
    for nombre in sorted(sueltas, key=lambda n: _orden(datos, n)):
        p = datos['piezas'][nombre]; im = _limpia(Image.open(p['archivo']).convert('RGBA'))
        if e['viejo']: im = _con_luz_vieja(im)
        lienzo.alpha_composite(im, (p['x'], p['y']))
    d = ImageDraw.Draw(lienzo); grande = 21 if vista == 'celular' else 19
    for donde, texto in e['letreros']:
        letra = ImageFont.truetype(LETRA, grande if donde.startswith('obra-') else round(grande * .8))
        _letrero(d, *datos['letreros'][donde], texto, letra, datos['ancho'])
    lienzo.convert('RGB').save(f'muestra-{etapa}-{vista}.png')


def armar_cantina(vista):
    im = Image.open(f'salon-{vista}-cantina.png').convert('RGBA'); base = Image.new('RGBA', im.size, FONDO + (255,)); base.alpha_composite(im)
    base.convert('RGB').save(f'muestra-acercamiento-cantina-{vista}.png')


if __name__ == '__main__':
    for vista in sys.argv[1:] or ('celular', 'pc'):
        if os.path.exists(f'piezas-{vista}.json'):
            for etapa in ETAPAS: armar(vista, etapa)
        if os.path.exists(f'salon-{vista}-cantina.png'): armar_cantina(vista)
