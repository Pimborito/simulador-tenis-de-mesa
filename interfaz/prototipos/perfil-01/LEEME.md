# El perfil

Se abre tocándose a uno mismo en la habitación. Al lado, el jugador de cuerpo entero (o su carnet) y una ficha con cuatro pestañas. 

- **Quién soy:** el carnet, los rankings, lo que lleva, federarse, recategorizarse y dejar de jugar.
- **Cómo juego:** lo técnico, lo físico y lo mental, y las gomas. Al lado del jugador, la paleta, las zapatillas y la vincha llevan a su parte.
- **Cómo estoy:** los cinco estados, los avisos y la ficha médica. La zona lesionada se marca en el cuerpo (`ZONAS` de `vistas/estado.js`).
- **Estudio y trabajo.**

`datos.js` pasa lo de la API a lo que se ve; `vistas/perfil.js` arma las pestañas con `comun/objetos/ficha.js`; una nueva se suma en `PESTANAS`. El manejo es el de `comun/objetos/pantalla.js`, con `primero`: siempre hay una a la vista. `prueba/prueba.py` la prueba en ocho tamaños.

## El del entrenador

En el juego desde el 29/12/2026: se abre tocándose en la oficina o desde el menú ("Mi perfil"; en el juego, `perfilDeEntrenador`). Mismo manejo y mismas piezas que el de jugador, con cuatro pestañas:

- **Quién soy:** el carnet de entrenador (al lado), dónde está, lo que estudió y la barba. Con un nombre muy largo, el puesto queda solo en la ficha.
- **Atributos:** los 9 en tres grupos; al tocar uno, en qué pesa y cómo se sube.
- **Pasantía:** uno o dos temas; decidida, en curso o por qué no se puede.
- **Estudio y trabajo:** el del jugador, contado en acciones por semana.

`entrenador.js` es la pantalla, `datos-del-entrenador.js` pasa la API a lo que se ve y `vistas/entrenador.js` arma las pestañas. Suelta en `entrenador.html`, con los casos de `prueba/casos-del-entrenador.js`; `prueba/entrenador.py` la prueba. Lo que se comprueba en las dos pruebas está en `prueba/revisar.py`.
