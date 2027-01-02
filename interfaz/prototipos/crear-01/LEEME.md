# Crear 01

Crear al jugador, a donde lleva "Vida nueva" de Portada 01. Dos pasos: cómo es (`vistas/comoEs.js`) y quién es (`vistas/quienEs.js`); se abre desde `juego-01/` (`?pantalla=crear&paso=2`, en el segundo). Las opciones salen de `estado.opciones` del motor y "Empezar" crea la vida (`nuevaPartida`), la guarda en el primer lugar libre de la mesa y entra directo a su habitación. Con los tres lugares ocupados avisa y no deja empezar.

Desde el final de una vida (`legado-01/`) llega con quién sigue (`{ renacer, modo }`): la vida nueva se arma sobre el mismo mundo y ocupa el mismo lugar de la mesa (`vidas.renacer`); con un heredero, lo que hereda está en `heredado.js`.

- "Al azar" le pide al motor una vida cualquiera en otra partida (`sortear.js`) y toma lo que inventó. Siempre hay una ya inventada y pintada, porque al motor le lleva un rato.
- La familia no se elige: es la que toca (`proximaVida`), con su beneficio y su contra; la del heredero sale del patrimonio que dejó el anterior y así se dice. El club se elige en un cartel con las zonas y los suyos (`vistas/clubes.js`): tamaño y cuota, sin decir que uno sea mejor, porque en el motor casi no cambia el nivel.
- La edad sale de cómo empieza (10, 15, o 20 y más); al cambiarla se vuelve a pedir `proximaVida`, porque cambia la plata que queda.
- La persona se dibuja con `../comun/persona/`, que sirve para cualquier pantalla.

## taller/

De dónde salen las piezas de la persona. Con Blender por pip (`bpy`): `formas.py` (con qué se modela), `cuerpo.py`, `cabeza.py`, `pelos.py` y `escena.py` (cámara, luz y fotos). El modelo es el de Contextura 10 y Plantel 07 (GPT); `originales.json` guarda los seis peinados que hizo, mechón por mechón.

1. `python3 piezas.py <carpeta> 0 2` y `… 1 2` a la vez: las 108 fotos (una hora). Lo que ya está no se repite; `--rapida` prueba algunas en chico.
2. `python3 curvas.py <carpeta>`: de qué color queda cada luz con cada piel, pelo y color de club (quince minutos).
3. `python3 a_la_pagina.py <piezas> <carpeta>/curvas.json`: recorta y comprime todo en `../comun/persona/`.

También se puede empezar **de ayudante** (cuarta opción de "Cómo empieza"): se elige el pasado, no hay familia ni cuota, y al empezar se elige el tipo de entrenador (`../tipo-01/`), que es cuando la vida se guarda.
