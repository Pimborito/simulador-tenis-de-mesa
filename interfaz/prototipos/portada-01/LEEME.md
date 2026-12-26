# Portada 01: la pantalla principal

Elegir, empezar, continuar o borrar una vida, y los ajustes. Se abre desde `juego-01/`. Funciona con las vidas guardadas en el navegador (`comun/vidas/`): tocar un carnet o "Continuar" lleva a su habitación y un lugar en blanco, a `crear-01/`.

- La mesa sale de hasta dónde llegó la última vida que se guardó (`hastaDonde` de la API). `?prueba=comedor|club|torneo|vacia` muestra cada una con vidas inventadas que no se abren.
- `vistas/`: el carnet (`vida.js`) y los carteles de borrar y de ajustes (`carteles.js`).
- `pantalla.js` arma la pantalla; `camisetas.js`, las camisetas dobladas (solo en PC); `geometria.js` lleva un punto de la mesa a la pantalla; `medidas.js` lo escribe el taller.
- `movimiento/`: la pelota y la luz del comedor, la pelota perdida y el tubo del club, la tribuna, los flashes y el tanteador del torneo, y la profundidad de las tres. Con "reducir movimiento" queda todo quieto.
- `prueba/`: las vidas inventadas y los botones para cambiar de mesa, que no van en el juego, y `acomodo.py`, que controla que los carnets queden en su lugar aunque los estilos o el tamaño lleguen tarde.

## Taller (Blender)

En `/tmp/bl`, con enlaces a los `.py` de este taller y de los de `comun/taller` y `lata-01`, y `PYTHONPATH=/tmp/bl`:

- `portada.py <mesa> <vista> <ancho> <muestras>`: cada foto. Las finales: 2560 (PC) y 1290 (celular), 56 muestras, unos 9 minutos cada una. Con `movida`, la tribuna en otro momento; con `silueta`, lo que tapa a la pelota perdida.
- `camisetas.py 2560 40 <club>…` y `camisetas_para_armar.py 2560 40`: las dobladas del catálogo y las de los clubes nuevos (tela gris y un mapa por patrón).
- `piezas_sueltas.py`: la pelota y la luz de la ventana.
- `pasar_a_la_pagina.sh`: las pasa a `imagenes/` y escribe `medidas.js` (tarda unos 5 minutos).
