# Partido jugable (prueba)

Dos maneras de jugar el mismo partido, sueltas del juego: **en la mesa** de la portada (se mueven la pelota y las dos paletas, y hay que leer el saque) y **en el cuaderno** (cada
golpe se dibuja con lápiz). Sirve para decidir cómo se juegan los partidos sin animar personajes. No cambia nada del juego ni se publica con él.

- El partido es el del motor (`js/partido.js`): dos jugadores parejos inventados, al mejor de 5. Contestar rehace el partido con la misma semilla, como `api/enVivo.js`.
- `js/juego.js` lleva el orden y no sabe dibujar; `js/mesa/` y `js/cuaderno/` son las dos vistas y cumplen el mismo contrato.
- Se muestran hasta 6 golpes (8 saques): los que mejor le quedan a la pelota, con uno de cada riesgo.
- Si se lee mal el saque, los consejos de cada golpe son los de la pelota que uno creyó ver; el motor juega con la de verdad.
- Reusa sin tocarlos la geometría de `interfaz/prototipos/partido-01/lugar.js`, la cámara y las fotos de `portada-01`, las caras y el cuaderno. `preparar/` rehace `imagenes/`.

Armarla en una carpeta que se abre sola: `node armar.mjs <carpeta>`. Probarla en el navegador: `python3 -I probar.py <carpeta> <fotos>` (con `principio` juega un partido entero).
