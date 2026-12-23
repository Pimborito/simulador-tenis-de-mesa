# Saca todas las imágenes (una media hora). Antes, copiar acá las piezas de placard-01/taller/. `python3 cruces.py` comprueba que nada se atraviese.
python3 lata.py celular 1290 24 0; for n in 1 2 3 4 5; do python3 lata.py celular 1290 24 $n recorte; done
python3 lata.py pc 2560 24 0; for n in 1 2 3 4 5; do python3 lata.py pc 2560 24 $n recorte; done
for n in 0 1 2 3 4 5; do python3 lata.py heroe $n 900 32; done
