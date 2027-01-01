# La pizarra de la oficina

En el juego desde el 28/12/2026. Es la pizarra que se toca en la oficina del entrenador: sus alumnos y, en otras pestañas, su escuelita de barrio (`escuelita-01/`) y los chicos que puede ir a ver (las dos en el juego desde el 1/1/2027).

- **La pizarra:** una foto por alumno, con su edad y su nivel. Abajo, en azul, lo que necesita (un pedido, el ánimo bajo); en rojo y en un círculo, lo urgente (una lesión, el estrés); en verde, lo que ya se decidió con él esta semana. Primero van los que necesitan algo, y no cambian de lugar mientras se decide.
- **Ver chicos:** las fotos de los chicos de otros clubes que se pueden ir a ver esta semana, con el escudo de su club, y abajo los que ya vio. En la ficha, una regla con su nivel de hoy y el margen de hasta dónde puede llegar, ir a verlo y, de principal, invitarlo al grupo (de ayudante dice por qué no). `datos-de-chicos.js`, `vistas/chicos.js` y `vistas/chico.js`.
- **La ficha:** el alumno de cuerpo entero, con la remera del club y la zona que le duele, y tres pestañas. *Esta semana*: su pedido, la charla, el psicólogo, el video y kinesiología, su sesión (hasta tres ejercicios, o la del grupo) y con qué plan sale a jugar. *Cómo juega*: lo que mejoró la semana pasada y sus atributos, con lo que cambió desde que llegó. *Cómo está*: la relación con el entrenador, el ánimo, el estrés y la ficha médica.

Reutiliza la ficha con pestañas (`comun/objetos/`), la persona (`comun/persona/`), y los atributos, los estados y la ficha médica del perfil (`perfil-01/vistas/`). Lo nuevo es la pizarra, la sesión, el plan y los chicos.

| Archivo | Qué tiene |
|---|---|
| `pantalla.js` | Qué lee y qué hace cada botón |
| `datos.js` | De la API a lo que se muestra |
| `vistas/` | Las pestañas, la pizarra, la ficha, la sesión y el plan |
| `prueba/` | Los casos y `prueba.py` (8 tamaños) |

Faltan las becas y giras, que también van en la pizarra.
