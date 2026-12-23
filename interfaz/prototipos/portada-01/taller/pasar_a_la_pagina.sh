#!/bin/bash
# Pasa las fotos y los lugares del taller (carpeta /tmp/bl) a la página. Las de PC van con las camisetas de ejemplo y, la del comedor, también sola.
cd "$(dirname "$(readlink -f "$0")")/.."
python3 - <<'P'
import json, os
from PIL import Image
t = '// Dónde cae cada carnet en la foto (`vida`, con la camiseta al lado; `blanco`, solo en el medio), de 0 a 1 (arriba a la izquierda, arriba a la derecha, abajo a la izquierda, abajo a la derecha). Lo escribe el taller.\nexport const LUGARES = {\n'
for v in ('pc', 'celular'): t += f"  {v}: {json.dumps(json.load(open(f'/tmp/bl/z-portada-{v}.json')))},\n"
open('medidas.js', 'w').write(t + '};\n')
for m in ('comedor', 'club', 'torneo'):
    for de, a in (('pc-camisetas', 'pc'), ('celular', 'celular'), *([('pc', 'pc-vacia')] if m == 'comedor' else [])):
        f = f'/tmp/bl/r-{m}-{de}.png'
        if os.path.exists(f): Image.open(f).convert('RGB').save(f'imagenes/{m}-{a}.webp', quality=86, method=6)
P
