#!/bin/sh
# Rehace el departamento, la casa y el auto (unos minutos). Uso: sh bienes.sh <carpeta de trabajo>
set -e
aca=$(cd "$(dirname "$0")" && pwd); mkdir -p "$1"; cp "$aca"/../../placard-01/taller/*.py "$1"; cp "$aca"/../../album-01/taller/*.py "$aca"/bienes.py "$1"; cd "$1"
python3 bienes.py 900 80; mv departamento.webp casa.webp auto.webp "$aca/../imagenes/"
