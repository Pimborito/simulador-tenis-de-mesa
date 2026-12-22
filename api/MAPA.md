# Mapa de la API (v0.60.1)

Mapa de entrada para coordinar la interfaz. **No reemplaza a `LEEME.md`** (ahí están todos los mensajes, los frenos, los partidos en vivo y las tablas de decisiones completas): dice dónde mirar y qué tener en cuenta. Si algo de acá contradice al LEEME o al código, manda el LEEME.

## Cómo se usa (lo transversal)

**Mensajes y errores.** Todo es `enviar(mensaje)` → `{ ok, estado, ... }`. Nunca tira: un error es `{ ok: false, motivo, estado }` y el `motivo` está en español y se puede mostrar tal cual. Los errores que se ven seguido: pantalla de otra etapa ("Esto es para la etapa jugador y ahora estás en…"), pantalla o decisión que no existe (el mensaje lista las que hay), pedir algo con un freno pendiente ("Hay algo para contestar antes de…"), y un alumno que ya no es tuyo ("No existe eso"). `estado.estado` (`menu`, `decidiendoSemana`, `frenoPendiente`, `finDeVida`) dice qué pantalla corresponde.

**Identificadores.**
- Jugadores y alumnos: `j-NNNN`, estables en toda la partida (se guardan). Es lo que se manda en `ficha { id }`, en las listas de `decidir` (`scouting`, `reclutar`, `tecnico`…) y en `alternar`.
- Torneos y competencias de la semana: una `clave` que sale de la pantalla (`inscripciones`, `torneos`, `presencia`); vale para esa semana, no hay que guardarla.
- Ramas del técnico: `<categoria>-<sexo>` (por ejemplo `sub15-m`); torneos del circuito: su `id` de `proximos.circuito`.
- Clubes: `clubId` (los de `enVenta`, el de `club`, el que se manda en `pedirPase`).
- Frenos: el `id` (`f12`, `enVivo3`) cambia en cada sesión y solo sirve para `responder`; lo que identifica el tipo de freno es `tipo`, y cada opción, su `clave`.
- Arte: cada cosa dibujable tiene un `id` **fijo** por grupo (ver más abajo); eso sí es seguro para nombrar archivos.

**Montos.** Hay dos formas, a propósito de la época en que se escribió cada pantalla:
- Pantallas de la v0.49 (`inicioJugador`, `economia`, `inicio`, `plantel`…): el monto viene como **texto** (`"$ 12.000"`) y, cuando hace falta una barra o una cuenta, el número va aparte (`saldoNumero`). Un campo de monto se reconoce porque es un string con `$`.
- Pantallas de la v0.50 (`club`, `cursos`, `scouting`, `tecnico`, `negocios`, `legado`, `mundo`, `redes`): `{ valor, texto }`.
No se unificaron para no romper lo que ya se usa; si a la interfaz le molesta, se puede unificar y avisamos. Los pesos son siempre de la fecha de hoy del juego (con inflación).

**Arte.** `{ tipo: 'arte' }` → `{ arte: { convencion, grupos } }`. 22 grupos (actividades, pasatiempos, ejercicios, intensidades, atributos, estilos, saques, recepciones, terceras, golpes del peloteo, zonas de la mesa, planes tácticos, zonas y gravedades de lesión, eventos del calendario, eventos de vida, metas, logros, ocupaciones, categorías, clubes y tipos de freno), cada uno con `id` y `nombre`. Sale de los datos del juego, así que está siempre al día; convención sugerida de archivos: `arte/<grupo>/<id>.<ext>`. Los frenos se eligen por `tipo` (40 tipos); el catálogo no trae ilustración, solo qué hay que dibujar.

**Qué decide cada cosa: tres caminos.** (1) Mensajes propios de la semana: `poner`, `inscribir`, `alternar`, `plan`, `presencia`, `pedirEjercicio`, `aceptarTodos`, `prestamo`, `campamento` (jugador: `{ tipoDeCampamento }`). (2) `decidir { decision: {...} }`, con las claves que acepta cada etapa. (3) `accion` (en el momento; en el jugador también `material`, que cambia la calidad del material) y `responder` (a un freno). En las pantallas de las áreas nuevas, `decisiones` lo dice por cada una con `via`: `decidir`, `accion`, `freno` o `faltaConectar` (hoy ninguna queda sin conectar). Las pantallas más viejas (`plantilla`, `inscripciones`, `plantel`, `torneos`, `presencia`) **no traen `decisiones`**: sus decisiones son los mensajes del camino (1).

## Pantallas

| Pantalla | Para | Qué entrega | Qué se decide y cómo | Límites conocidos |
| --- | --- | --- | --- | --- |
| `inicioJugador` | jugador | Fecha, persona, club, ocupación, nivel, estado (con `proteccion`: semanas que le quedan de kinesiología y nutricionista), federación, TMT (rating, división y su texto), saldo, competencias de la semana, avisos, consejos del profe (`consejosDelProfe`) | Nada (es lectura) | — |
| `fichaJugador` | jugador | Atributos por grupo, estado, partidos, lesiones, títulos, seguidores, reputación, carrera | Nada | — |
| `plantilla` | jugador | La semana por franjas y día (cada actividad trae `ejercicios` si los tiene guardados, v0.58.3), catálogo de lo que se puede poner (desde los 12 años también `preparador` y `nutricionista`, con costo), pedido al profe, ejercicios para pedir, y `campamento` (los 3 tipos con costo, si puede ir y por qué no) | `poner`, `descartarPlantilla`, `pedirEjercicio`, `campamento` | El profe puede no escuchar el pedido; el campamento ocupa la semana entera (no se pone franja por franja), saca los torneos individuales y pide 8 semanas entre uno y otro |
| `planDelProfe` | jugador | La semana que arma el profe (v0.81): sus 21 franjas, por qué, lo que sugiere pagar aparte con su costo y si ya está en uso | `usarPlanDelProfe`, `repetirPlanDelProfe` y `poner` para sumar una sugerencia |
| `consejos` | jugador | El profe (carácter, especialidad, relación), hasta 2 consejos de la semana con su texto, qué tan seguro lo dice y qué mensaje los hace, y cuántos siguió o ignoró | Nada (para hacerlos se manda el mensaje de `accion`: `poner`, `pedirEjercicio` o `campamento`) | Sin profe (vivir afuera) y en la etapa entrenador no hay consejos; el profe puede equivocarse; el plan de cada partido en vivo viene en `consejoDelProfe` del freno |
| `inscripciones` | jugador | Torneos de la semana, anotados, categorías (en el TMT, su división y las de arriba) | `inscribir` (en el TMT, hasta 2 divisiones, nunca una más baja que la suya; en el Todo Competidor, su división sin elegir categoría; en los abiertos, también los dobles, v0.85.0) | Falta elegir pareja de dobles y viajar con la delegación en el Nacional (pendiente) |
| `ranking` | jugador | División, puntos, puesto, primeros y alrededor, TMT con su división, Ranking Nacional por categoría (`nacional`), rivales fijos (`rivales`), Carrera de Campeones de FeTeMBA (`carreraDeCampeones`) y títulos recientes (`titulosRecientes`) | Nada | Ranking mundial: ~330 rankeados por rama, no miles |
| `torneosJugados` `{ anio?, tipoDeTorneo?, rivalId?, pagina?, porPagina? }` | jugador, entrenador y retirado | Todos los torneos que jugó en su vida de jugador, del más nuevo al más viejo, con resultado, resumen por tipo, filtros y paginado | Nada | No cubre las ligas de Europa ni los selectivos; de la Liga y la Copa solo el podio; las partidas guardadas antes de la v0.57 arrancan vacía |
| `inicio` | entrenador | Rol, club, acciones, alumnos, prestigio, sueldo, avisos, competencias, haceres | Nada | — |
| `plantel` | entrenador | Alumnos con avisos, cupo, pedidos, plan general | `alternar` (charlas, psicólogo, videos, kinesiología, aceptarPedidos), `aceptarTodos`, `plan` | Las acciones por semana dependen del rol |
| `ficha` `{ id }` | entrenador | Un alumno completo | Nada | Falla con "No existe eso" si ya no es tuyo |
| `torneos` | entrenador | Competencias de los alumnos de la semana y las próximas | Nada | — |
| `presencia` | entrenador | A qué competencias vas, viajes, saldo, partidos en vivo por evento | `presencia` | Dos competencias en provincias distintas no se combinan |
| `economia` | ambos | Saldo, deuda, margen, familia, préstamos y si puede pedir; lo gastado por concepto (incluye material, preparador, nutricionista y campamento) | `prestamo` (mensaje propio; en el entrenador también `decidir`); `material` (`accion`, jugador) | Con saldo bajo las cosas no esenciales se bloquean |
| `historialEconomia` | ambos | La evolución de la plata: por semana (hasta 104), saldo, ingresos, gastos, neto y saldo en pesos de 2026; mejor y peor semana; y por año cerrado, el total por concepto | (solo consulta; `{ semanas? }` pide las últimas) | Las partidas de antes de la v0.65.0 arrancan sin historia semanal |
| `propuestaDeLaSemana` | entrenador | De principal, la semana que haría según su propio ojo (v0.84): cada cosa con qué tan seguro está, lo que cuesta, el mensaje que la hace y lo que quedó afuera | `usarPropuesta`, `descartarPropuesta` o el mensaje de cada `accion` | El tiempo ya comprometido en otras cosas se descuenta |
| `consejosDelPrincipal` | entrenador | De ayudante, qué le aconseja el principal del club sobre sus alumnos (v0.83), con el mensaje que hace cada consejo, si ya está hecho y cómo viene la relación | Nada (para hacerlos se manda el mensaje de `accion`) | También en `inicio.consejosDelPrincipal` |
| `entrenamientoDeAlumnos` | entrenador | Qué entrenó cada alumno en la última semana jugada: sesiones por tipo, ejercicios, cómo vino el día, ganancias por atributo, lo omitido y si se lesionó | Nada | Sale de lo ya calculado; sin datos para quien entrenó afuera (Mirandela); vacía si todavía no se jugó una semana |
| `accionesDeLaSemana` | entrenador | Qué pasó con lo que pediste la última semana jugada: cada acción hecha o no (sin tiempo, sin plata, alumno muy chico, no disponible) y el tiempo gastado | Nada | Sale de lo ya calculado; vacía si todavía no se jugó una semana |
| `cronologiaDeLaSemana` | jugador | Las 21 franjas de la última semana jugada: lo previsto, lo realizado, por qué cambió y lo que costó o pagó cada una | Nada | Sale de lo ya calculado; el campamento y el curso van aparte; vacía si todavía no se jugó una semana |
| `entrenamientoDeLaSemana` | jugador | Lo que pasó en el entrenamiento de la última semana jugada: cada sesión con su estado del día y sus ganancias, las franjas que no se hicieron (con motivo), los ajustes y el pedido al profe | Nada | Sale de lo ya calculado; vacía si todavía no se jugó una semana |
| `redes` | ambos | Seguidores, alcance, fama, community manager, contratos y ofertas | Jugador: publicar es una actividad de la franja (`poner`); entrenador: `publicar` con `decidir`. Ofertas de marcas por freno (`ofertaSponsor`) | — |
| `mundo` `{ sexo?, division?, categoria?, cuantos? }` | ambos | Clubes, ranking de la federación y mundial, mercado de pases, campeones | Nada (solo lectura) | Ranking mundial limitado a ~330 por rama |
| `legado` | las tres etapas | Vida de hoy, 40 metas con progreso, 7 logros, vidas anteriores, retiro | `retirarse` (`accion`, jugador), `retiroDeEntrenador` (freno), `renacer` (`accion`, retirado) | El retiro del entrenador con club propio se resuelve en el freno |
| `cursos` | jugador y entrenador | Nivel, módulos, requisitos y cuánto falta, costos, calendario de módulos y capacitaciones | `curso`, `capacitacion` (solo entrenador) con `decidir`; `cursoDisponible` por freno | El módulo ocupa el fin de semana; sin plata el motor lo saltea |
| `club` | entrenador | Sin club: requisitos, ventas, costo de fundar. Con club: caja, cuota, socios, personal, local (mesas, mejoras con nombre, catálogo y venta), redes, salir | `fundarClub`, `comprarClub` (`accion`); el resto con `decidir`; auspicios por freno | Solo el principal; los clubes institucionales no se venden |
| `scouting` | entrenador | 8 chicos de la semana, informes, chance de aceptar, motivo si no se puede reclutar | `scouting` y `reclutar` con `decidir` (lista de ids que reemplaza a la anterior) | Mirar gasta 2 acciones y un viaje; sin plata o acciones se saltea sin aviso |
| `tecnico` | entrenador | Sin cargo: categorías, lo que pide cada una, oferta y chance. Con cargo: aprobación, dos ramas con integrantes y 40 candidatos, lo que viene, torneos, medallas | `ofertaSeleccion` (freno); `tecnico.convocatoria/alineacion/anotar/mirar/dejar` con `decidir` | La decisión `tecnico` se manda entera; solo el principal con curso y prestigio |
| `pruebas` | jugador y entrenador | **Solo pruebas, se puede borrar.** Lo que el juego esconde: techo final y de hoy, avance, talento, precocidad, edad del techo, curva del tope por edad, atributos y comparación con los chicos del mundo de su edad (de cada alumno en el entrenador) | Nada | No es del juego: no diseñar pantallas finales sobre esto |
| `negocios` | entrenador | Reventa (ganancia por semana) y TMT propio (costos, inscriptos y resultado esperado, enfriamiento) | `reventa`, `organizarTmt` con `decidir` | TMT solo el principal; 3 semanas entre uno y otro |

## Frenos y partidos en vivo

Los frenos son lo único que el juego pone adelante: todos con la misma forma (`id`, `tipo`, `titulo`, `texto`, `datos`, `opciones`, `porDefecto`). Los que **piden decidir** son los 12 del LEEME (`eventoDeVida`, `ofertaClub`, `ofertaEuropa`, `elegirOcupacion`, `ofertaEntrenador`, `sinClub`, `ofertaSeleccion`, `ofertaSponsor`, `ofertaAuspicio`, `retiroDisponible`, `cursoDisponible`, `partidoEnVivo`); el resto son avisos con una sola opción (`entendido`). Las decisiones que solo existen como respuesta a un freno son las marcadas `via: 'freno'` de arriba.

Partidos en vivo (`ajustes { partidosEnVivo }`: `ninguno`, `importantes` —por defecto— o `todos`; desde la v0.60 `ajustes { intervencion }` (`plan`, `clave`, `puntosImportantes` o `todo`) y cada freno trae los golpes de los puntos ya jugados (`datos.partido.puntosNuevos`) y del punto en curso (`decision.situacion.puntoEnCurso`); desde la v0.58 el freno trae `datos.decision.consejoDelProfe` con el plan del profe antes de empezar y un ajuste entre sets): punto a punto solo para el jugador en singles de los eventos importantes y, para el entrenador, el banco de los alumnos a los que fue. **Faltan** los dobles y mixtos del usuario y la Serie de equipos punto a punto. Mientras hay un partido a medias solo se puede mirar y contestar: no se puede pasar la semana, cambiar decisiones ni guardar.

## Lo que todavía no está (conocido)

- Una pantalla de datos propia del Rating FATM (el puesto en el Ranking Nacional ya sale en `ranking`), la inscripción a Regionales compartida, elección de pareja de dobles, viaje con la delegación del Nacional, y las pantallas de los WTT y de Europa (ofertas del mercado, concentraciones, tablas): el motor lo juega, la API no las ofrece como pantalla propia. Detalle en `registro/07-pendientes.md`.
- El guardado se maneja con mensajes (`guardados`, `guardar`, `cargar`, `exportar`…), no tiene pantalla de datos. Desde la v0.60.1 (formato 14) guarda también las decisiones de la semana sin jugar y el partido en vivo a medias, y los retoma al cargar.
- Las carreras largas con partidos en vivo del 16/12/2026 (2 vidas cada una, dos en `importantes` y dos en `todos`) terminaron con 0 errores. Desde la v0.85.0 `importantes` incluye también lo de afuera (Selección, selectivos, WTT y Europa), que antes solo salía en `todos`.
- Balance jugado por una persona: calibración, economía y ranking se midieron con simulaciones; nadie los jugó todavía.

## Dónde confirmar

`api/LEEME.md` (documento principal), `pruebas/revisiones/api-contrato.js` (falla si el LEEME se desactualiza), `pruebas/revisiones/api-pantallas.js` (qué devuelve cada pantalla), `interfazCruda/` (recorrer todo con la API real).
