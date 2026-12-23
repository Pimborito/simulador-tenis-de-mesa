# Taller de imágenes del placard

Los objetos en 3D, hechos con código en Blender (`pip install bpy cairocffi cairosvg scipy matplotlib`). El juego no usa nada de esta carpeta: solo sirve para volver a sacar las imágenes.

Uso, desde esta carpeta:

1. `node sacar_escudos.mjs` (el escudo de cada club, de `../../comun/escudos.js`).
2. `gcc -O3 -march=native -ffast-math -shared -fPIC tela.c -o tela.so -lm` y `python3 telas.py` (las camisetas de Berazategui y las tres viejas) y `python3 clubes.py` (las de los demás clubes y la lisa).
3. Las telas que caen sobre la percha (tamaño de malla, cuadros, viento, semilla, dureza): `python3 prenda.py tela-e.npz .0062 200 3.5 3 2e-6`, `tela-b.npz .0095 200 7 8 8e-6`, `tela-c.npz .0095 200 5 11 5e-6` y `tela-d.npz .0095 200 6 21 3e-6`.
4. Los objetos de cerca: `python3 vestir.py tela-e.npz 1100 64 <club>…`, `python3 zapatilla.py 1200 64`, `python3 paleta.py 1000 64`, `python3 reloj.py 1000 64`. Se recortan al ras y se pasan a webp.
5. El placard: `python3 escena.py pc 2560 48` y `python3 escena.py celular 1290 48` (unos 11 minutos cada uno). También escribe `z-pc.json` y `z-celular.json`: dónde cae cada objeto, para `estilos/placard.css` y `estilos/reloj.css`.
6. Lo que cambia en el placard con cada club: `python3 escena.py pc 2560 48 <club>…` y `python3 escena.py celular 1290 48 <club>…` (unos 3 minutos por club y tamaño).
7. `python3 recortar.py ../imagenes/camisetas <club>…` deja las tres imágenes de cada uno.

Para la camiseta de otro club alcanza con sumarlo a `CLUBES` de `clubes.py` y su escudo a `comun/escudos.js`: el molde y la caída son los mismos.
