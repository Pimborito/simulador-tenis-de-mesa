# Partido jugable (prueba)

Dos maneras de jugar el mismo partido, sueltas del juego: **en la mesa** de la portada (se mueven la pelota y las dos paletas, y hay que leer el saque) y **en el cuaderno** (cada
golpe se dibuja con lápiz). Sirve para decidir cómo se juegan los partidos sin animar personajes. No cambia nada del juego ni se publica con él.

- El partido es el del motor (`js/partido.js`): dos jugadores parejos inventados, al mejor de 5. Contestar rehace el partido con la misma semilla, como `api/enVivo.js`.
- `js/juego.js` lleva el orden y no sabe dibujar; `js/mesa/` y `js/cuaderno/` son las dos vistas y cumplen el mismo contrato.
- Se muestran todos los golpes que el motor deja hacer con cada pelota (`CUANDO_SE_PUEDE` de `data/golpes.js`, la lista aprobada en la v0.92.0), sin sacar ninguno.
- `js/lectura.js`: la lectura táctica decide cuánto te dice cada golpe (nada, lo que queda mal, lo que queda bien, el hueco y lo previsible) y el tiempo para leer el saque. Se cambia en medio del partido con un botón. No cambia el partido, así se compara la misma situación.
- `js/llegada.js`: cómo se llega a cada pelota (cómodo, justo o exigido, según lo buena que es) se ve en el dibujo y no se escribe: cuánto se estira el brazo o qué tan lejos queda la paleta, y con rayas y gotas cuando llega exigido. El riesgo de cada golpe, de uno a cinco puntos, también depende de esa pelota.
- Si se lee mal el saque, se dice antes de elegir.
- Reusa sin tocarlos la geometría de `interfaz/prototipos/partido-01/lugar.js`, la cámara y las fotos de `portada-01`, las caras y el cuaderno. `preparar/` rehace `imagenes/`.

Armarla en una carpeta que se abre sola: `node armar.mjs <carpeta>`. Probarla en el navegador: `python3 -I probar.py <carpeta> <fotos>` (con `principio` juega un partido entero).
