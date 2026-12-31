# Mi club

Se abre tocando la bandera de la habitación. A un costado, la camiseta, el jugador con ella o su profe; al otro, una ficha con cuatro pestañas.

- **Mi club:** zona, nivel, socios, mesas y cuota; cómo viene entrenando y su lugar entre los ocho mejores.
- **Mi profe:** el profe dibujado con los colores del club (`entrenador: true` de `comun/persona/`), quién es, qué dice esta semana y las clases particulares.
- **Equipo personal:** el entrenador y el sparring que paga él.
- **Pase:** los clubes a los que puede ir. Al tocar uno, el jugador se prueba su remera (en el celular, también adentro de la lista). Lleva el punto rojo con el libro abierto.

Viviendo en Europa son las mismas cuatro con lo de allá: el contrato (renovar y volver antes), el cuerpo técnico (con la camiseta), el equipo personal y el club que lo espera en Argentina.

`datos.js` pasa lo de la API a lo que se ve; `vistas/club.js` arma las pestañas con `comun/objetos/ficha.js`, lo mismo que usa el perfil. `prueba/prueba.py` la prueba en ocho tamaños.

## El del entrenador (31/12/2026, aprobado y publicado)

Se abre tocando la bandera de la oficina y desde el menú (`clubDeEntrenador`). Al costado, la camiseta del club donde trabaja.

- **Mi club:** zona, nivel, socios y mesas; su puesto, sus alumnos y su sueldo. De principal, además, elige el estilo que forma y su especialidad. Con club propio es la única pestaña y avisa que manejarlo todavía no está (parte 2).
- **Mi principal** (de ayudante): él dibujado, quién es, cómo se llevan y por qué cambió esta semana.
- **El puesto:** lo que pide su club para hacerlo principal y, abajo, los otros clubes; al tocar uno se ve qué pide.

- **Uno mío** (borrador del 31/12/2026, sin aprobar): lo que falta para tener club o, si ya puede, **fundar** uno en tres pasos (nombre, zona y mesas; escudo y camiseta; la plata) o **comprar** una academia en venta, al contado o una parte en cuotas. Siempre pregunta antes. Mientras elige, la camiseta del costado es la del club nuevo.

`datos-del-propio.js` pasa la API a lo que se ve y saca la cuenta de la plata; `vistas/propio.js` dibuja la pestaña, `vistas/requisitos.js` la lista de lo que falta (también la usa El puesto) y `estilos/propio.css` su estilo.

`entrenador.js` es la pantalla, `datos-del-entrenador.js` pasa la API a lo que se ve y `vistas/entrenador.js` arma las pestañas. `vistas/camiseta.js` la comparten los dos. Suelta en `entrenador.html`, con los casos de `prueba/casos-del-entrenador.js`.
