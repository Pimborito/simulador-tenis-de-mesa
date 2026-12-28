#!/bin/bash
# Junta en una carpeta lo que usa la oficina: bash preparar.sh <carpeta>. Después, desde esa carpeta y con un servidor en la raíz del repo (python3 -m http.server 8766):
#   python3 dibujos_de_la_oficina.py; python3 oficina.py pc 1366 26 bordes; python3 oficina.py celular 860 26 bordes      (con `principal`, la otra; unos 7 minutos cada una)
aca=$(cd "$(dirname "$0")" && pwd); p="$aca/../.."; bash "$p"/habitacion-01/taller/preparar.sh "$1"
cp "$aca"/*.py "$p"/portada-01/taller/reglamentaria.py "$1"/; cp "$p"/portada-01/taller/club.py "$1"/salon_del_club.py
