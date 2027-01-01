# Descartado

Lo que no va o quedó para después, con el motivo, para no volver a proponerlo sin razón.

| Fecha | Opción | Estado | Motivo |
| --- | --- | --- | --- |
| 31/12/2026 | Pasar el juego o los partidos a Godot para mejorar las animaciones | Descartado por ahora | No arregla lo que molesta (sale del movimiento capturado y de las proporciones del muñeco), probar cada corrección sería más lento y habría que conectarlo con el motor en JavaScript o reescribirlo. No se probó en la práctica. Volver a mirarlo si se quieren partidos controlados en tiempo real |
| 26/12/2026 | Un impuesto a las ganancias para que el dueño junte menos plata | Descartado | Lo que junta no es un problema (ver 05-decisiones) |
| 26/12/2026 | Que el dueño compre el local de su club para gastar la plata que le sobra | Descartado | Román: lo que se ahorra de alquiler se vuelve a acumular y queda igual. Lo que sirva tiene que gastar plata sin devolverla |
| 23/12/2026 | Un torneo anual con el nombre del entrenador (abierto propio, con sede, premios e inscripciones) | Descartado | Decisión del usuario: de los dos proyectos grandes eligió solo la escuelita de barrio |
| 22/12/2026 | Cambiar los ajustes de un partido en vivo (intervención, detalle, dificultad) con el partido empezado (pedido al motor del chat de interfaz) | Descartado | Decisión del usuario: como se eligió jugarlo se juega hasta que termina; se cambia fuera del partido. La API ya lo hace así |
| 21/12/2026 | Llevar los turnos de club al mundo (a los jugadores que no son el usuario) | Descartado | Decisión del usuario: se evita tocar el balance; los turnos valen solo para el usuario |
| 21/12/2026 | Que la mano hábil (zurdo contra diestro) pese en los singles del motor detallado (opción B de la v0.77.0) | Descartada | Decisión del usuario; la mano solo se expone en la API y sigue pesando en los dobles |
| 17/12/2026 | Dos motores según el nivel de detalle (el actual para "simple" y uno aparte para "táctico") | Descartado | Dos balances que mantener y un mismo jugador rendiría distinto según el ajuste; se eligió un solo motor con niveles de detalle |
| 17/12/2026 | Zona "medio" neutra (sin costo ni ventaja) | Descartada | El usuario eligió "incómoda pero con costo"; ver `costoMedio` en `engine/partido/punto.js` |
| 10/12/2026 | Mundo inventado con nombres ficticios | Descartado | Se eligieron nombres reales por identificación |
| 10/12/2026 | Partidos como mini-juego de acción con timing táctil (modo 3) | No elegido | Se eligieron los modos 1 y 2; era el de mayor riesgo |
| 10/12/2026 | Juego solo como jugador o solo como entrenador | Descartado | Se eligió una vida con las dos etapas |
| 10/12/2026 | Arrancar directamente con APK | Postergado | La versión web es más fácil de ir actualizando |
| 10/12/2026 | Ranking con puntos de los últimos 12 meses | Descartado | En la realidad el puntaje se mantiene y existe el estado inactivo |
| 10/12/2026 | Simulación resumida de los jugadores del mundo para llegar a 600 | Descartado | El usuario prefiere simulación completa; se propuso 400 jugadores con divisiones adaptables |
| 11/12/2026 | Escala de nivel doble: una local (0 a 100) y otra internacional | Descartado | Propuesta del usuario. No resuelve los partidos: el motor necesita una sola escala, y convertir los atributos por torneo haría rendir distinto al mismo jugador. Como lectura en pantalla sí servía, pero el usuario prefirió no sumarla. |
