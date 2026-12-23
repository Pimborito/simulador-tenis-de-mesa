#!/bin/bash
# Pasa las fotos y las medidas del taller (carpeta /tmp/bl) a la página.
cd /home/claude/simulador-tenis-de-mesa/interfaz/prototipos/portada-01
python3 - <<'P'
import json,os
from PIL import Image
t='// Dónde cae cada carnet en la foto (`vida`, con la camiseta al lado; `blanco`, solo en el medio), de 0 a 1 (arriba a la izquierda, arriba a la derecha, abajo a la izquierda, abajo a la derecha). Lo escribe el taller.\nexport const LUGARES = {\n'
for c in('pc','celular'): t+=f"  {c}: {json.dumps(json.load(open(f'/tmp/bl/z-comedor-{c}.json')))},\n"
open('medidas.js','w').write(t+'};\n')
for c in('pc','celular','pc-vacia','celular-vacia'):
    f=f'/tmp/bl/r-comedor-{c}.png'
    if os.path.exists(f): Image.open(f).convert('RGB').save(f'imagenes/comedor-{c}.webp',quality=86,method=6)
P
