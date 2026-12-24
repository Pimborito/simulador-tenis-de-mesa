#!/bin/bash
# Pasa las fotos, las piezas sueltas y los lugares del taller (carpeta /tmp/bl) a la página.
cd "$(dirname "$(readlink -f "$0")")/.."
python3 - <<'P'
import glob, json, os
from PIL import Image
B, lee = '/tmp/bl/', lambda f: json.load(open('/tmp/bl/' + f)); VISTAS = ('pc', 'celular'); Z = {v: lee(f'z-portada-{v}.json') for v in VISTAS}
por_vista = lambda clave: '{\n' + ''.join(f'  {v}: {json.dumps(Z[v][clave] if isinstance(clave, str) else {c: Z[v][c] for c in clave})},\n' for v in VISTAS) + '};\n'
t = '// Las medidas de las fotos, de 0 a 1. Las escribe el taller. Los rectángulos apoyados en la mesa van por sus puntas: arriba a la izquierda, arriba a la derecha, abajo a la izquierda y abajo a la derecha.\n\n'
t += '// Dónde cae cada carnet: `vida`, con la camiseta al lado; `blanco`, solo en el medio.\nexport const LUGARES = ' + por_vista(('vida', 'blanco'))
t += '\n// El recuadro de la camiseta de cada lugar en la foto de PC: izquierda, arriba, derecha y abajo.\nexport const CAMISETAS = ' + json.dumps(lee('z-camisetas.json')['recuadros']) + ';\n'
t += '\n// Dónde va, en esas camisetas, el escudo de un club nuevo.\nexport const ESCUDOS = ' + json.dumps(lee('z-camisetas.json')['escudos']) + ';\n'
t += '\n// La cámara: lleva un punto de la mesa (la red cruza en y = 0, `-y` es hacia el que mira) a la foto. (a, b, c) = matriz · (x, y, z, 1) y cae en (a / c, b / c).\nexport const CAMARA = ' + por_vista('camara')
t += '\n// La pelota del comedor: lugar y radio.\nexport const PELOTA = ' + por_vista('pelota')
t += '\n// La cara del tanteador del gran torneo.\nexport const TANTEADOR = {\n' + ''.join(f"  {v}: {json.dumps(lee(f'z-puntos-torneo-{v}.json')['marcador'])},\n" for v in VISTAS) + '};\n'
open('medidas.js', 'w').write(t); os.makedirs('imagenes/camisetas', exist_ok=True)
for m in ('comedor', 'club', 'torneo'):
    for v in VISTAS: Image.open(f'{B}r-{m}-{v}.png').convert('RGB').save(f'imagenes/{m}-{v}.webp', quality=86, method=6)
for v in VISTAS: Image.open(f'{B}r-torneo-{v}-movida.png').convert('RGB').save(f'imagenes/tribuna-{v}.webp', quality=82, method=6)
for v in VISTAS: im = Image.open(f'{B}r-club-{v}-silueta.png').convert('RGBA'); im = im.resize((im.width // 2, im.height // 2)); n = Image.new('RGBA', im.size); n.putalpha(im.getchannel('A')); n.save(f'imagenes/silueta-club-{v}.webp', quality=80, method=6)
for f in glob.glob(B + 'k-*-[123].png'): Image.open(f).save('imagenes/camisetas/' + os.path.basename(f)[2:-4] + '.webp', quality=88, method=6)
for f in ('pelota-comedor', 'pelota-club', 'ventana', 'hojas'): Image.open(f'{B}s-{f}.png').save(f'imagenes/{f}.webp', quality=84, method=6)
P
