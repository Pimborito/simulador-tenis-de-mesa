"""Pasa las piezas dibujadas a la pantalla: cada una a webp, sin el velo de la sombra ni bordes duros y recortada a lo que tiene, y `medidas.js`.

    python3 al_juego.py <carpeta de cada vista>…     (cada una con su piezas-<vista>.json y sus p-<vista>-*.png)
"""
import os, sys, json, shutil
import numpy as np
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
SALON = os.path.dirname(AQUI)
VELO = 14          # la transparencia que es solo ruido de la sombra
BORDE_SUAVE = 10   # en cuántos píxeles se apaga la sombra que llega al borde del recorte
CALIDAD = dict(base=82, pieza=78)
FONDO = (34, 23, 18, 255)   # lo de afuera del local: el mismo color que la pantalla (estilos/salon.css)


def limpia(imagen):
    datos = np.array(imagen.convert('RGBA')).astype(np.float32); a = datos[:, :, 3]
    a = np.clip((a - VELO) * 255 / (255 - VELO), 0, 255)
    alto, ancho = a.shape; yy, xx = np.mgrid[0:alto, 0:ancho]
    rampa = np.clip(np.minimum.reduce((xx, yy, ancho - 1 - xx, alto - 1 - yy)) / BORDE_SUAVE, 0, 1)
    datos[:, :, 3] = np.where(a < 110, a * rampa, a)   # solo la sombra: lo firme no se apaga
    return Image.fromarray(datos.round().astype(np.uint8), 'RGBA')


def pasar(carpeta):
    manifiesto = [f for f in os.listdir(carpeta) if f.startswith('piezas-') and f.endswith('.json')]
    assert len(manifiesto) == 1, f'en {carpeta} tiene que haber un solo piezas-<vista>.json'
    vista = manifiesto[0][len('piezas-'):-len('.json')]
    with open(os.path.join(carpeta, manifiesto[0])) as f: medidas = json.load(f)
    salida = os.path.join(SALON, 'imagenes', vista); shutil.rmtree(salida, ignore_errors=True); os.makedirs(salida)
    for base in ('base-vieja', 'base-nueva'):
        imagen = Image.open(os.path.join(carpeta, f'p-{vista}-{base}.png')).convert('RGBA')
        Image.alpha_composite(Image.new('RGBA', imagen.size, FONDO), imagen).convert('RGB').save(os.path.join(salida, f'{base}.webp'), quality=CALIDAD['base'], method=6)
    piezas = {}
    for nombre, p in medidas['piezas'].items():
        imagen = limpia(Image.open(os.path.join(carpeta, p['archivo']))); caja = imagen.getchannel('A').getbbox() or (0, 0, 1, 1)
        imagen.crop(caja).save(os.path.join(salida, f'{nombre}.webp'), quality=CALIDAD['pieza'], alpha_quality=80, method=6)
        piezas[nombre] = dict(x=p['x'] + caja[0], y=p['y'] + caja[1], frente=round(p['frente'], 3), capa=p['capa'], **({'sobre': p['sobre']} if p['sobre'] else {}))
    peso = sum(os.path.getsize(os.path.join(salida, f)) for f in os.listdir(salida))
    print(f'{vista}: {len(piezas)} piezas, {peso / 1e6:.1f} MB')
    return vista, {**medidas, 'piezas': piezas}


if __name__ == '__main__':
    todas = dict(pasar(c) for c in sys.argv[1:])
    with open(os.path.join(SALON, 'medidas.js'), 'w') as f:
        f.write('// Dónde va cada pieza del dibujo del salón, en píxeles de su vista. Lo escribe `taller/al_juego.py`: no se toca a mano.\n\n')
        f.write(f'export const MEDIDAS = {json.dumps(todas, separators=(",", ":"))};\n')
