#!/bin/sh
# Arma una carpeta de trabajo para dibujar el salón: sh preparar.sh <carpeta>. Usa las piezas del taller de la oficina.
set -e
aqui="$(cd "$(dirname "$0")" && pwd)"
bash "$aqui/../../oficina-01/taller/preparar.sh" "$1"
cp "$aqui"/*.py "$1"/
