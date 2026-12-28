# La pizarra de la oficina

Borrador (28/12/2026), sin publicar. Es la pizarra que se toca en la oficina del entrenador: sus alumnos. Se publica junto con el cuaderno del entrenador, porque sin él no se puede avanzar la semana.

- **La pizarra:** una foto por alumno, con su edad y su nivel. Abajo, en azul, lo que necesita (un pedido, el ánimo bajo); en rojo y en un círculo, lo urgente (una lesión, el estrés); en verde, lo que ya se decidió con él esta semana. Primero van los que necesitan algo, y no cambian de lugar mientras se decide.
- **La ficha:** el alumno de cuerpo entero, con la remera del club y la zona que le duele, y tres pestañas. *Esta semana*: su pedido, la charla, el psicólogo, el video y kinesiología, su sesión (hasta tres ejercicios, o la del grupo) y con qué plan sale a jugar. *Cómo juega*: lo que mejoró la semana pasada y sus atributos, con lo que cambió desde que llegó. *Cómo está*: la relación con el entrenador, el ánimo, el estrés y la ficha médica.

Reutiliza la ficha con pestañas (`comun/objetos/`), la persona (`comun/persona/`), y los atributos, los estados y la ficha médica del perfil (`perfil-01/vistas/`). Lo nuevo es la pizarra, la sesión y el plan.

La cara, la mano y el estilo de cada alumno, y su sesión, están pedidos al motor: mientras tanto los pone `prueba/trabajador.js` con las mismas funciones del motor.

| Archivo | Qué tiene |
|---|---|
| `pantalla.js` | Qué lee y qué hace cada botón |
| `datos.js` | De la API a lo que se muestra |
| `vistas/` | La pizarra, la ficha, la sesión y el plan |
| `prueba/` | Los casos y `prueba.py` (8 tamaños) |

Faltan las becas y giras, y reclutar, que también van en la pizarra.
