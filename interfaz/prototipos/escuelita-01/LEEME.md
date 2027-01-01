# Escuelita 01 · la escuelita de barrio

En el juego desde el 1/1/2027. La segunda hoja de la pizarra (`pizarra-01/`), al lado de «Mis alumnos». Suelta: `pizarra-01/?caso=sinEscuelita|escuelitaNueva|escuelitaEnMarcha|escuelitaLlena`.

## Qué se ve
- Un patio de barrio visto desde arriba: parado en el celular y apaisado en la PC. Sin abrir, está abandonado.
- Crece con los chicos: de una mesa y una de cocina a tres mesas, con conos, rayuela y merienda.
- Se pone lindo con el nombre que se hace en el barrio: primero la cancha, después el mural y los banderines, y al final los vecinos en la vereda.
- Quien da la clase es el entrenador del usuario, con su aspecto y su edad.
- Al costado (abajo en el celular): cuántos chicos, qué tan conocida es y cuánto cuesta. Si apareció un chico con talento, arriba de todo.

Las fichas: el volante para abrirla, las clases (días, nombre, cerrarla), el chico con talento y los que pasaron. Todo se hace en el momento.

## Archivos
| Archivo | Qué tiene |
|---|---|
| `datos.js` | de lo que contesta la API a lo que se muestra |
| `piezas.js` | qué piezas del patio tiene una escuelita |
| `dibujo.js` | junta las piezas en un lienzo, con el entrenador |
| `medidas.js` | dónde va cada pieza (lo escribe el taller) |
| `vistas/patio.js` | el patio y la tarjeta de cómo viene |
| `vistas/fichas.js` | las fichas |
| `acciones.js` | lo que hace cada botón |
| `taller/` | cómo se dibuja (Blender). `sh preparar.sh <carpeta>`; en ella, `python3 piezas_del_patio.py <vista> <ancho> <muestras>` y `python3 entrenador.py <vista> <muestras>`; desde el repo, `python3 al_juego.py <carpeta>` |

El entrenador se dibuja de a tandas (unas 30 piezas por vez): todas juntas no entran en la memoria.
Las partes del entrenador quedan con las demás personas, en `comun/persona/sentado/patio-<vista>/`.
