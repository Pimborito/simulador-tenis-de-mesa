# Portada 01: la pantalla principal

Elegir, empezar o continuar una vida. Es un prototipo: las vidas son de ejemplo y los botones todavía no hacen nada.

- `index.html` · `?mesa=comedor|club|torneo` cambia la mesa, `?vacia` es la primera vez que se abre el juego y `?nuevo` pone una vida en un club que no es del catálogo.
- `principal.js` arma la pantalla; `camisetas.js`, las camisetas dobladas (solo en PC); `geometria.js` lleva un punto de la mesa a la pantalla; `medidas.js` lo escribe el taller.
- `movimiento/`: la pelota y la luz del comedor, la pelota perdida y el tubo del club, la tribuna, los flashes y el tanteador del torneo, y la profundidad de las tres. Con "reducir movimiento" queda todo quieto.
- `prueba/selector.js`: los botones para cambiar de mesa. No van en el juego.

## Taller (Blender)

En `/tmp/bl`, con enlaces a los `.py` de este taller y de los de `placard-01` y `lata-01`, y `PYTHONPATH=/tmp/bl`:

- `portada.py <mesa> <vista> <ancho> <muestras>`: cada foto. Las finales: 2560 (PC) y 1290 (celular), 56 muestras, unos 9 minutos cada una. Con `movida`, la tribuna en otro momento; con `silueta`, lo que tapa a la pelota perdida.
- `camisetas.py 2560 40 <club>…` y `camisetas_para_armar.py 2560 40`: las dobladas del catálogo y las de los clubes nuevos (tela gris y un mapa por patrón).
- `piezas_sueltas.py`: la pelota y la luz de la ventana.
- `pasar_a_la_pagina.sh`: las pasa a `imagenes/` y escribe `medidas.js` (tarda unos 5 minutos).
