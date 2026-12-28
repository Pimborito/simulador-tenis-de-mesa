# Mi club

Se abre tocando la bandera de la habitación. A un costado, la camiseta, el jugador con ella o su profe; al otro, una ficha con cuatro pestañas. En la oficina del entrenador va a ser igual.

- **Mi club:** zona, nivel, socios, mesas y cuota; cómo viene entrenando y su lugar entre los ocho mejores.
- **Mi profe:** el profe dibujado con los colores del club (`entrenador: true` de `comun/persona/`), quién es, qué dice esta semana y las clases particulares.
- **Equipo personal:** el entrenador y el sparring que paga él.
- **Pase:** los clubes a los que puede ir. Al tocar uno, el jugador se prueba su remera (en el celular, también adentro de la lista). Lleva el punto rojo con el libro abierto.

Viviendo en Europa son las mismas cuatro con lo de allá: el contrato (renovar y volver antes), el cuerpo técnico (con la camiseta), el equipo personal y el club que lo espera en Argentina.

`datos.js` pasa lo de la API a lo que se ve; `vistas/club.js` arma las pestañas con `comun/objetos/ficha.js`, lo mismo que usa el perfil. `prueba/prueba.py` la prueba en ocho tamaños.
