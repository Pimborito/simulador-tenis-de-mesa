# Partido jugable (prueba)

Jugar un partido **en el cuaderno**, suelto del juego: cada golpe se dibuja con lápiz sobre la mesa vista de arriba. No cambia nada del juego ni se publica con él. La otra manera que se probó, la mesa en perspectiva, se descartó el 26/12/2026 (está en la historia de git); de ahí quedó leer el saque.

- **El partido** es el del motor (`js/partido.js`): dos jugadores parejos inventados, al mejor de 5. Contestar rehace el partido con la misma semilla, como `api/enVivo.js`. Se ofrecen todos los golpes que el motor deja hacer con cada pelota (`CUANDO_SE_PUEDE` de `data/golpes.js`).
- **El orden** lo lleva `js/juego.js`, que no sabe dibujar; `js/cuaderno/` es la vista.
- **Los golpes** (`cuaderno/golpes.js`) van en tres columnas por lo que se busca —atacar, seguir, aguantar; los saques, por el largo— y cada uno con la pelota dibujada de costado. Las pistas de la lectura táctica (`lectura.js`) también se dibujan: tachado, tilde y ojo.
- **Cómo se llega** a cada pelota (`llegada.js`) se ve en el dibujo y no se escribe: cuánto se estira el brazo, y rayas y gotas cuando llega exigido. El riesgo de cada golpe, de una a cinco marcas, también depende de esa pelota.
- **Leer el saque** (`cuaderno/saque.js`): si se lee mal, el cuaderno anota lo que se creyó y las pistas salen de ahí; se entera al pegarle. El motor no cambia.
- **Los puntos que se juegan solos** (`ritmo.js`) se ven rápido, normal o lento; en lento dice cada golpe. La velocidad queda guardada en el navegador.
- **El profe** (`profe.js`) escribe solo antes del partido y entre sets. Qué ve antes del partido y cómo recibir el saque que más repiten sale de `engine/carrera/consejos.js`; el lado que más le cuesta al rival sale de lo que se vio en esta prueba, y en el motor no existe como consejo entre sets.
- **Una hoja por set** (`cuaderno/hojas.js`, `giro.js`) con la diferencia punto a punto y dónde se definió (`momentos.js`), y una final con el partido entero.
- **Lo tenso** (`momentos.js`): los puntos de set y los 9 iguales, un poco; los de partido, más.
- Reusa sin tocarlos la geometría de `interfaz/prototipos/partido-01/lugar.js`, la hoja que gira de `comun/libro/`, las caras y el cuaderno. `preparar/` rehace `imagenes/`.

Armarla en una carpeta que se abre sola: `node armar.mjs <carpeta>`. Probarla en el navegador: `python3 -I probar.py <carpeta> <fotos>` (con `principio` juega un partido entero; las otras opciones están al principio del archivo).
