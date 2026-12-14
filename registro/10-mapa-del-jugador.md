# Mapa de decisiones y avisos del jugador

Qué puede decidir el jugador y qué le avisa el juego, tal como lo hace el motor (v0.41.1), y en qué pantalla vive cada cosa. Sirve para que ninguna pantalla muestre algo que el motor no tiene, y para que nada del motor quede sin pantalla. La columna Pantalla es una propuesta (secciones del menú: Inicio, Yo, Carrera, Plata, Vida, Mundo) y se confirma al rehacer cada pantalla.

Fuentes: `engine/carrera/semanaDelUsuario.js`, `vida.js`, `partida.js`, `profe.js`, `engine/semana.js`, `engine/economia/`, `engine/eventos.js`, `engine/redes/`, `engine/mundo.js` (inscripciones) y `data/actividades.js`.

## 1. Cómo corre una semana

- Hay una plantilla de 7 días × 3 franjas (mañana, tarde, noche). Se arma una vez; si no se toca, la semana siguiente repite la última, y se puede cambiar en cualquier semana.
- Cada semana se juega entera de una vez. No hay cambios a mitad de semana: cambiar un día es cambiar la plantilla de la semana que viene.
- Primero entrena (su plantilla, ajustada a su ocupación), después el mundo avanza con él adentro (torneos, partidos) y al final se asienta la plata.
- Al terminar la semana el motor devuelve los frenos: avisos que paran la simulación y a veces piden una respuesta (sección 4).
- Si el motor corrige una franja, devuelve un aviso de ajuste: franja fija de la ocupación, clase particular con un profe que no aceptó, o actividad que pide una edad mínima. Hay que mostrarlo para que no parezca un error.
- Con una lesión activa, las franjas de entrenamiento pasan solas a descanso.

## 2. Decisiones de cada semana

| Decisión | En el motor | Límites y detalles | Pantalla |
| --- | --- | --- | --- |
| Plan de la semana | `decisiones.plantilla` (si falta, la última) | Franjas fijas por ocupación: escuela, mañanas de lunes a viernes; facultad, esas más el martes por la tarde; trabajo, esas más martes y jueves por la tarde; dedicarse de lleno, ninguna. | Inicio (la semana y el día) |
| Actividad de cada franja | `{ tipo, ... }` por franja | Entrenar en el club (intensidad suave, normal o fuerte; los ejercicios los elige el profe), clase particular (elige profe y ejercicios; solo si el profe aceptó; se paga), físico y entrenar por cuenta (ejercicios; el físico con intensidad), análisis de video (desde 14 años), estudiar, descanso, libre, psicólogo, charla con el profe, kinesiología (desde 12), publicar en redes (desde 13), dar clases (desde 16, cobra), dar una mano en el club (desde 15, cobra), hobby (juntarse con amigos, videojuegos, series y videos, redes). | Inicio (el día) |
| Pedido al profe | `decisiones.pedido` (un ejercicio; null deja de pedir; si falta, sigue igual) | El profe escucha o no, según la relación y el puesto del jugador en el club. El resultado vuelve en la semana. | Yo |
| Módulo del curso de entrenador | `decisiones.curso` | Desde 16 años. Ocupa el fin de semana: sin entrenar ni torneos de esa fecha. Se paga. | Inicio (aviso) y Carrera |
| Pedir un préstamo | `decisiones.prestamo` `{ origen: familia o banco, monto }` | Hay un máximo según la cuenta y la edad. | Plata |
| Inscripciones a torneos | `decisiones.inscripciones` por tipo de evento de la semana | Abiertos (Abierto, Grand Prix, Challenger, Regionales), TMT (torneo, divisiones, ausencia), Campeonato Argentino, internacional (lista de torneos, o no viaja), continental (no viaja, o categoría), selectivo (no va), Europa (aceptar oferta o volver, concentración, ausencia en la jornada), Interescuelas. Se paga inscripción y viaje; la inscripción se bonifica a los primeros del ranking, y dar W.O. sin avisar a veces cobra doble. A revisar al diseñar la pantalla de torneos: el detalle de cada tipo está en `avanzarSemanaMundo`. | Mundo (calendario) y Inicio (evento principal) |
| Jugar el partido | decisor del jugador; `decidirAbandono` | Modo 1: la IA juega los dos lados con un plan táctico (equilibrado, agresivo, seguro, atacar el revés o la derecha). Modo 2: el jugador elige saque (tipo y zona), recepción y tercera bola; el peloteo lo juega la IA. Con una lesión en pleno partido, decide si abandona. | Partido |

## 3. Decisiones de carrera (de tanto en tanto)

| Decisión | En el motor | Cuándo | Pantalla |
| --- | --- | --- | --- |
| Pedir pase a otro club | `pedirPase` | Con el libro de pases abierto (dos veces por año, de 4 semanas) o sin federación. No si vive en Europa. | Carrera |
| Aceptar o rechazar una oferta de club | `aceptarOfertaClub`, `rechazarOfertasDeClub` | Ofertas del libro de pases o de un podio en el Interescuelas. | Carrera |
| Pedir o dejar clases con un profe | `pedirClases`, `dejarClases` | El profe propio u otro que acepte. | Carrera |
| Elegir ocupación | `elegirOcupacion` | A los 18 (facultad, trabajo o dedicarse de lleno) y al terminar la facultad (trabajo o dedicarse). | Vida |
| Pasar a FeTeMBA | `pasarAFetemba` | Desde el TMT; elige si sigue también en el TMT. | Carrera |
| Pedir recategorización | `pedirRecategorizacion` | Para quien estuvo inactivo. | Carrera |
| Contrato en Europa | inscripción `europa.mercado` | Cuando hay ofertas de las ligas de Portugal o Francia. | Carrera |
| Oferta para entrenar | `aceptarOfertaEntrenador`, `rechazarOfertasDeEntrenador` | Al cerrar el año; aceptar cierra la etapa de jugador. | Carrera |
| Retirarse | `retirarse` | Cuando quiera. | Carrera |
| Responder un evento de vida | `responderEvento` | Si no responde, vale la opción por defecto. | Vida |
| Sponsors | `aceptarSponsor`, `rechazarSponsors`, `rescindirSponsor` | Ofertas con vencimiento; incumplir da multa y falta. | Plata |
| Community manager | `contratarCommunityManager`, `despedirCommunityManager` | Tiene sueldo; se va si la cuenta queda en rojo. | Vida (redes) |

## 4. Avisos del motor (frenos) y dónde se ven

| Aviso | Qué pasa | ¿Pide respuesta? | Pantalla |
| --- | --- | --- | --- |
| `lesion` | Se lesionó esta semana (zona, gravedad, semanas). | No; la kinesiología la acorta. | Yo |
| `carreraTerminada` | Una lesión grave termina la carrera. | No; cierra la etapa. | Inicio |
| `ofertaClub`, `ofertaEuropa`, `ofertaEntrenador` | Ofertas. | Sí | Carrera |
| `libroDePases` | Se abrió la ventana de pases, hasta la semana indicada. | No | Carrera |
| `elegirOcupacion` | Terminó la escuela o la facultad. | Sí | Vida |
| `cursoDisponible`, `cursoCompleto` | Hay módulo del curso esta semana; completó un nivel. | Lo primero, opcional | Inicio, Carrera |
| `sinPlata` | Lo que no alcanzó a pagar se bloqueó (clases, torneos, curso). | No | Plata |
| `ayudaDeLaFamilia`, `semanaDeAjuste`, `deuda`, `quiebra` | Ayuda familiar; semana de ajuste con changas en las franjas libres; deuda y su margen; fin de la etapa por plata. | No | Plata |
| `eventoDeVida` | Pasó algo fuera de la cancha. | Sí | Vida |
| `metaCumplida` | Cumplió metas. | No | Vida (legado) |
| `finDeTemporada`, `finDeAnio` | Cierres; el de año trae la foto del año. | No | Carrera |
| Redes: `ofertaSponsor`, `sponsorIncumplido`, `sponsorRescindido`, `sponsorVencido`, `momentoViral`, `communityManagerSeVa` | Contratos y cuenta. | Solo la oferta | Plata, Vida |
| Ajustes de la plantilla | El motor corrigió una franja. | No | Inicio |

## 5. Lo que los bocetos mostraban y el motor no tiene

- «La cuota del club vence el 5» con Pagar ahora, Dejar para después, recargo y Pedir a la familia. En el motor la cuota se cobra sola cada semana; lo que existe es quedarse sin plata (se bloquea lo no esencial), el préstamo de la familia o del banco, la deuda y la quiebra.
- «El profe pide más juego corto». El profe no pide: el jugador le pide un ejercicio y el profe escucha o no.
- «R. Soto sube al puesto 11» como aviso. Es un dato del mundo, no un freno.
- Una sola elección por día. En el motor hay tres franjas por día.
- Efectos en números como «Cansancio +12»: los efectos reales son de energía, cansancio, estrés y ánimo según la actividad (por ejemplo, entrenar resta 12 de energía), y el cansancio depende además de la carga habitual.
- Una opción resaltada de entrada y una grilla de 3×3 para la zona: el motor tiene tres zonas (derecha, medio, revés) y ninguna viene elegida.

## 6. Lo que el motor tiene y los bocetos todavía no dibujan

- Inscripción a torneos de la semana, con divisiones del TMT, lista de torneos internacionales y W.O. avisado o no.
- Intensidad (suave, normal o fuerte) y elección de profe para clases.
- Pedido al profe y su resultado.
- Préstamo, deuda y semana de ajuste.
- Libro de pases, ofertas de clubes, ocupación a los 18 y 23, recategorización, pasar a FeTeMBA.
- Selección (selectivos y continentales) y Europa (mercado, concentración).
- Plan táctico del partido (modo 1) y abandono por lesión.
- Resumen de la semana, eventos de vida, metas y legado, retiro, redes y sponsors, kinesiología.

## 7. Falta definir

- Qué muestra el resumen de la semana y cuánto se ve en el inicio.
- La pantalla de torneos (inscripción) y la de plata (cuenta, préstamo, deuda).
- El mapa equivalente de la etapa entrenador y del club propio.
