#!/bin/sh
# Arma una carpeta de trabajo para dibujar la escuelita: sh preparar.sh <carpeta>. Usa las piezas del taller del salón.
set -e
aqui="$(cd "$(dirname "$0")" && pwd)"
sh "$aqui/../../salon-01/taller/preparar.sh" "$1"
cp "$aqui"/*.py "$1"/
cp "$aqui/../../crear-01/taller/escena.py" "$1"/escena_del_personaje.py
