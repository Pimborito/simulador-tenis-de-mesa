# Taller de imágenes del placard

Los objetos en 3D, hechos con código en Blender (`pip install bpy cairocffi cairosvg scipy matplotlib`). El juego no usa nada de esta carpeta: solo sirve para volver a sacar las imágenes.

Uso, desde esta carpeta:

1. `gcc -O3 -march=native -ffast-math -shared -fPIC tela.c -o tela.so -lm` y `python3 telas.py` (los dibujos de las camisetas).
2. Las telas que caen sobre la percha (tamaño de malla, cuadros, viento, semilla, dureza): `python3 prenda.py tela-e.npz .0062 200 3.5 3 2e-6`, `tela-b.npz .0095 200 7 8 8e-6`, `tela-c.npz .0095 200 5 11 5e-6` y `tela-d.npz .0095 200 6 21 3e-6`.
3. Los objetos de cerca: `python3 vestir.py tela-e.npz r-a.png 1100 64`, `python3 zapatilla.py 1200 64`, `python3 paleta.py 1000 64`, `python3 reloj.py 1000 64`. Se recortan al ras y se pasan a webp.
4. El placard: `python3 escena.py pc 2560 48` y `python3 escena.py celular 1290 48` (unos 11 minutos cada uno). También escribe `z-pc.json` y `z-celular.json`: dónde cae cada objeto, para `estilos/placard.css` y `estilos/reloj.css`.

Para la camiseta de otro club alcanza con otro dibujo en `telas.py`: el molde y la caída son los mismos.
