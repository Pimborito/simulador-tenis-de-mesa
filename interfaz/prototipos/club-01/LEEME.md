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

- **Mi club:** zona, nivel, socios y mesas; su puesto, sus alumnos y su sueldo. De principal, además, elige el estilo que forma y su especialidad. Con club propio se suman La caja y Socios, y «Ver el salón», donde se manejan las mesas y las mejoras (`salon-01`).
- **Mi principal** (de ayudante): él dibujado, quién es, cómo se llevan y por qué cambió esta semana.
- **El puesto:** lo que pide su club para hacerlo principal y, abajo, los otros clubes; al tocar uno se ve qué pide.

- **Uno mío** (31/12/2026, aprobado y publicado): lo que falta para tener club o, si ya puede, **fundar** uno en tres pasos (nombre, zona y mesas; escudo y camiseta; la plata) o **comprar** una academia en venta, al contado o una parte en cuotas. Siempre pregunta antes. Mientras elige, la camiseta del costado es la del club nuevo.

Ya con el club (31/12/2026, aprobado y publicado):

- **La caja:** cuánto hay, lo que entra y se va, la última semana o el año, el sueldo, poner o sacar plata, los préstamos (también las cuotas al dueño anterior) y vender o cerrar, que pregunta antes. Al vender, él sigue de principal en ese club; al cerrar se queda sin trabajo y la planilla le muestra las propuestas.
- **Socios:** cuántos son y quiénes, la cuota, los turnos (de 3 a 7), anotar al club en la Liga y la Copa, los auspicios y publicar.

Todo queda anotado y se hace cuando pasa la semana; volver a lo de antes lo borra. `datos-del-manejo.js` arma lo que se ve y la decisión que se manda (entera, con lo que ya estaba anotado); `acciones-del-manejo.js` los toques; `vistas/caja.js` y `vistas/socios.js` las pestañas; `estilos/manejo.css` su estilo. `vistas/opciones.js` es la fila de botones que usan también `vistas/propio.js`.

`datos-del-propio.js` pasa la API a lo que se ve y saca la cuenta de la plata; `vistas/propio.js` dibuja la pestaña, `vistas/requisitos.js` la lista de lo que falta (también la usa El puesto) y `estilos/propio.css` su estilo.

`acciones-del-propio.js` son los toques de «Uno mío». `entrenador.js` es la pantalla, `datos-del-entrenador.js` pasa la API a lo que se ve y `vistas/entrenador.js` arma las pestañas. `vistas/camiseta.js` la comparten los dos. Suelta en `entrenador.html`, con los casos de `prueba/casos-del-entrenador.js`.

## El equipo (31/12/2026, aprobado y publicado)

Se ve siendo principal (de ayudante no está).

- **El personal del club** (solo con club propio, lo paga la caja y se hace al pasar la semana): los profes dibujados, con despedir (pregunta antes) y contratar eligiendo el nivel; administrador, kinesiólogo y community manager.
- **Mi equipo** (lo paga él y es en el momento): asistente, preparador físico y analista de video, qué da cada uno y para cuánto alcanza la plata.

En Socios, debajo de anotar al club, dice lo que salen por año la Liga y la Copa.

`datos-del-equipo.js` arma lo que se ve, `vistas/el-equipo.js` lo dibuja, `acciones-del-equipo.js` son los toques propios (los del personal van con los del manejo) y `estilos/equipo.css` su estilo.
