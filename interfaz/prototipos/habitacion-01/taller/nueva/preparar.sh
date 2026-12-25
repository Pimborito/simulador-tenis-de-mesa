#!/bin/bash
# Junta en una carpeta las piezas que usa el cuarto: bash preparar.sh <carpeta>. Después, desde esa carpeta:
#   python3 pieza.py celular 1290 28 bordes && python3 componer.py celular laptop,celular   (unos 10 minutos cada vista; la otra es `pc 1920`; `cuarto.py` saca la maqueta en lugar de la pieza por dentro)
# Falta t-pantalla.png: una captura de la pantalla de la laptop del juego.
aca=$(cd "$(dirname "$0")" && pwd); p="$aca/../../.."; mkdir -p "$1"
cp "$aca"/*.py "$p"/placard-01/taller/{taller,escena,paleta,vestir,zapatilla,reloj,patrones,prenda,telas,clubes}.py "$p"/lata-01/taller/lata.py "$p"/lata-01/taller/caida-*.json "$p"/crear-01/taller/{formas,cabeza,cuerpo,pelos,curvas}.py "$p"/crear-01/taller/originales.json "$1"/
sed "s#../../comun/escudos.js#$p/comun/escudos.js#" "$p"/placard-01/taller/sacar_escudos.mjs > "$1"/escudos.mjs; cd "$1" && node escudos.mjs && touch caida-*.json
