# El perfil

Se abre tocándose a uno mismo en la habitación. Al lado, el jugador de cuerpo entero (o su carnet) y una ficha con cuatro pestañas. En la oficina del entrenador va a ser igual.

- **Quién soy:** el carnet, los rankings, lo que lleva, federarse, recategorizarse y dejar de jugar.
- **Cómo juego:** lo técnico, lo físico y lo mental, y las gomas. Al lado del jugador, la paleta, las zapatillas y la vincha llevan a su parte.
- **Cómo estoy:** los cinco estados, los avisos y la ficha médica. La zona lesionada se marca en el cuerpo (`ZONAS` de `vistas/estado.js`).
- **Estudio y trabajo.**

`datos.js` pasa lo de la API a lo que se ve; `vistas/perfil.js` arma las pestañas con `comun/objetos/ficha.js`; una nueva se suma en `PESTANAS`. El manejo es el de `comun/objetos/pantalla.js`, con `primero`: siempre hay una a la vista. `prueba/prueba.py` la prueba en ocho tamaños.
