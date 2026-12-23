#!/bin/sh
# Rehace todas las imágenes del álbum (una hora con dos núcleos). Uso: sh sacar_todo.sh <carpeta de trabajo>
set -e
aca=$(cd "$(dirname "$0")" && pwd); mkdir -p "$1"; cp "$aca"/../../placard-01/taller/* "$aca"/*.py "$aca"/land-110m.json "$1"; cd "$1"
python3 figuritas.py 720 40
python3 album.py mesa 2560 48; python3 album.py album 2500 64; python3 album.py sobre 960 64
python3 recortar.py "$aca/../imagenes"
