#!/bin/bash
# Pasa las fotos, las camisetas y los lugares del taller (carpeta /tmp/bl) a la página.
cd "$(dirname "$(readlink -f "$0")")/.."
python3 - <<'P'
import glob, json, os
from PIL import Image
t = '// Dónde cae cada carnet en la foto (`vida`, con la camiseta al lado; `blanco`, solo en el medio), de 0 a 1 (arriba a la izquierda, arriba a la derecha, abajo a la izquierda, abajo a la derecha). Lo escribe el taller.\nexport const LUGARES = {\n'
for v in ('pc', 'celular'): t += f"  {v}: {json.dumps(json.load(open(f'/tmp/bl/z-portada-{v}.json')))},\n"
t += '};\n\n// El recuadro de la camiseta de cada lugar en la foto de PC: izquierda, arriba, derecha y abajo.\nexport const CAMISETAS = ' + json.dumps(json.load(open('/tmp/bl/z-camisetas.json'))) + ';\n'
open('medidas.js', 'w').write(t)
for m in ('comedor', 'club', 'torneo'):
    for v in ('pc', 'celular'): Image.open(f'/tmp/bl/r-{m}-{v}.png').convert('RGB').save(f'imagenes/{m}-{v}.webp', quality=86, method=6)
os.makedirs('imagenes/camisetas', exist_ok=True)
for f in glob.glob('/tmp/bl/k-*-[123].png'):
    Image.open(f).save('imagenes/camisetas/' + os.path.basename(f)[2:-4] + '.webp', quality=88, method=6)
P
