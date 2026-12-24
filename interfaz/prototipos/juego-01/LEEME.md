# Juego 01: todo en una página

Las pantallas conectadas, con una sola partida. El motor arranca una vez, al abrir, y las pantallas se cambian adentro con un fundido corto: la nueva se prepara con la anterior todavía a la vista.

- `principal.js`: qué pantallas hay, el paso de una a otra (`ir`) y la dirección, que recuerda dónde se está (`?pantalla=habitacion&vida=2`) para que ande el botón de volver del celular.
- `trabajador.js`: el único trabajador, con los mensajes propios de las pantallas.
- `?prueba=comedor|club|torneo|vacia` muestra las mesas con vidas inventadas.

## Sumar una pantalla

Su carpeta exporta `pantalla` desde `pantalla.js` y se anota en `PANTALLAS`:

- `hojas`: sus hojas de estilo, `{ href, media }` (`media` es opcional). Una puede ser de varias pantallas. Solo valen mientras se ve, así que no se pisan con las de otra. `cuerpo`: el HTML con que arranca.
- `preparar({ vidas, datos })`: pide los datos y baja las fotos; devuelve lo que necesita `montar`. Si tira un error, se va a la pantalla principal y se lo muestra.
- `montar(modelo, { vidas, ir, volver, senal })`: la dibuja. `volver` va a la pantalla de donde se vino sin sumar pasos al botón de volver del celular; si `montar` devuelve `alVolver`, ese botón le pregunta primero (`true`: se resolvió adentro). Lo que quede andando (escuchas, relojes, cuadros) termina con `senal`.
- Con `montar` corriendo la pantalla está congelada: lo pesado va antes, en `preparar`, o en un trabajador aparte. Todo botón responde en el momento (`.tocado`, en `comun/objetos/base.css`, lo deja apretado hasta que aparece lo que abre).
- `comun/pantalla/`: lo que comparten (`fotos.js`, `avisar.js`, `guardar.js` para guardar sin hacer esperar, y `suelta.js` para abrir una pantalla sola con sus casos de prueba).
- `adelantar({ vidas })`: lo que conviene tener listo de antes, y `despues`: a cuáles se suele ir desde ella.
