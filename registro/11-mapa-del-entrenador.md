# Mapa de decisiones y avisos del entrenador

Igual que el del jugador, pero para la etapa entrenador (incluye el club propio y el técnico de la Selección), tal como lo hace el motor (v0.41.1). La columna Pantalla es una propuesta con las secciones del menú del entrenador: Inicio, Yo, Alumnos, Club, Carrera, Plata, Vida, Mundo.

Fuentes: `engine/entrenador/` (`semanaDelEntrenador.js`, `etapa.js`, `profeDelUsuario.js`, `timeout.js`, `scouting.js`, `cursos.js`, `negocios.js`, `seleccionTecnica.js`, `ofertas.js`), `engine/club/`, `engine/carrera/retiro.js` y `renacer.js`, `data/entrenador.js`.

## 1. Cómo corre una semana

- No hay plantilla de franjas: el entrenador tiene un presupuesto de acciones por semana. El ayudante tiene 8 y el principal 5. Cada acción gasta una o dos (charla, psicólogo, kinesiología, video y publicar, 1; ir a ver a un chico, 2). Si no alcanza, el motor avisa «Sin tiempo para...».
- Un módulo del curso ocupa todo el tiempo que quede. Organizar un TMT propio no se puede el mismo fin de semana que un curso.
- Los alumnos entrenan con su profe, que es el usuario: las sesiones del club salen del plan que arma (hasta 3 ejercicios, para todo el grupo o por alumno; el ayudante solo arma por alumno).
- El entrenador no juega partidos. Sus alumnos sí, y el mundo avanza sin él adentro.
- Cupo de alumnos: el ayudante cuida a 2 (hasta 17 años); el principal tiene 6 más 2 por nivel de curso.
- Todo es opcional: si no decide nada, la semana corre igual.
- Al final de la semana el motor devuelve frenos (sección 4) y avisos de texto (por ejemplo, «Sin tiempo para...» o el motivo de un reclutamiento que no salió).

## 2. Decisiones de cada semana

| Decisión | En el motor | Costo en acciones y límites | Pantalla |
| --- | --- | --- | --- |
| Plan de sesiones | `plan` `{ grupo, porAlumno }` | Hasta 3 ejercicios. El ayudante solo por alumno. | Alumnos |
| Aceptar pedidos de alumnos | `aceptarPedidos` (ids o «todos») | Los alumnos piden desde los 15 años; aceptar o rechazar cambia la relación. | Alumnos |
| Plan del time-out | `planes` por alumno o `planGeneral` `{ inicial, siPierde }` | Un plan táctico de los del motor o «auto». Se deja antes: ver sección 5. | Alumnos |
| Charla con un alumno | `charlas` | 1. Baja estrés, sube ánimo y relación. | Alumnos |
| Derivar al psicólogo | `psicologo` | 1 y se paga. Baja mucho el estrés. | Alumnos |
| Derivar a kinesiología | `kinesiologia` | 1 y se paga; desde los 12 años. Acorta una lesión. | Alumnos |
| Analizar un video | `videos` | 1; el alumno tiene 14 o más. Sube la lectura táctica y la relación. | Alumnos |
| Ir a ver a un chico (scouting) | `scouting` | 2 y se paga el viaje. Hay 8 candidatos por semana, hasta 17 años. Cada mirada achica el error del potencial estimado. | Mundo |
| Reclutar a un chico | `reclutar` (principal) | La chance depende del prestigio y del nivel del club; si compite en la federación, espera al libro de pases. | Mundo |
| Curso o capacitación | `curso`, `capacitacion` | Ocupa lo que quede del tiempo y se paga. Hay 3 niveles de 4 módulos; el nivel 2 y el 3 habilitan Selección y torneos internacionales. La capacitación da contactos. | Carrera |
| Vender material | `reventa` | Complementa el sueldo. | Plata |
| TMT propio | `organizarTmt` (principal) | Hay que dejar pasar semanas entre uno y otro. | Plata |
| Pedir un préstamo | `prestamo` `{ origen, monto }` | Familia o banco. | Plata |
| Publicar en redes | `publicar` | 1 por vez, hasta un máximo semanal. | Vida (redes) |
| Técnico de la Selección | `tecnico` `{ convocatoria, alineacion, anotar, mirar, dejar }` | Convocar o alinear, 1; ir a mirar a un jugador, 2 y se paga el viaje. Se resuelve antes que el resto de las acciones. | Carrera |
| Cambiar el enfoque | `cambiarEnfoque` `{ estilo, especialidad }` (principal) | Se nota en las sesiones de la semana siguiente. | Yo |
| Club propio | `club` (sección 3) | Cada gestión gasta 1, salvo con administrador. | Club |

## 3. Decisiones de carrera y de club propio

| Decisión | En el motor | Cuándo | Pantalla |
| --- | --- | --- | --- |
| Aceptar la propuesta de ayudante | `aceptarPropuesta`, `iniciarComoAyudante` | Al arrancar; siempre hay una (la del club donde jugó). No se pueden rechazar todas. | Carrera |
| Oferta de entrenador principal | `aceptarPropuesta`, `rechazarPropuestas` | Cuando abre el libro de pases, según la práctica, los cursos y el prestigio. | Carrera |
| Oferta de la Selección | `aceptarSeleccion`, `rechazarSeleccion`, `dejarSeleccion` | El principal con curso nivel 2 (menores) o 3 (Mayores) y prestigio. Si cae la aprobación, lo echan. | Carrera |
| Fundar un club | `fundarClub` `{ nombre, zona, mesas, aporte, prestamo }` | Principal, con tiempo en el rol, prestigio mínimo, curso nivel 1 y plata. | Club |
| Comprar un club | `comprarClub` | Solo las academias en venta; los institucionales no se venden. | Club |
| Cuota, personal y local | `cuotaFactor` (0,6 a 1,8 de la estándar), `contratar`, `despedir`, `administrador`, `kinesiologo`, `communityManager`, `mesas`, `mesasDeTorneo`, `mejorar`, `venderMesas`, `venderMejoras`, `financiar` (v0.71) | Cada una gasta 1 acción sin administrador. El personal tiene sueldo. | Club |
| Liga y Copa del club | `inscripciones` `{ liga, copa }` | Cambia a qué compite el club. | Club |
| Plata del club | `retirar`, `aportar`, `prestamo` | Retirar y aportar no gastan tiempo. La caja es aparte de la personal. | Club, Plata |
| Salir del club | `salir` (vender o cerrar) | Un club propio no se deja en herencia; al retirarse hay que vender, cerrar o traspasar a un alumno formado. | Club |
| Sponsors, auspicios y community manager | aceptar, rechazar y rescindir; los del club llevan `titular: club` | Ofertas con vencimiento. | Plata |
| Retirarse | `retirarseDeEntrenador` | Voluntario desde los 60, obligatorio a los 75, o forzado por quiebra. Termina la vida y se puede renacer. | Carrera |
| Responder un evento de vida | `responderEvento` | Vale la opción por defecto si no responde. | Vida |

## 4. Avisos del motor (frenos) y dónde se ven

| Aviso | Qué pasa | ¿Pide respuesta? | Pantalla |
| --- | --- | --- | --- |
| `pedidoDeAlumno` | Un alumno pidió un ejercicio y se lo rechazaron la primera vez. | Sí (aceptar o no) | Alumnos |
| `alumnoEstresado` | Un alumno pasó el umbral de estrés (70). | Opcional: charla o psicólogo | Alumnos |
| `alumnoLesionado` | Un alumno se lesionó. | Opcional: kinesiología | Alumnos |
| `alumnoSeVa` | Un alumno cambió de club o se retiró. | No | Alumnos |
| `ofertaEntrenador`, `ofertaSeleccion` | Propuestas. | Sí | Carrera |
| `seleccionProxima`, `seleccionTorneo`, `seleccionAviso`, `seleccionDespido` | Lo que viene en la Selección, cómo les fue a sus convocados, aviso de aprobación baja y despido. | La próxima, para convocar | Carrera |
| `cursoDisponible`, `cursoCompleto` | Hay módulo o capacitación; completó un nivel. | Opcional | Inicio, Carrera |
| `finDeAnio` | Cierre del año, con los alumnos que se formaron. | No | Carrera |
| `sinClub` | Se quedó sin club. | Sí: buscar propuesta | Carrera |
| `retiroDisponible`, `retiroForzado` | Puede retirarse; o la plata lo obliga. | Sí, desde los 60 | Carrera |
| `eventoDeVida`, `metaCumplida` | Evento fuera de la cancha; metas cumplidas. | El primero sí | Vida |
| `sinPlata`, `ayudaDeLaFamilia`, `semanaDeAjuste`, `deuda`, `quiebra` | Lo que no alcanzó se bloquea; deuda; la quiebra termina la etapa. | No | Plata |
| Redes: `ofertaSponsor`, `sponsorIncumplido`, `sponsorRescindido`, `sponsorVencido`, `momentoViral`, `communityManagerSeVa` | Contratos y cuenta (los del club, con titular club). | Solo la oferta | Plata, Vida |

## 5. Lo que hay que resolver antes de dibujar

- Time-out: en el motor no es una decisión en vivo. El entrenador deja el plan antes del partido (inicial y si pierde) y el alumno lo cumple con una probabilidad que sube con la relación y con la lectura táctica del entrenador. El time-out entre sets lo ejecuta la función `planEnTimeOut` sola. Dos caminos para la pantalla del partido del entrenador: (a) la pantalla de plan previo por alumno y mirar el partido con el resultado de cada time-out, que es lo que el motor tiene hoy; (b) hacer el time-out interactivo, que cambia el motor y se decide aparte. El boceto «I. Partido (time-out)» tiene que ajustarse al camino elegido.
- Tiempo: la semana del entrenador se organiza con un presupuesto de acciones (8 para el ayudante, 5 para el principal), no con franjas. La pantalla tiene que mostrar cuánto queda y qué cuesta cada acción.
- Cuatro frenos de alumnos (pedido, estrés, lesión, se va) concentran la atención del día a día; el inicio tiene que mostrarlos primero.
- El club propio multiplica las decisiones: tiene que vivir en su propia sección del menú (Club) y no en el inicio.

## 6. Lo que los bocetos del entrenador todavía no dibujan

- Presupuesto de acciones de la semana y costo de cada una.
- Plan de sesiones por alumno o para el grupo.
- Aceptar pedidos y el aviso de pedido rechazado.
- Psicólogo y kinesiología de alumnos, con costo.
- Scouting con candidatos de la semana, informes con rango de potencial y reclutar.
- Cursos de nivel 1 a 3 y capacitaciones.
- Negocios: reventa y TMT propio.
- Técnico de la Selección: convocatoria, alineación, viajes y aprobación.
- Fundar o comprar un club, caja del club, personal, mesas y socios.
- Alumnos formados y prestigio.
- Retiro, traspaso y renacer.

## 7. Falta definir

- El camino del time-out (a o b).
- Cuánto del club propio se ve en el inicio.
- El mapa de la etapa de retiro y renacer (partida entre vidas).
