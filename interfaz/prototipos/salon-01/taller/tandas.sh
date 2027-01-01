#!/bin/sh
# Dibuja todas las piezas de una vista por tandas, cada una en su proceso: sh tandas.sh <carpeta ya preparada> <celular|pc> <ancho> <muestras>
# La gente va en tandas chicas porque con muchos personajes en la escena armar cada uno tarda cada vez más. Las dos vistas pueden
# correr a la vez, cada una en su carpeta.
cd "$1" || exit 1
fallas=0
for tanda in \
  'base-*,calle-*,obra-*,vacio-*,mesa-*,centro*,afiches,bombita,gotera,secretaria,banco,perro,vestuario,video,cantina,visitantes,kine,gimnasio,lanzabolas' \
  'gente-mesa-0,gente-mesa-1,gente-mesa-2,gente-mesa-3,gente-mesa-4,gente-mesa-5,gente-mesa-6,gente-mesa-7' \
  'gente-mesa-8,gente-mesa-9,gente-mesa-10,gente-mesa-11,gente-mesa-12,gente-mesa-13,gente-mesa-14,gente-mesa-15,clase-*' \
  'gente-obra-*,gente-secretaria,gente-banco,gente-entrada,gente-centro' \
  'gente-cantina,gente-vestuario,gente-video,gente-visitantes,gente-kine,gente-gimnasio,gente-lanzabolas'
do
  python3 -u salon.py "$2" piezas "$3" "$4" "$tanda" >> "r-$2.log" 2>&1 || fallas=$((fallas + 1))
  echo "$2: lista una tanda ($(grep -c '^dibujada' "r-$2.log") piezas)"
done
echo "$2: terminó con $fallas fallas"
