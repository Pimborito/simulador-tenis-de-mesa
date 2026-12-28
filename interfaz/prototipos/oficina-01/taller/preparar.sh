#!/bin/bash
# Junta en una carpeta lo que usa la oficina: bash preparar.sh <carpeta>. Después, desde esa carpeta y con un servidor en la raíz del repo (python3 -m http.server 8766):
#   python3 dibujos_de_la_oficina.py
#   python3 personas.py oficina pc 1920 18; python3 personas.py oficina celular 1290 18; python3 personas_a_la_pagina.py <carpeta interfaz/prototipos> oficina      (unas dos horas; si se corta, sigue)
#   python3 partes.py celular 1290 26; python3 partes.py celular 1290 26 principal; python3 partes.py pc 1920 26; python3 partes.py pc 1920 26 principal
#   python3 a_la_pagina.py <carpeta interfaz/prototipos>
# Para mirar una oficina entera con una persona de muestra: python3 oficina.py pc 1366 26 bordes (o `celular 860`; con `principal`, la otra).
aca=$(cd "$(dirname "$0")" && pwd); p="$aca/../.."; bash "$p"/habitacion-01/taller/preparar.sh "$1"
cp "$aca"/*.py "$p"/portada-01/taller/reglamentaria.py "$1"/; cp "$p"/portada-01/taller/club.py "$1"/salon_del_club.py
