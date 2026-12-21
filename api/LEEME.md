# API del juego (v0.49)

Para un mapa de entrada (pantallas, decisiones, identificadores, montos y límites conocidos) ver `MAPA.md`.

La puerta entre el motor y cualquier interfaz (la de GPT, una de prueba, lo que sea). **La interfaz solo manda mensajes y recibe JSON.** No importa nada de `engine/` ni de `data/`: todo lo que necesita para dibujar llega en las respuestas.

```js
import { crearJuego } from './api/juego.js';

const juego = crearJuego();                                   // o crearJuego({ guardado }) para poder guardar
juego.enviar({ tipo: 'nuevaPartida', semilla: 7, arranque: 'deAdolescente', familia: 'media' });
juego.enviar({ tipo: 'decidir', automatico: true });          // o poner decisiones a mano (ver más abajo)
const r = juego.enviar({ tipo: 'continuar' });                // pasa la semana
r.estado                                                      // dónde estamos ahora
```

En el navegador, el motor corre en un Web Worker (no se traba la pantalla): `crearCliente({ trabajador })` de `api/cliente.js` devuelve un `enviar` que es el mismo pero con promesas. Para armar el trabajador, `api/trabajador.js` se carga como Worker de módulo (`new Worker('api/trabajador.js', { type: 'module' })`). Los mensajes de guardado siempre devuelven promesa.

## Reglas de la puerta

- `enviar(mensaje)` **nunca tira**. Un error sale como `{ ok: false, motivo, estado }` (el `motivo` está en español y se puede mostrar).
- Toda respuesta trae `estado`: el "dónde estamos" (ver abajo). Después de cualquier mensaje alcanza con mirar `respuesta.estado.estado` para saber qué pantalla mostrar.
- Todo lo que sale es JSON puro (se puede mandar por `postMessage`, guardar o comparar con `JSON.stringify`). Nada es un objeto vivo del motor.
- Los textos que salen ya están escritos (montos como `"$ 12.000"`, fechas como `"semana 3 de 2027"`). Los números crudos vienen aparte para las barras.
- La partida es determinista: la misma semilla y los mismos mensajes dan lo mismo.

## El estado ("dónde estamos")

`respuesta.estado.estado` es una de estas cuatro cosas:

| estado | qué es | qué se puede hacer |
|---|---|---|
| `menu` | no hay partida | `nuevaPartida` (las opciones vienen en `estado.opciones`), `cargar`, `importar` |
| `decidiendoSemana` | se puede armar la semana | `ver`, decisiones (`poner`, `alternar`, `inscribir`...), `accion`, `continuar` |
| `frenoPendiente` | hay algo para contestar antes de seguir (`estado.freno`) | `responder` (o `responderTodos`) |
| `finDeVida` | la vida terminó: se ve el legado (`estado.vida`) | `accion` con id `renacer` |

Además trae siempre `etapa` (`jugador`, `entrenador` o `retirado`), `fecha` (`{ anio, semana }`), `fechaEscrita`, `persona` (nombre, edad, club, rol) y `vidasCompletadas`. En `decidiendoSemana` y `finDeVida` trae `acciones`, la lista de lo que se puede hacer hoy (ver "Acciones").

## Frenos

Un freno es algo que el juego te pone adelante antes de seguir: una oferta, una lesión, un evento de la vida, un aviso. **Todos tienen la misma forma:**

```json
{ "id": "f12", "tipo": "eventoDeVida", "titulo": "Época de exámenes", "texto": "Se juntan las pruebas…",
  "datos": { }, "opciones": [ { "clave": "estudiar", "texto": "Estudiar a full", "costo": 0 } ], "porDefecto": "estudiar" }
```

- `tipo` sirve para elegir un dibujo o ícono; `datos` es lo que trae el motor para ese tipo (ofertas, montos...).
- `opciones` nunca está vacía. Un **aviso** trae una sola opción, `entendido`. Una **decisión** trae varias.
- `porDefecto` es la clave que vale si la interfaz deja pasar el freno.
- Puede haber varios frenos juntos (`estado.frenosPendientes`); se contestan de a uno, en orden.

Tipos que piden decidir: `eventoDeVida`, `ofertaClub`, `ofertaEuropa`, `elegirOcupacion`, `ofertaEntrenador`, `sinClub`, `ofertaSeleccion`, `ofertaSponsor`, `ofertaAuspicio`, `retiroDisponible`, `cursoDisponible` y `partidoEnVivo`. El resto son avisos. La lista completa con nombres está en el catálogo de arte (grupo `frenos`).

## Mensajes

### Mirar

- `estado` — el dónde estamos de arriba.
- `ver` `{ pantalla, ...parámetros }` — los datos de una pantalla: `{ ok, pantalla, datos, marco, estado }`. `marco` (barra de arriba, ticker de noticias) viene en el entrenador. Pantallas:
  - jugador: `inicioJugador`, `fichaJugador`, `cronologiaDeLaSemana` (v0.69.0: las 21 franjas de la última semana jugada: `semana { anio, semana }`, `franjas` —cada una con el mismo `id` que las sesiones de `entrenamientoDeLaSemana`, `dia`, `franja`, `previsto` y `realizado` (`{ tipo, hobby?, texto }`), `reemplazada`, `motivos` —`clave` y `texto`, en el orden en que pasaron: `ajuste` (ocupación, edad o profe que no da clases), `changa`, `sinPlata`, `campamento`, `curso`, `centroDeEuropa`, `lesion`, `sinProfe`, `edad`— y `gasto` e `ingreso` de esa franja como `{ valor, texto }`—, `totales { gasto, ingreso, neto }` y `aparte { campamento, curso }` —lo que se cobra entero y no se reparte por franja—; la suma de los gastos e ingresos por franja es lo que asentó la economía por esas actividades; vacía si todavía no se jugó una semana), `entrenamientoDeLaSemana` (v0.67.0: lo que pasó en el entrenamiento de la última semana jugada: `semana { anio, semana }`, `sesiones` —una por franja, con `id` estable `año-semana-día-franja`, `ejercicios`, `estadoDia` (`malo`, `normal` o `inspirado`) y `estadoDiaTexto`, y `ganancias` por atributo—, `omitidas` —las franjas de entrenamiento que no se hicieron, con `motivo` `lesion`, `sinProfe` o `edad` y su texto—, `ajustes` de la plantilla y el `pedido` al profe con si se aceptó; es lo ya calculado por el motor, sin recalcular; `semana` es `null` y las listas van vacías si todavía no se jugó ninguna semana), `plantilla` (la semana por franjas más el catálogo de lo que se puede poner; v0.74.0: cada entrada del `catalogo` trae `costo` `{ valor, texto }` —lo que cuesta una franja, con el mismo precio y la inflación con que se asienta la semana— o `null` si es gratis: clase, psicólogo, preparador, nutricionista, kinesiología y los hobbies con plata; el viaje no entra; cada `actividad` trae `ejercicios` (las claves elegidas) cuando los tiene, para reabrir una franja tal como se programó; las franjas con `fija: true` son de la ocupación, vienen con su actividad y no se cambian), `inscripciones` (torneos de la semana), `ranking`
  - entrenador: `inicio`, `plantel`, `ficha` `{ id }` (un alumno), `torneos`, `presencia` (a qué competencias de los alumnos vas), `entrenamientoDeAlumnos` (v0.70.0: qué entrenó cada alumno en la última semana jugada: `semana { anio, semana }`, `alumnos` —uno por alumno de hoy, con `id`, `nombre` y `datos` (`false` si llegó después o entrenó afuera, en Mirandela: no trae lo que sigue)—, y de los que tienen datos `sesiones`, `porTipo` `[{ tipo, tipoTexto, veces }]`, `ejercicios` `[{ id, nombre }]`, `estadosDelDia` `[{ estado, estadoTexto, veces }]`, `ganancias` `[{ atributo, nombre, valor }]` de mayor a menor, `omitidas` `[{ motivo, motivoTexto, veces }]` (lesión, sin profe o edad) y `lesion` (`{ zona, gravedad }` si se lesionó esa semana, o `null`)—, y `resumen { conDatos, lesionados }`; vacía si todavía no se jugó una semana), `accionesDeLaSemana` (v0.68.0: qué pasó con lo que pediste en la última semana jugada: `semana { anio, semana }`, `tiempo { libre, usadas, quedan }`, `acciones` —una por cosa pedida, con `id`, `tipo` (`charla`, `psicologo`, `kinesiologia`, `video`, `publicar`, `scouting`, `reclutar`, `reventa`, `tmt`) y `tipoTexto`, `alumnoId` y `alumno` (o `null`), `estado` (`hecha`, `sinTiempo`, `sinPlata`, `sinEdad` o `noDisponible`), `estadoTexto`, `hecha` y `motivo`— y `resumen { pedidas, hechas, noHechas }`; vacía si todavía no se jugó una semana)
  - las tres etapas: `legado` (la vida de hoy, las metas con su progreso, los logros y las vidas anteriores; sirve también ya retirado)
  - jugador y entrenador: `cursos` (ver "Áreas")
  - entrenador: `tecnico` y `negocios` (ver "Áreas")
  - jugador y entrenador: `pruebas` (**solo para la etapa de pruebas**, ver "Pruebas")
  - las dos etapas: `economia`, `historialEconomia` `{ semanas? }` (v0.65.0: la evolución de la plata: por semana, de las últimas 104 como máximo y de la más vieja a la más nueva, el saldo (al cerrar la cuenta de esa semana: lo que traiga un evento de la misma semana se suma después y se ve en la semana siguiente), lo que entró, lo que salió, el neto y el saldo en pesos de 2026 (`real`), todo como `{ valor, texto }` con `anio` y `semana`; `semanas` pide solo las últimas; `mejorSemana` y `peorSemana` por neto; y `anios`, cada año cerrado con su saldo de cierre y el total por concepto de lo que entró y salió; las partidas de antes de la v0.65.0 arrancan sin historia semanal), `redes`, `mundo` `{ sexo?, division?, categoria?, cuantos? }` (clubes, rankings, mercado de pases y campeones)
  - entrenador: `club` (con o sin club propio) y `scouting` (ver "Áreas")
- `arte` — el catálogo de todo lo que el juego nombra y se puede dibujar (ver "Arte").

### Empezar y decidir la semana

- `nuevaPartida` `{ semilla?, arranque, zona?, edad?, sexo?, nombre?, estilo?, familia? }` — `arranque` es `deChico`, `deAdolescente` o `deGrande`. Lo demás sale al azar si falta. Las claves válidas están en `estado.opciones` del menú.
- `decidir` `{ automatico?: true, decision?: {...} }` — con `automatico` el juego arma la semana como lo haría un jugador razonable. Con `decision` se ponen decisiones a mano (solo las que acepta la etapa).
- Torneos jugados (v0.57): la pantalla `torneosJugados` `{ anio?, tipoDeTorneo?, rivalId?, pagina?, porPagina? }` (jugador, entrenador y retirado: es la lista de la vida de jugador) trae `torneos` del más nuevo al más viejo con `{ anio, semana, tipo, tipoTexto, nombre, categoria, nivel, resultado, wo, ganados, perdidos, partidos }` (`nivel` 1 es campeón, 2 final, 3 semifinal, 4 cuartos; `resultado` ya viene escrito), `resumen` (jugados, títulos, finales y `porTipo`), `anios` y `tipos` para armar los filtros, y el paginado (`pagina`, `paginas`, `porPagina`, 30 por defecto y 200 como máximo). Los tipos son `superSerie`, `grandSlam`, `tmt`, `interescuelas`, `abierto`, `nacional`, `wtt`, `continental`, `selectivo`, `ligaEuropa`, `ligaSerie`, `copaSerie`, `liga` y `copa` (`liga` y `copa` son el podio de cada categoría; las series se ven en `ligaSerie` y `copaSerie`). `selectivo` (v0.66.1) es una fila por categoría y rama en que el usuario jugó un selectivo de la Selección (su `nivel` es hasta dónde llegó en su mejor selectivo) y `ligaEuropa`, `ligaSerie` y `copaSerie` una fila por serie de las ligas de Europa, de la Liga de Equipos y de la Copa de Clubes en que jugó (v0.66.2 las dos últimas; `nombre` dice la competencia y la etapa, y `categoria` la de la Liga; `nombre` dice la división y la fase; `nivel` es `null` y `resultado` dice `Serie ganada` o `Serie perdida`; trae además `serie: { ganada, equipo, rival }`, `null` en los demás tipos). Las partidas guardadas antes de la v0.57 arrancan la lista vacía. Historial de partidos (v0.64.2): `partidos` es la lista de los singles que jugó en ese torneo, `{ ronda, rival: { id, nombre }, gano, sets (sus puntos primero), marcador (texto), setsGanados, setsPerdidos, wo, abandono ('yo' o 'rival') }`, o `null` si no hay detalle: los torneos de antes de la v0.64.2 (el formato de guardado es el 19 y esas partidas no se pueden reconstruir) y los de más de 10 años (queda la fila con `ganados` y `perdidos`). Cubre los singles de Super Serie, Grand Slam, TMT, Interescuelas, Nacional, abiertos, WTT y continentales (individual y series por equipos) y, desde la v0.66.0, los dobles y el mixto del Nacional, los abiertos y los continentales (y los dobles de las series por equipos); también los selectivos de la Selección y las series de las ligas de Europa (v0.66.1) y cada serie de la Liga y de la Copa (v0.66.2); no cubre el mixto de los WTT juveniles. Cada partido trae `modalidad` (`individual`, `dobles` o `mixto`); los de pareja traen `rival: null` y en su lugar `companero` (`{ id, nombre }`) y `rivales` (los dos, `[{ id, nombre }]`), y los de antes de la v0.66.0 son todos `individual`. Con `rivalId` quedan solo los torneos donde se cruzó con ese rival (también como rival de la pareja) y sus `partidos` filtrados; el `nombre` del rival sale de lo que el jugador recuerda de sus cruces y puede ser `null` si nunca llegó a jugarle (por ejemplo un W.O.). Los WTT y los continentales ahora también cuentan `ganados` y `perdidos`.
- Consejos del profe (v0.58): la pantalla `consejos` (jugador) trae `profe` (`nombre`, `caracter` y `especialidad` con `clave` y `nombre`, y la `relacion` de 0 a 100), `consejos` (como máximo 2 por semana) y `seguimiento` `{ dados, seguidos, ignorados }`. Cada consejo es `{ tema, titulo, texto, motivo, seguridad, accion }`: `texto` ya viene escrito según el carácter del profe, `seguridad` (0 a 1) es qué tan seguro lo dice (con poca, el texto ya empieza con un "creo que") y `accion` dice qué mensaje lo hace, `{ mensaje, texto, actividad?, ejercicio?, tipoDeCampamento? }`: `poner` con una `actividad` en una franja, `pedirEjercicio` con un `ejercicio` o `campamento` con un `tipoDeCampamento`. El profe no ve el estado exacto: lo estima con ruido, que baja con la relación, con su nivel y en lo de su especialidad, y su carácter lo inclina (el exigente ve menos cansancio, el contenedor más); un consejo puede ser equivocado y se nota recién al jugar la semana. Los temas son `lesionado`, `volviendo`, `descansarMucho`, `llegarFresco`, `estres`, `afinar`, `ritmo`, `faltasAlClub`, `debilidad`, `debilidadFisica`, `debilidadMental` y `campamento`. Los mismos consejos vienen en `inicioJugador.consejosDelProfe`. Es de solo lectura: hacerlos es mandar el mensaje que dice `accion`. Seguirlos suma relación con el profe y ignorarlos (los importantes, o el mismo tema 3 semanas seguidas) la resta; si no pudo pagarlos no cuenta. Viviendo afuera (sin profe) y en la etapa entrenador no hay consejos (`profe: null` y `consejos: []`).
- Más datos del jugador (v0.56): `inicioJugador.estado.proteccion` `{ kine, nutri }` son las semanas que le quedan de protección contra lesiones por la última sesión de kinesiología y de nutricionista (0 si no tiene); `ranking.carreraDeCampeones` `{ temporada, tablas: [{ clave, texto, torneos, puesto, deCuantos, puntos, primeros }], anterior: { temporada, puestos } }` es la Carrera de Campeones de FeTeMBA con las tablas en las que ya sumó puntos (solo suman los Super Series y el Grand Slam; quien no juega FeTeMBA no figura) y su puesto en la temporada que cerró; `ranking.titulosRecientes` `[{ nombre, anio, semana }]` son los torneos que ganó entre los últimos que guarda el mundo (los 600 más recientes de todo el mundo, no su lista completa). El parate por quemarse solo lo sufren los jugadores del mundo, no el del usuario.
- Campamentos (v0.55, desde los 12 años): el mensaje `campamento` `{ tipoDeCampamento }` (`'tecnico'`, `'fisico'` o `'competitivo'`; `null` lo saca) hace que la semana sea un campamento: 10 sesiones (lunes a viernes, mañana y tarde) que rinden 1,25 veces más, noches de descanso y fin de semana libre. Cuesta viaje y estadía (en la pantalla `plantilla`, `campamento.tipos[].costo`), no deja jugar torneos individuales esa semana, no se puede lesionado, en Europa ni antes de que pasen 8 semanas del anterior (`campamento.tipos[].puede` y `motivo`). Sin plata no va y sale `sinPlata` con `concepto: 'campamento'`. La elección vale solo para la semana que se juega. No se pone franja por franja con `poner`.
- Jugador desde los 12 años (v0.54): `poner` también acepta `tipo: 'preparador'` (como `fisico`, con `ejercicios` de físico; 30.000 la franja; rinde más en las 3 primeras de la semana) y `tipo: 'nutricionista'` (25.000; protege 2 semanas: menos riesgo de lesión y mejor recuperación). Sin plata la franja queda libre.
- Cara de ejecución y mano hábil en los partidos en vivo (v0.77): cada golpe de `puntoEnCurso` y de `puntosNuevos` trae `cara` (`derecha`, `reves` o `medio`: la zona de la pelota que le llegó al que pega; `null` en el saque, que no recibe nada), `cambioDeLado` (`true` si esa pelota llegó al medio, al codo: hay que elegir cara y rinde menos) y, junto a `zona`, `ladoEnLaMesa` (`izquierda`, `centro` o `derecha`: dónde cae la pelota, visto desde el extremo del usuario mirando al rival; `centro` solo si va al medio). La zona es relativa a quien recibe (derecha es el lado de su derecha, la cara con la que pega esa pelota), así que un zurdo la tiene del lado contrario al de un diestro: `ladoEnLaMesa` ya lo resuelve con la mano de quien recibe y de quién recibe. `situacion.manos` `{ usuario, rival }` (`diestra` o `zurda`) viaja en cada decisión del partido en vivo y `partido.rival.mano` en cada partido. La mano no cambia el resultado de ningún golpe en singles; son solo datos para dibujar. Sin cambio de formato de guardado.
- Límites de atributos (v0.76): `estado` de un atributo frente a su límite, solo la etiqueta (el techo sigue oculto): `conMargen`, `gananciaMinima` (hay margen pero una sesión normal sube menos de lo que se ve, menos de 0,0005), `limiteTemporal` (llegó a lo que su madurez deja hoy y sube de nuevo con los años) y `limiteDefinitivo` (en su techo con la madurez completa), con `estadoTexto`. En `plantilla`, cada opción de `pideEjercicios.opciones` de `fisico`, `preparador`, `porCuenta` y `clase` trae `atributos` (`atributo`, `nombre`, `estado`, `estadoTexto`) y `conMargen` (algún atributo del ejercicio todavía sube con una sesión normal). En `entrenamientoDeLaSemana` (y en `datos.entrenamientoDeLaSemana` de los frenos), cada sesión trae `limites` con lo mismo medido antes de entrenar y `sinGananciaPorLimite` (no subió nada visible y no estaba `conMargen`); las sesiones guardadas antes de la v0.76 vienen con `limites` vacío. Sin cambio de formato de guardado.
- Turnos de cada club (v0.75, solo el usuario; el mundo no cambia): cada club entrena en 3 a 6 franjas por semana (salen de su id; el dueño de un club propio elige las suyas con `decisiones.club.turnos`). La pantalla `plantilla` trae `club` `{ id, nombre, eligidosPorElDueno, turnos: [{ dia, nombre, franja, nombreFranja, ocupado, puesto }] }` (`ocupado`: ese turno lo ocupan la escuela, el trabajo o la facultad y el usuario no puede ir; `puesto`: ya hay una sesión de club puesta), `turnoDelClub` en cada franja de `dias` y `soloEnTurnos: true` en la actividad `club` del catálogo; `club` es `null` si no hay restricción (sin club en el mundo o viviendo en Europa). `poner` con `tipo: 'club'` fuera de turno da `{ ok: false, motivo }`; una plantilla vieja con `club` fuera de turno se cambia al jugar por una sesión por cuenta (mismos ejercicios por defecto e intensidad) con el motivo `fuera del turno del club` en la cronología. Ir o no a un turno sigue siendo opcional.
- Jugador, semana a mano: `poner` `{ dia, franja, actividad: { tipo, hobby?, intensidad?, ejercicios? } }` pone una actividad en una franja (`manana`, `tarde`, `noche`) de un día; `descartarPlantilla` vuelve a la de antes; `pedirEjercicio` `{ ejercicio }` se lo pide al profe (`null` deja de pedir); `inscribir` `{ clave, anotado?, categorias?, subirDeDivision? }` se anota (o se desanota) a un torneo de la semana; `prestamo` `{ origen: 'familia'|'banco', monto }` pide plata antes de jugar. **TMT (v0.52.2):** el torneo trae `categorias` con su división y las de arriba (nunca una más baja que la que le toca por rating); se rechazan las que no estén en la lista y más de 2; sin elegir, se anota en la suya (o la que le asigna el juez si todavía no tiene rating, y entonces `categorias` viene vacía). `ranking` y `fichaJugador` traen `tmt.division` y `tmt.divisionTexto`. **v0.52.3:** `ranking` trae además `nacional` (`[{ categoria, texto, puesto, total, deCuantos }]`: las categorías del Ranking Nacional en las que figura, la mejor primero; vacío si todavía no tiene resultados nacionales) y `rivales` (`[{ id, nombre, partidos, ganados, perdidos, ajustados }]`, los rivales fijos).
- Entrenador, semana a mano: `alternar` `{ clave, id }` hace o deshace algo con un alumno (`charlas`, `psicologo`, `videos`, `kinesiologia`, `aceptarPedidos`); `aceptarTodos` acepta los pedidos de todos; `plan` `{ id?, cuando: 'inicial'|'siPierde', plan }` elige el plan táctico del time-out (sin `id`, para todos); `presencia` `{ clave }` va o deja de ir a una competencia, o `{ importantes: true }` va a todas las importantes que se puedan.
- `accion` `{ id, parametros? }` — una acción de la carrera que no es de la semana (ver "Acciones").

### Pasar la semana

- `continuar` — juega la semana. Devuelve `{ ok, titulos, partidosEnVivo, estado }`: `titulos` son los títulos ganados, `partidosEnVivo` cómo salieron los partidos que se jugaron en vivo (y `partidosDelBanco` los del entrenador). El `estado` casi siempre queda en `frenoPendiente` (siempre hay algún aviso).
- `responder` `{ freno, clave }` — contesta un freno (`clave: 'porDefecto'` usa el valor por defecto). Algunos frenos, como las ofertas de marcas, se quedan abiertos con lo que queda. Las ofertas de marcas (`ofertaSponsor` y `ofertaAuspicio`) solo ofrecen `aceptar:<id>` mientras hay lugar para otro contrato (`datos.lugar`); sin lugar queda solo `rechazar`, y al aceptar la última que entra las que sobran se descartan.
- `responderTodos` — contesta todos los frenos con su valor por defecto.

### Ajustes

- `ajustes` `{ autoguardar?: boolean, partidosEnVivo?: 'ninguno'|'importantes'|'todos', intervencion?: 'plan'|'clave'|'puntosImportantes'|'todo', dificultad?: 'facil'|'normal'|'dificil' }` — devuelve los ajustes actuales (`{ autoguardar, partidosEnVivo, intervencion, intervenciones: [{ clave, nombre, texto }], dificultad, dificultades: [{ clave, nombre, texto }] }`; `intervenciones` y `dificultades` listan las opciones para armar el menú). `intervencion` (por defecto `clave`) dice cuánto decide el usuario: `plan` elige solo el plan y la IA juega el partido; `clave` pide saque, recepción y tercera bola de cada punto; `puntosImportantes` pide cada golpe (saque, recepción, tercera y peloteo) solo en los puntos importantes y en el resto juega la IA; `todo` pide cada golpe suyo. Un punto importante es un punto clave del motor (desde 9-9, con 10 y a dos o menos, y desde 8-8 en el set decisivo), el primer punto del set decisivo (0-0, desde la v0.78.0) o cualquier punto de set, con la ventaja que sea (los de partido son de set); en esos puntos la IA también juega distinto según su `cabeza` (v0.64.1): con la cabeza débil se tienta y elige más los golpes de riesgo, con la cabeza fría mantiene su juego (solo en los partidos del usuario). Desde la v0.79.0 la IA que ya vio suficientes golpes del peloteo del usuario y lo encuentra repitiendo uno (desde el 40 % de sus golpes) prefiere los golpes que mejor le salen contra la pelota que ese golpe deja; cuánto lo aprovecha depende de su lectura táctica y su cabeza, y con `dificultad` fácil es la mitad. En todos los niveles el plan y el abandono por lesión se preguntan, y llegan todos los puntos con sus golpes. No se puede cambiar con un partido a medias. `partidosEnVivo` (por defecto `importantes`) dice cuáles partidos del jugador se juegan punto a punto; `ninguno` los juega de corrido. `dificultad` (v0.64.1, por defecto `normal`) dice cuánto lee el juego el rival del usuario: `facil` (la mitad), `normal` (como siempre) o `dificil` (1,4 veces) multiplican lo que la IA rival aprende del partido, qué tan rápido lee los saques y recepciones, cuánto busca el lado débil y el hueco, y cuánto recuerda de partidos anteriores; no cambia sus atributos ni su nivel, vale en todos los partidos del usuario (en vivo o no, de singles) y no toca al mundo. Como `intervencion`, vive en la sesión, no se guarda con la partida (con un partido en vivo a medias se guarda con la sesión) y no se puede cambiar con un partido a medias.

### Guardado (siempre devuelven promesa; hace falta `crearJuego({ guardado })`)

- `guardados` — las ranuras con su resumen (`ranuras: [{ ranura, fecha, edad, ... }]`), sin abrirlas.
- `guardar` `{ ranura }`, `cargar` `{ ranura }`, `cargarUltima`, `borrarGuardado` `{ ranura }`.
- `exportar` — la partida como archivo (`base64`), para una copia de seguridad; `importar` `{ base64 }`.
- El autoguardado alterna entre dos ranuras (`autoA`, `autoB`) cada pocas semanas, cuando no queda nada por contestar. Con un partido en vivo a medias (v0.60.1) también autoguarda al llegar a la primera decisión de cada set: la respuesta de ese `responder` trae `autoguardado: 'en curso'`.
- **Qué se guarda además de la partida (formato 14).** Las decisiones de la semana que todavía no se jugó (lo que se mandó con `decidir`, `alternar`, `plan`, `presencia`…) y, con un partido en vivo a medias, todo lo necesario para retomarlo (los partidos de la semana con sus respuestas, las respuestas del banco, el modo de partidos en vivo y la intervención con que se empezó). Pesa unos 10 KB. Al `cargar` (o `cargarUltima` o `importar`) las decisiones vuelven como estaban y, si había un partido a medias, el estado es `frenoPendiente` en la misma decisión; `puntosNuevos` trae de nuevo todos los puntos jugados del partido, porque la interfaz recién abierta no los tiene. Si el partido guardado no se puede retomar (archivo dañado o de otra versión del motor), `cargar` devuelve `ok: false` con el motivo y la partida queda al empezar esa semana, sin el partido.
- Se puede guardar y exportar con un partido a medias (es lo único pendiente que lo permite). Con cualquier otro freno sin contestar no se puede.

## Acciones

`estado.acciones` es la lista de lo que se puede hacer hoy: `{ id, texto, disponible, motivo?, parametros? }`. Si `disponible` es `false`, `motivo` dice por qué (para mostrarlo en gris). `parametros` dice qué hay que mandar y las opciones de cada uno (`[{ clave, texto }]`). Se hacen con `{ tipo: 'accion', id, parametros }`.

- Jugador: `pedirPase` `{ clubId }`, `pedirClases` / `dejarClases`, `pasarAFetemba` `{ sigueEnTmt }`, `pedirRecategorizacion`, `retirarse`, `material` `{ calidad }` (v0.53: elige la calidad del material, desde los 12 años; `parametros.calidad` trae cada una con `costoPorSemana`, `actual`, `puede` y el `motivo` si no puede: para pasar a una más cara hay que tener ahorradas 10 semanas de su costo, y en la semana de ajuste vuelve al básico; da un plus chico en el partido y en la recuperación).
- Entrenador: `cambiarEnfoque` `{ estilo }`; sin club propio, `fundarClub` `{ nombre, zona, mesas, aporte, prestamo }` y `comprarClub` `{ clubId, aporte, prestamo }` (`aporte` es plata propia y `prestamo` el crédito del banco para el club; entre los dos cubren el costo). Devuelven `resultado.club`. Los parámetros que no son listas de opciones vienen como `{ tipo: 'texto' | 'numero', texto, minimo?, maximo? }`.
- Retirado: `renacer` `{ modo: 'nuevo'|'heredero', arranque, zona, estilo, familia, sexo }`.

Un entrenador sin club (después de retirarse de jugador) arranca con un freno `sinClub` para elegir entre las propuestas.

## Áreas: qué puede consultar y decidir la interfaz

Cada área tiene una pantalla de datos (`ver`) y una lista `decisiones` dentro de ella. Cada decisión trae `via`, que dice si la API ya puede ejecutarla:

| `via` | Qué quiere decir |
| --- | --- |
| `decidir` | Se ejecuta con el mensaje `decidir` y `decision: { <área>: {...} }`; el motor la aplica al pasar la semana. |
| `freno` | Solo aparece como respuesta a un freno del motor (un `responder`); la interfaz no la puede pedir sola. |
| `accion` | Se ejecuta en el momento con el mensaje `accion` y el `id` indicado (aparece en `estado.acciones`, con sus parámetros). |
| `faltaConectar` | El motor la tiene pero la API todavía no tiene un mensaje para pedirla. (Hoy no queda ninguna en el club.) |

Los montos vienen como `{ valor, texto }` (el número y el texto en pesos: `{ "valor": 680616, "texto": "$ 680.616" }`).

### Club propio — pantalla `club` (solo entrenador)

Sin club (`tiene: false`): `puedeTener` y `motivoDeNo`, los `requisitos` con lo que se cumple, el `saldo`, `maximoDePrestamo`, las academias `enVenta` con su precio y `fundar` (zonas, entre 2 y 6 mesas y el costo de cada combinación).

Con club (`tiene: true`): `caja` (saldo, deuda, margen, retirable, préstamos, semana y año), `cuota`, `socios`, `personal` (profes, administrador, kinesiólogo, community manager y sus sueldos), `local` (v0.71.0: mesas comunes y de torneo con sus costos, el tope de mejoras, las `mejoras` puestas con su recupero, el `catalogo` con `puedeInstalar`, `motivoDeNo` y los `efectos` de cada mejora (v0.72: `atractivo`, `ingresoPorSocio`, `calidad` —% más que rinden las sesiones de club por categoría—, `videos` y `kinesiologia`), el mantenimiento y el atractivo del local, y la `venta` con cuántas mesas se pueden vender, lo que recupera cada una y cuántos socios se irían), `redes` (visibilidad, auspicios y ofertas), `salir` (precio de venta) y `decisionesPuestas` (lo que ya se decidió esta semana). Con la caja más allá del margen de quiebra, el banco hace vender las mesas ociosas y las mejoras antes de dejar quebrar al club: llega un freno de aviso `clubVendioActivos` (`mesas`, `mejoras`, `recupero`, `sociosQueSeFueron`, `saldo`).

| Decisión | `via` | Qué manda | Restricciones |
| --- | --- | --- | --- |
| `fundarClub` | `accion` | `{ nombre, zona, mesas, aporte, prestamo }` | Solo si `puedeTener`; entre 2 y 6 mesas; aporte más préstamo cubren el costo. |
| `comprarClub` | `accion` | `{ clubId, aporte, prestamo }` | Solo las de `enVenta`; aporte más préstamo cubren el precio. |
| `cuotaFactor` | `decidir` | número | Entre 0,6 y 1,8; una acción de gestión. |
| `contratar` / `despedir` | `decidir` | `[nivel]` / `[id]` | Máximo de profes por mesas; nunca al dueño; el despido cuesta 4 semanas de sueldo. |
| `mesas` / `mesasDeTorneo` | `decidir` | cantidad | Suman mesas comunes (hasta 16) o pasan comunes a de torneo; salen de la caja del club, o del banco con `financiar`. |
| `mejorar` / `venderMejoras` | `decidir` | `[idDeLaMejora, ...]` | Ids de `local.catalogo` (instalar: una mejora cada dos mesas y el tamaño que pide cada una) o de `local.mejoras` (vender: recupera el 30 % de lo que costó). Una acción por mejora. Lo gastado recupera menos: el recupero se multiplica por la condición. |
| `turnos` | `decidir` | `[{ dia, franja }, ...]` | (v0.75) Los turnos de entrenamiento del club propio (de 3 a 7, sin repetir). Sin elegir salen del id del club. La pantalla `club` trae `turnos` `{ turnos, eligidosPorElDueno, minimo, maximo }`. |
| `renovarMesas` / `renovarMejoras` | `decidir` | `true` / `[idDeLaMejora, ...]` | (v0.73) Vuelven a condición 100 %. Las mesas y cada mejora se gastan con las semanas (más con el local lleno) y rinden en proporción a su `condicion`; renovar cuesta `local.costoDeRenovarMesas` o el `costoDeRenovar` de cada mejora (por lo gastado); con `financiar`, el banco presta lo que falta. Una acción por cada una. |
| `venderMesas` | `decidir` | cantidad | Hasta `local.venta.mesasQueSePuedenVender` (mínimo 2 y las que piden las mejoras); recupera el 45 % del precio; los socios que sobran del cupo se van, menos tus alumnos. |
| `financiar` | `decidir` | `true` | El banco presta lo que le falta a la caja para las inversiones de la semana (nunca con la caja en rojo); se devuelve en 104 semanas. |
| `administrador`, `kinesiologo`, `communityManager` | `decidir` | `true` / `false` | Cobran sueldo; con administrador la gestión no gasta acciones. |
| `publicar`, `inscripciones` | `decidir` | cantidad / `{ liga, copa }` | Una acción por publicación; la inscripción se paga por año. |
| `aportar`, `retirar`, `prestamo` | `decidir` | monto (`retirar` acepta `"todo"`) | No gastan acciones; se retira hasta `caja.retirable`; el préstamo hasta `caja.maximoDePrestamo`. |
| `salir` | `decidir` | `"vender"` o `"cerrar"` | Cerrar deja al dueño sin club; traspasar a un alumno formado solo sale en el freno de retiro. |
| `ofertasDeAuspicio` | `freno` | freno `ofertaAuspicio` | Hasta `redes.maximoDeAuspicios` a la vez. |

### Mundo — pantalla `mundo` (las dos etapas, solo lectura)

`clubes` (activos con nivel, mesas, socios, si es institucional o está en venta; los cerrados y el tope), `rankingDeLaFederacion` (por sexo y división), `rankingMundial` (por sexo y categoría, con tu posición y los argentinos del top), `mercadoDePases` (si el libro está abierto, ventana en semanas y Europa: ofertas al usuario, concentración, historial y divisiones con sus equipos) y `campeones` de la Liga y la Copa. No tiene decisiones propias: el pase se pide con la acción `pedirPase` y las ofertas llegan como frenos.

### Legado y metas — pantalla `legado` (jugador, entrenador y retirado, solo lectura)

`vidaActual` (puntaje de legado de hoy, títulos, medallas, mejores puestos, partidos, clubes, rivales, redes y, como entrenador, alumnos formados, prestigio, clubes propios y Selección), `metas` (las 40, con `cumplida`, cuándo y `progreso`: cada condición con su valor de hoy, `min` y `max`; `alAlcance` es que ya se cumple y se anota en la próxima revisión), `logros` (los 7 que se juntan entre vidas, mismo formato), `vidasAnteriores` (puntaje, títulos, medallas, retiro y patrimonio de cada vida terminada) y, como entrenador, `retiro` (si puede, si es obligatorio, qué hace con el club y a quién se lo puede traspasar, con el patrimonio de hoy).

| Decisión | `via` | Restricciones |
| --- | --- | --- |
| `retirarse` (jugador) | `accion` | Siempre disponible; pasa a entrenador. |
| `retiroDeEntrenador` | `freno` | El freno `retiroDisponible` aparece desde los 60 años y es obligatorio a los 75; con club propio hay que vender, cerrar o traspasar. |
| `renacer` (retirado) | `accion` | Persona nueva o heredero; los parámetros están en `estado.acciones`. |

Las metas y los logros no se deciden: se revisan solos al cerrar el año y al retirarse, y avisan con los frenos `metaCumplida` y `logroNuevo`.

### Scouting y reclutar — pantalla `scouting` (entrenador, solo lectura)

`candidatos` (los 8 chicos de hasta 17 años que se pueden ir a mirar esta semana, los mismos toda la semana), `observadosAntes` (chicos que ya miraste y hoy no están en la lista), `grupo` (alumnos, cupo y lugares), `acciones` y `viajeDeScouting`. Cada chico trae su `informe` (observaciones y rango de `potencial`, que se afina con cada mirada; `null` si nunca lo viste), `chanceDeAceptar`, `puedeReclutar` con `motivoDeNo`, y si ya lo anotaste para mirar o reclutar.

| Decisión | `via` | Qué manda | Restricciones |
| --- | --- | --- | --- |
| `scouting` | `decidir` | lista de ids | Solo los `candidatos` de la semana; 2 acciones y un viaje por chico; la lista reemplaza a la anterior. Sin plata para el viaje o sin acciones, el motor lo saltea. |
| `reclutar` | `decidir` | lista de ids | Solo el principal, con lugar en el grupo y, si el chico compite en la federación, con el libro de pases abierto. Acepta con `chanceDeAceptar`; el motor avisa si no quiso. |

### Cursos de entrenador — pantalla `cursos` (jugador y entrenador, solo lectura)

`nivel` y `cursando`, `niveles` (los 3, con módulos hechos, lo que pide cada uno —edad, práctica y nivel anterior—, si lo `cumple`, `costoPorModulo`, lo que `habilita` y lo que `aporta`), `proximos` (todos los módulos y capacitaciones del calendario ordenados por cercanía, con `enSemanas`, costo, si `puedeAnotarse` y el `motivoDeNo`), `delaSemana` (el de esta semana, si hay) y `practica`.

| Decisión | `via` | Qué manda | Restricciones |
| --- | --- | --- | --- |
| `curso` | `decidir` | `true` | Solo con un módulo esta semana del nivel que cursás y con la edad y la práctica que pide; ocupa sábado y domingo a la mañana (no entrenás ni jugás); sin plata el motor lo saltea. |
| `capacitacion` | `decidir` | `true` | Solo de entrenador y con una capacitación esta semana; no pide nivel; suma lectura táctica y contactos. |
| `cursoDisponible` | `freno` | `anotarme` o `ahora no` | Aparece cuando hay algo que se puede hacer; anotarme equivale a mandar `curso` o `capacitacion`. |

### Técnico de la Selección — pantalla `tecnico` (entrenador, solo lectura)

Sin cargo (`tiene: false`): las 5 `categorias` con lo que pide cada una (nivel de curso, prestigio), si lo `cumple`, el `sueldoSemanal` y las medallas esperadas; la `oferta` pendiente, la `chanceDeOferta` y el `motivoDeNo`. Con cargo (`tiene: true`): `cargo`, `aprobacion` (valor y umbrales de aviso y despido), `ramas` (la `m` y la `f`: `integrantes` de hoy, `candidatos` para el selectivo del año que viene con lo que ves de cada uno —nivel, potencial si lo miraste, observaciones, rating FATM— y lo que ya tiene puesto), `proximos` (selectivo, continentales y circuito de la semana), `torneos` jugados, `medallas` y `cargosAnteriores`.

| Decisión | `via` | Qué manda | Restricciones |
| --- | --- | --- | --- |
| `ofertaSeleccion` | `freno` | `aceptar` o `rechazar` | La oferta llega sola cuando abre el libro de pases, al principal que cumple lo que pide alguna categoría y no dirige ninguna. |
| `tecnico.convocatoria` | `decidir` | `{ tecnico: { convocatoria: { "<rama>": [ids] } } }` | Una acción por lista; solo ramas de tu categoría; la federación completa lo que falte; queda guardada. |
| `tecnico.alineacion` | `decidir` | `{ tecnico: { alineacion: { "<rama>": [ids] } } }` | Una acción por lista; el orden define quién es A, los dobles y los mixtos; queda guardada. |
| `tecnico.anotar` | `decidir` | `{ tecnico: { anotar: { "<torneo>": [ids] } } }` | Una acción por lista; solo torneos de esta semana que no son por selección; vale este año. |
| `tecnico.mirar` | `decidir` | `{ tecnico: { mirar: [ids] } }` | Dos acciones y un viaje por jugador; solo de tu categoría; afina lo que ves. |
| `tecnico.dejar` | `decidir` | `{ tecnico: { dejar: true } }` | Renunciás al pasar la semana; no se deshace. |

La decisión `tecnico` se manda entera y reemplaza a la anterior de la semana.

### Negocios — pantalla `negocios` (entrenador, solo lectura)

`reventa` (cuántos compran, la `gananciaPorSemana` hoy, separada en alumnos y club, y si está anotada) y `tmt` (si `puede` o el `motivoDeNo`, costos, `inscriptosEsperados`, `resultadoEsperado` con ingreso, gasto y neto, prestigio que da, enfriamiento y si está anotado). Con club propio la reventa va a los socios y la plata entra a la caja del club.

| Decisión | `via` | Qué manda | Restricciones |
| --- | --- | --- | --- |
| `reventa` | `decidir` | `true` | Una acción; vende el margen sobre el material de cada alumno de 8 años o más y, si sos principal y el club no es tuyo, al club. |
| `organizarTmt` | `decidir` | `true` | Solo el principal; dos acciones y el costo fijo por adelantado; 3 semanas entre uno y otro y, si organizás seguido, se anotan menos; no se puede la semana de un curso. Con club propio (v0.73, `tmt.enSuLocal`) se juega en el local: hacen falta 4 mesas, el máximo de inscriptos depende de las mesas (`tmt.maximo`), no se alquila sede (costo fijo a la mitad), la cantina y la sala de visitantes rinden ese día, las mesas se gastan un poco y con 2 mesas de torneo en buen estado suma prestigio. |

### Qué falta (todavía sin pantalla de datos)

Nada: todas las áreas con decisiones tienen su pantalla de datos.

## Pruebas (solo para esta etapa)

`ver { pantalla: 'pruebas' }` (jugador y entrenador) muestra lo que el juego esconde de un jugador para ver si avanza muy rápido hacia su tope; **no es una pantalla del juego** y se puede borrar (la línea de `api/pantallas.js` y `api/vistas/pruebas.js`) sin tocar nada más. Del jugador: `nivel`, `techoFinal` (el nivel con todos sus atributos en el techo), `techoDeHoy` (hasta dónde puede llegar a esta edad por su madurez), `avance` (nivel sobre techo final, en %), `sobreElDeHoy`, `talento`, `precocidad`, `esProdigio`, `edadDelTecho`, `curvaDelTecho` (el tope por edad), `atributos` (valor, techo y techo de hoy de cada uno) y `mundo` (los chicos de su edad y rama: mediana, mejor 10 % y máximo de nivel y de avance, y a qué porcentaje supera). Del entrenador, lo mismo por cada alumno en `alumnos`. No tiene decisiones.

## Partidos en vivo

Con `partidosEnVivo` en `importantes` o `todos`, los partidos del jugador en los eventos importantes (Liga, Copa, Campeonato Argentino, Abierto, Grand Slam, Súper Series) no se juegan de corrido: la semana se frena con un freno de `tipo: 'partidoEnVivo'` y se juega punto a punto. Como cualquier freno, se contesta con `responder`.

El jugador decide: el **plan** del partido (primera decisión), y después, en cada punto, su **saque** (golpe y zona), su **recepción** y su **tercera bola**; el resto del peloteo lo juega la IA. Si se lesiona en el partido, decide si **abandona**. La clave de cada opción es `golpe:zona` (por ejemplo `cortoAbajo:derecha`) o `plan:agresivo`. **Siempre se puede contestar `simular`**: la IA juega el resto del partido.

```json
{ "id": "enVivo3", "tipo": "partidoEnVivo", "titulo": "Tu saque", "porDefecto": "simular",
  "datos": {
    "partido": { "numero": 1, "ronda": "Grupo B", "torneo": "Torneo TMT en Alvear Club - 4ta", "rival": { "id": "j-3939", "nombre": "Tomás Ramírez", "estilo": "atacante", "nivel": 1069 },
                 "mejorDe": 3, "ultimosPuntos": [ { "set": 1, "marcador": [1, 0], "ganoElUsuario": true, "sacaElUsuario": true } ] },
    "decision": { "tipo": "saque", "situacion": { "set": 1, "marcador": [1, 0], "sets": [0, 0], "puntoClave": false, "sacaElUsuario": true, "tendenciasDelRival": [] },
                  "elecciones": { "golpes": [ { "clave": "cortoAbajo", "nombre": "Corto con efecto abajo", "riesgo": 0.25 } ], "zonas": [ { "clave": "derecha", "nombre": "Derecha" } ] } },
    "partidosAnteriores": [] },
  "opciones": [ { "clave": "cortoAbajo:derecha", "texto": "Corto con efecto abajo · Derecha" }, { "clave": "simular", "texto": "Simular el resto del partido" } ] }
```

- `decision.consejoDelProfe` (v0.58): lo que le dice el profe. En la decisión `plan` (antes de empezar): `{ texto, seguridad, opcionSugerida, plan, saque, tercera }`, donde `opcionSugerida` es la `clave` de la opción del plan que recomienda (`plan:atacarReves`) y `plan`, `saque` y `tercera` son `{ clave, nombre }` de lo que sugiere; lo estima con ruido a partir de lo que ve del rival. En el primer punto de cada set desde el segundo (`saque` o `recepcion`): `{ texto, saque, recepcion: { clave, nombre } }` con la recepción que mejor le va contra el saque que más repite el rival (solo si ya descubriste su tendencia). En las demás decisiones, `null`. Desde la v0.80.0 el `saque` sugerido sale de los 8 saques y la `tercera` de las 5 terceras bolas del catálogo ampliado (los nombres de `SAQUES_DETALLADOS` y `TERCERAS_DETALLADAS`), y el ajuste entre sets propone una de las 8 recepciones también contra los saques nuevos; el saque pesa cuánto saque tenés (un saque de riesgo se aconseja menos a quien saca poco). Jugar el plan del profe le suma un poco de relación.
- `decision.tipo`: `plan`, `saque`, `recepcion` (trae `situacion.saque`, el saque que le hicieron), `tercera` (trae `dificultad` y `zonaQueLlega`), `peloteo` (v0.59, con `intervencion: 'todo'` y, en los puntos importantes, con `'puntosImportantes'`: trae `dificultad`, `zonaQueLlega`, `golpeNumero` y `pelotaCortada`; las opciones son los golpes del peloteo por 3 zonas, `golpe:zona`: desde la v0.62.2, 11 golpes (`ataque`, `top`, `bloqueo`, `corte`, `planoFuerte`, `salidaConEfecto`, `toqueCorto`, `bloqueoActivo`, `contraataque`, `corteAgresivo`, `remate`), y en `tercera` 5 (`atacarFuerte`, `topSeguro`, `colocar`, `planoFuerte`, `toqueCorto`); en `saque` y `recepcion`, desde la v0.62.1, son 8 golpes por 3 zonas: los de siempre (`cortoAbajo`, `cortoSinEfecto`, `largoRapido`, `lateral`; `tocarCorto`, `flip`, `empujarLargo`, `top`) y `penduloCortoCortado`, `penduloInverso`, `tomahawk`, `largoCortado`; `banana`, `cortePesado`, `bloqueoRecepcion`, `contraataque`) o `abandono`.
- `decision.situacion.puntoEnCurso` (v0.59; en saque, recepción, tercera y peloteo): los golpes que ya se jugaron en el punto que se está decidiendo, en el orden en que pasaron. Cada golpe: `{ quien: 'usuario'|'rival', fase: 'saque'|'recepcion'|'tercera'|'peloteo', golpe, nombre, zona, zonaTexto, resultado: 'bien'|'error', calidad, pelota? }` (`pelota`, v0.62, solo en los golpes que no son error: `{ efecto: 'ninguno'|'cortado'|'topeado'|'lateral', intensidad (0 a 1), velocidad (0 a 1), altura: 'rasante'|'media'|'alta', profundidad: 'corta'|'media'|'larga', zona, zonaFina: 'anguloDerecho'|'derecha'|'codo'|'reves'|'anguloReves', calidad }`: cómo salió la pelota; los partidos del usuario se juegan con el motor de punto detallado y los del mundo con el rápido, que no la trae). Es el comienzo de lo que después se publica de ese punto.
- `datos.entrenamientoDeLaSemana` (v0.67.1; solo en los frenos del jugador): lo que pasó en su entrenamiento de esa semana, con la misma forma que la pantalla `entrenamientoDeLaSemana` y los mismos `id` en todos los frenos de la semana (la interfaz muestra cada escena una vez y descarta las que ya vio por `id`). El entrenamiento se resuelve antes de cualquier partido y no trae nada de ellos; al cargar un guardado con un partido a medias vuelve idéntico, y al cerrar la semana la pantalla `entrenamientoDeLaSemana` muestra exactamente lo mismo.
- `datos.partido.puntosNuevos` (v0.59): los puntos que se jugaron desde el freno anterior, cada uno con `{ id, numero, set, marcador, ganoElUsuario, sacaElUsuario, motivo ('ganador'|'error'|'errorSaque'|'resistencia'), motivoTexto, falla ('usuario'|'rival'|null), golpes: [...] }` (`marcador` y `ganoElUsuario` desde el lado del usuario, `marcador` ya con el punto sumado). Cada punto se entrega una sola vez (`id` = `partido.numero.punto`); `ultimosPuntos` sigue como antes, sin golpes. Los puntos que quedan después del último freno (hasta el final del partido) llegan en `partidoTerminado.puntosNuevos`.
- (v0.62.3) Cada golpe de `puntoEnCurso` y de `puntosNuevos` trae además `familia` (`saque`, `toqueYEmpuje`, `flipYBanana`, `top`, `planoYRemate`, `bloqueo` y `corte`; el grupo de movimiento para animarlo) y, si es un error, `tipoDeError` (`red`, `largo` o `ancho`; es solo una etiqueta: sale de la pelota, la dificultad y la zona, y no cambia la probabilidad del error ni gasta azar). En las decisiones `recepcion`, `tercera` y `peloteo`, cada golpe de `elecciones.golpes[]` trae `familia`, `condicion` (`buena`, `normal` o `mala`: cómo le queda ese golpe a la pelota que llega) y `afinidad` (el número redondeado), y cada opción de `opciones[]` trae la `condicion` de su golpe. En `saque` no hay condición (no llega pelota). Las condiciones son para mostrar y aconsejar: la probabilidad real ya las usa.
- (v0.63.0, etapa C) Cada golpe de `puntoEnCurso` y de `puntosNuevos` trae `posicion` (la del que pega, al golpear) y `posicionRival` (la del otro jugador cuando sale la pelota), y cada decisión trae las mismas dos en `situacion.posicion` (la tuya) y `situacion.posicionRival`. Forma: `{ distancia (0 pegado a la mesa, 1 muy lejos), cercania ('cerca'|'media'|'lejos'), lateral (-1 todo al revés, 1 todo a la derecha), equilibrio (0 desarmado, 1 bien parado), fatiga (0 fresco, 1 reventado; v0.63.2: arranca con parte del cansancio de la semana y sube con cada golpe, más con poca resistencia y con golpes de riesgo; cansado se acomoda peor entre golpes) }`. Un golpe forzado (remate, plano fuerte, top) deja al que pega más desarmado que un toque. Cada estilo se para distinto (el atacante cerca, el defensor lejos), la pelota lo corre y las piernas deciden qué tan parado llega y qué tan rápido se acomoda. Desde la v0.63.1 la posición pesa: pegar sin equilibrio, o con una pelota corta estando lejos de la mesa (o una larga y rápida estando pegado), complica el golpe un poco (efecto chico y centrado: en promedio no mueve el balance). Y cada zona de `elecciones.zonas[]` trae `descubierto` (de 0 a 1): qué tan expuesto queda el rival si la pelota va a esa zona desde donde está parado (0 ya está ahí, 1 tiene que cruzar toda la mesa); sirve de pista. Solo en los partidos del usuario; los del mundo no la tienen. Desde la v0.63.4 la IA rival también mira tu posición: quien lee bien el juego (`lecturaTactica` y `cabeza`) manda más la pelota a la zona donde quedás más descubierto, el atacante más y el defensor menos (no cambia ningún mensaje ni campo). Desde la v0.63.3 hay golpes que dependen de la distancia a la mesa: el Globo defensivo y el Top de potencia (de lejos) y, con su rango, el Remate, el Toque corto y el Bloqueo activo (de cerca). En `elecciones.golpes[]` de tercera y peloteo, cada golpe trae `enRango` (bool) y, si es `false`, `motivo` ("Estás muy lejos/cerca de la mesa para este golpe"); es un rango suave: se puede elegir igual, pero sale peor (y su `condicion` y `afinidad` ya lo reflejan). El globo es la familia nueva `globo` y, al tirarlo, da tiempo para acomodarse. Los otros golpes y el saque y la recepción no tienen rango.
- `situacion.marcador` y `sets` siempre son `[tuyo, del rival]`. `tendenciasDelRival` son lo que ya le descubriste (según tu lectura táctica). `elecciones` es lo mismo que `opciones`, agrupado para dibujar (golpes y zonas por separado).
- Mientras hay un partido a medias solo se pueden mirar pantallas (`ver`), contestar y guardar o exportar (v0.60.1): no se puede pasar la semana, cambiar decisiones ni hacer acciones.
- Cuando un partido termina, `partidosEnVivo` de la respuesta de ese `responder` cuenta cómo salió cada uno: `{ numero, ronda, torneo, rival, sets: [[11, 7], ...], ganoElUsuario, abandono }` (los sets, desde el lado del usuario). Además (v0.59) la respuesta trae `partidoTerminado`, el resumen del partido que acaba de cerrarse con `puntosNuevos`: los puntos que no se habían entregado todavía.

**Entrenador.** Con `partidosEnVivo` distinto de `ninguno`, en los partidos importantes de los alumnos a los que fuiste (`presencia`) el entrenador sigue el partido desde el banco. Hay pausas (también frenos `partidoEnVivo`): `decision.tipo: 'timeOut'` cuando el alumno va perdiendo por mucho (opciones `nada` o `timeOut:<plan>`) y `coucheo` entre sets (`nada`, `coucheo:motivar`, `coucheo:calmar`, `coucheo:indicacion:<plan>`). No hay `simular`: la opción por defecto es `nada`. La respuesta que termina la semana trae `partidosDelBanco`.

## Arte

`{ tipo: 'arte' }` devuelve `{ arte: { convencion, grupos } }` con todo lo que el juego nombra y que se puede dibujar (actividades, ejercicios, atributos, golpes, zonas de la mesa, planes, zonas de lesión, eventos del calendario, eventos de vida, metas, logros, ocupaciones, categorías, clubes, tipos de freno), cada uno con su `id` fijo y su nombre. Sale de los datos del juego, así que siempre está al día. Sugerencia de nombres de archivo: `arte/<grupo>/<id>.<ext>`.

## Cómo se prueba

- `node pruebas/revisiones/api.js [semanas] [vidas] [semilla]`: el jugador de prueba (`api/jugadorDePrueba.js`) juega vidas enteras hablando solo con esta API. Si pasa, con lo que recibe la interfaz alcanza para jugar de punta a punta.
- `node pruebas/revisiones/api-pantallas.js`, `api-guardado.js`, `api-en-vivo.js`, `api-contrato.js`: lo que devuelve cada pantalla, el guardado, los partidos en vivo y que este documento no se desactualice.
- `api/partidaDeMuestra.js` arma una partida de entrenador ya avanzada para mirar pantallas sin jugar años: `crearJuego({ partida: partidaDeMuestra() })`.
