#!/bin/bash
# Junta en una carpeta las piezas de los otros talleres que usa la habitación: bash preparar.sh <carpeta>. Después, desde esa carpeta:
#   python3 afuera.py 1150 64
#   python3 partes.py celular 1290 22 personas; python3 partes.py celular 1290 26 cuarto; python3 partes.py celular 700 24 colores
#   python3 partes.py pc 1920 22 personas; python3 partes.py pc 1920 26 cuarto        (unas dos horas todo, con dos núcleos; si se corta, sigue desde donde estaba)
#   python3 personas.py cuarto pc 1920 18; python3 personas.py cuarto celular 1290 18; python3 personas_a_la_pagina.py <carpeta interfaz/prototipos> cuarto   (las otras edades: una hora)
#   python3 a_la_pagina.py <carpeta interfaz/prototipos>   (con `cuarto` al final, solo el cuarto: la persona queda como estaba, y no hace falta sacarla de nuevo); python3 nubes.py <carpeta interfaz/prototipos/habitacion-01/imagenes>
aca=$(cd "$(dirname "$0")" && pwd); p="$aca/../.."; mkdir -p "$1"
cp "$aca"/*.py "$p"/comun/taller/{taller,escena,paleta,vestir,zapatilla,reloj,patrones,prenda,telas,clubes}.py "$p"/lata-01/taller/lata.py "$p"/lata-01/taller/caida-*.json "$p"/crear-01/taller/{formas,cabeza,cuerpo,pelos,curvas,sombra}.py "$p"/crear-01/taller/originales.json "$p"/comun/identidad/colores.js "$1"/
cp "$aca"/pantalla-de-la-laptop.png "$1"/t-pantalla.png
sed "s#../escudos.js#$p/comun/escudos.js#" "$p"/comun/taller/sacar_escudos.mjs > "$1"/escudos.mjs; cd "$1" && node escudos.mjs && touch caida-*.json
