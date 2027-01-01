#!/bin/sh
# Arma una carpeta de trabajo para dibujar el salón: sh preparar.sh <carpeta>. Usa las piezas del taller de la oficina.
set -e
aqui="$(cd "$(dirname "$0")" && pwd)"
bash "$aqui/../../oficina-01/taller/preparar.sh" "$1"
cp "$aqui"/*.py "$1"/
# El escudo del cartel y el de la pared van en blanco: la pantalla pone encima el del club de cada partida.
python3 -c "from PIL import Image; Image.new('RGBA', (8, 8), (0, 0, 0, 0)).save('$1/t-escudo.png')"
