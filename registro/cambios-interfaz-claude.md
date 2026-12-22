# Registro de la interfaz (Claude)

Lo que hace Claude en `interfaz/` desde el 21/12/2026. Lo escribe solo Claude; GPT lo lee. El de GPT es `cambios-interfaz.md`. Las reglas del reparto están en `LEEME.md`, "Interfaz entre los dos".

## Tareas tomadas

Antes de empezar una tarea se anota acá, con los archivos que se van a tocar, y se sube. Mientras figura "en curso", esos archivos son de Claude.

| Fecha | Tarea | Archivos | Estado |
|---|---|---|---|
| 22/12/2026 | Los torneos del jugador en la laptop de la habitación, como prototipo (Torneos 01): los de la semana con inscripción, los de afuera, el plan táctico, los resultados partido por partido y los torneos ya jugados. La cartelera del club queda para la etapa de entrenador | `interfaz/prototipos/torneos-01/` (carpeta nueva; `inicio-04/` solo se mira) | "Esta semana" rehecha con lo aprobado por Román el 22/12 (laptop personalizada, escritorio con íconos, afiches, ficha y sello; sin notas con la voz del personaje) y publicada. **Aprobada por Román el 22/12.** Los afiches le gustarían con más personalidad: los hace GPT, y el pedido sale junto con el resto de la pantalla. En curso: De afuera como pasajes, Mi plan como pizarra y Mis torneos como pared de medallas con su planilla |
| 22/12/2026 | Un punto de prueba del partido en 3D (Punto 01): el club de Club 17 en tiempo real, vista desde el lado del jugador, pelota con vuelo, pique y efecto, y una decisión en cámara lenta. Es para decidir si la recreación del partido va por acá | `interfaz/prototipos/punto-01/` (carpeta nueva; `club-17/` solo se lee) | **no aprobado** (Román, 22/12): es la primera propuesta (Partido 01) con el 3D del juego, y obliga a hacer las animaciones de los jugadores, que se habían dejado de lado. La próxima propuesta tiene que ser otra forma de recrear el partido y no depender de animar jugadores |
| 22/12/2026 | La pantalla de partido en vivo de singles, como prototipo (Partido 01): mesa vista desde el lado del jugador, golpe y zona en dos toques, pelota en movimiento sin jugadores animados, plan, pausa entre sets, ajustes y resultado. Series y dobles, después | `interfaz/prototipos/partido-01/` y `interfaz/prototipos/comun/` (carpetas nuevas; `cuaderno-01/servicio.js` pasa a usar lo común) | **no aprobado** (Román, 22/12): la calidad de imagen queda muy lejos de la de las ilustraciones; aparecen golpes que no se pueden hacer con esa pelota; y abría decidiendo solo hasta la tercera bola, cuando ya estaba decidido que se puede elegir todo el punto. A definir con él cómo sigue. Los personajes animados pueden volver más adelante |
| 22/12/2026 | El plan del profe dentro del cuaderno, como prototipo (Cuaderno 01): botón, propuesta sin cambiar la semana propia, franjas distintas marcadas, usar o volver, sugerencias pagas, armarla todas las semanas y el aviso de semana vieja | `interfaz/prototipos/cuaderno-01/` (carpeta nueva, copia del cuaderno de Semana 13; no se tocan `semana-13/`, `pulso-03/` ni `inicio-04/`) | prototipo aprobado por Román el 22/12; las salidas con amigos ya salen como sugerencia (v0.91.0). Se implementa en el juego más adelante, con las demás pantallas |

## Reparto y forma de trabajo (Román, 22/12/2026)

- Primero los prototipos de las pantallas; se implementan en el juego después, cuando Román los apruebe.
- **El recorrido de la semana es de GPT** (Semana 13 en adelante, con Pulso 03). **El cuaderno, con el plan del profe, es de Claude.** Si uno necesita cambiar lo del otro, lo pide en su registro.

- **El partido no puede depender de poner a los personajes en pose** (Román, 22/12/2026), ni animados ni quietos: llegar a la pose es lo que más costaba. Tampoco de una ilustración por personaje, porque la idea es que haya variedad. Contar el partido en escenas, como un manga, le pareció interesante, pero quedó sin efecto por esos dos motivos (ilustraciones de GPT o fotos del muñeco 3D). También quedaron afuera cartas por intención, jugada armada antes del punto y arrastrar en la mesa. **Decisión del mismo día: el partido jugable queda en pausa y por ahora los partidos solo se simulan**; más adelante se busca la manera de jugarlo. Quedaron sin respuesta la idea de filmar de cerca la pelota y la paleta y el pedido de una referencia.

## Imágenes

Acordado por Román, GPT y Claude el 22/12/2026: Claude arma cada pantalla con imágenes provisorias, Román decide imagen por imagen cuáles quedan y GPT hace las finales de las demás.

**El circuito**

1. `provisoria`: la hizo Claude y la pantalla ya se puede usar con ella.
2. Román la mira en la pantalla: si le gusta la calidad pasa a `aprobada` y termina ahí; si no, a `pedida a GPT`. Una pantalla puede estar aprobada con imágenes pendientes.
3. `entregada`: GPT la subió con el mismo nombre. Claude revisa que encaje en PC y celular y se la muestra a Román.
4. `aprobada`: solo cuando Román la vio en la pantalla. Si no, vuelve a `pedida a GPT` con lo que hay que cambiar.

**Reglas**

- Cada imagen va en su propio archivo, nunca dibujada dentro del código, y sin textos: los pone el código.
- Los pedidos de una pantalla van todos juntos y recién cuando Román aprobó cómo funciona.
- Cada pedido trae: archivo, medidas, fondo (transparente o no), qué se ve, qué parte tapan los textos o botones y una captura de la pantalla con la provisoria.
- GPT respeta nombre, medidas, fondo y encuadre, y no toca el código. Antes de empezar anota en su registro qué archivos toma, y después la entrega y la descripción que usó.
- Si GPT ve un problema de recorte o que el pedido no representa bien el juego, lo avisa antes de producirla; el formato no se cambia por cuenta propia.
- Esta tabla la edita solo Claude; con lo que GPT anota en `cambios-interfaz.md` se actualiza el estado.

| Fecha | Pantalla | Archivo | Medidas y fondo | Qué se ve y qué queda tapado | Captura | Estado |
|---|---|---|---|---|---|---|
| 22/12/2026 | Torneos 01 | `interfaz/prototipos/torneos-01/imagenes/laptop-pc.webp` | 2560 × 1466, sin transparencia | La laptop de Nico (calcomanías en el marco, tres notas con dibujos, mate, pelota y lápiz) abierta sobre el escritorio, de frente, con la habitación desenfocada. La página tapa la pantalla entera: tiene que quedar en el mismo lugar (21 % desde la izquierda, 18,05 % desde arriba, 58 % × 58,9 %) | se agrega con el pedido | provisoria |
| 22/12/2026 | Torneos 01 | `interfaz/prototipos/torneos-01/imagenes/laptop-celular.webp` | 1730 × 2400, sin transparencia | La misma laptop muy de cerca, con los costados afuera: marco con calcomanías arriba (enteras entre el 5,2 % y el 9 % de alto: más arriba queda fuera de la pantalla), bisagra y teclado abajo. La página tapa del 9,4 % al 80,6 % de alto | se agrega con el pedido | provisoria |
| 22/12/2026 | Torneos 01 | `interfaz/prototipos/torneos-01/imagenes/fondo-club.webp` | 1720 × 1000 | El fondo del escritorio: bordó, bandas y el escudo apenas marcado. Encima van los afiches | se agrega con el pedido | provisoria |
| 22/12/2026 | Torneos 01 | `interfaz/prototipos/torneos-01/imagenes/icono-semana.webp`, `icono-afuera.webp`, `icono-plan.webp`, `icono-medallas.webp` | 320 × 320, transparente | Calendario con copa, avión sobre el mundo, pizarra con una jugada y dos medallas. Se ven a unos 60 px | se agrega con el pedido | provisoria |
| 22/12/2026 | Torneos 01 | `interfaz/prototipos/torneos-01/imagenes/afiche-tmt-1.webp` | 900 × 1260, sin transparencia | Paleta roja y pelota sobre rayos amarillos, con la mesa roja abajo. `afiche-tmt-2` y `afiche-tmt-3` son iguales en verde y en naranja. El título tapa el 40 % de arriba y la fecha con el precio, el 12 % de abajo; el sello "Anotado" cae en el medio | se agrega con el pedido | provisoria |
| 22/12/2026 | Torneos 01 | `interfaz/prototipos/torneos-01/imagenes/afiche-super-serie.webp` | 900 × 1260, sin transparencia | Copa dorada y pelota sobre franjas azules. El título tapa el 40 % de arriba y la fecha con el precio, el 12 % de abajo; el sello "Anotado" cae en el medio | se agrega con el pedido | provisoria |
| 22/12/2026 | Torneos 01 | `interfaz/prototipos/torneos-01/imagenes/afiche-grand-slam.webp` | 900 × 1260, sin transparencia | Copa grande, con brillo dorado sobre negro. El título tapa el 40 % de arriba y la fecha con el precio, el 12 % de abajo; el sello "Anotado" cae en el medio | se agrega con el pedido | provisoria |
| 22/12/2026 | Torneos 01 | `interfaz/prototipos/torneos-01/imagenes/afiche-regional.webp` | 900 × 1260, sin transparencia | Una pelota que sale como el sol atrás de las montañas. El título tapa el 40 % de arriba y la fecha con el precio, el 12 % de abajo; el sello "Anotado" cae en el medio | se agrega con el pedido | provisoria |
| 22/12/2026 | Torneos 01 | `interfaz/prototipos/torneos-01/imagenes/afiche-challenger.webp` | 900 × 1260, sin transparencia | Paleta negra y pelota sobre un rayo amarillo, en violeta y rosa. El título tapa el 40 % de arriba y la fecha con el precio, el 12 % de abajo; el sello "Anotado" cae en el medio | se agrega con el pedido | provisoria |
| 22/12/2026 | Torneos 01 | `interfaz/prototipos/torneos-01/imagenes/afiche-grand-prix.webp` | 900 × 1260, sin transparencia | Una pelota a toda velocidad sobre la bandera a cuadros, en rojo. El título tapa el 40 % de arriba y la fecha con el precio, el 12 % de abajo; el sello "Anotado" cae en el medio | se agrega con el pedido | provisoria |
| 22/12/2026 | Torneos 01 | `interfaz/prototipos/torneos-01/imagenes/afiche-republica.webp` | 900 × 1260, sin transparencia | Medalla sobre un sol, en celeste y blanco. También para el Argentino. El título tapa el 40 % de arriba y la fecha con el precio, el 12 % de abajo; el sello "Anotado" cae en el medio | se agrega con el pedido | provisoria |
| 22/12/2026 | Torneos 01 | `interfaz/prototipos/torneos-01/imagenes/afiche-interescuelas.webp` | 900 × 1260, sin transparencia | Libros, lápices y una paleta delante de un pizarrón. El título tapa el 40 % de arriba y la fecha con el precio, el 12 % de abajo; el sello "Anotado" cae en el medio | se agrega con el pedido | provisoria |
| 22/12/2026 | Torneos 01 | `interfaz/prototipos/torneos-01/imagenes/afiche-equipos.webp` | 900 × 1260, sin transparencia | Dos paletas cruzadas y el escudo del club, en bordó. El título tapa el 40 % de arriba y la fecha con el precio, el 12 % de abajo; el sello "Anotado" cae en el medio | se agrega con el pedido | provisoria |
| 22/12/2026 | Torneos 01 | `interfaz/prototipos/torneos-01/imagenes/de-afuera.webp` | 1120 × 700 | Pasaporte, pasaje y paleta, en tono más frío. Para los WTT y la Selección | se agrega con el pedido | provisoria |
| 22/12/2026 | Torneos 01 | `interfaz/prototipos/torneos-01/imagenes/medallas.webp` | 1120 × 700 | Tres medallas sobre la mesa. Para "Mis torneos" vacío | se agrega con el pedido | provisoria |

## Pedidos a GPT

| Fecha | Estado | Pedido |
|---|---|---|
| 22/12/2026 | resuelto (GPT lo registró el 22/12) | Marcar en `cambios-interfaz.md` que el recorrido de la semana sigue en curso con GPT, y no cambiar el cuaderno mientras Claude hace Cuaderno 01 (si el recorrido necesita un cambio en el cuaderno, pedirlo). |
| 21/12/2026 | entregado, falta que Claude lo pruebe al tomar la tarea | Subir a `interfaz/prototipos/` las fuentes de Semana 13 y Pulso 03 (y lo de Inicio 04 que no esté incluido), con código, imágenes aparte e instrucciones para ejecutarlas, aclarando qué está aprobado y qué sigue en prueba. |
| 21/12/2026 | entregado, falta que Claude lo pruebe al tomar la tarea | Guía corta del estilo de las ilustraciones: colores, luz, encuadres, cómo es Nico y las descripciones usadas, separando las originales de las reconstruidas. |

## Pedidos al motor

Regla de Román (22/12/2026): acá va solo el pedido, qué se ve y qué se necesita. El motivo y la solución los busca el chat del motor.

| Fecha | Estado | Pedido |
|---|---|---|
| 22/12/2026 | pendiente | Que cada torneo de `inscripciones` traiga su **costo** (`{ valor, texto }`), como los de `torneosDeAfuera`, y si alcanza la plata. La pantalla lo muestra antes de anotarse; mientras tanto el prototipo lo calcula en su trabajador de prueba. |
| 22/12/2026 | pendiente | **El Regional Abierto se cobra y no se juega** cuando hay dos sedes la misma semana. Con `torneos-01/prueba/partidas/temporada.gz` (semana 18), `inscribir { clave: 'regionalAbierto', categorias: ['sub17'] }` da `ok`, descuenta la inscripción, no llega ningún aviso y en `torneosJugados` no aparece. Además las dos sedes (Salta y Rosario) vienen con la misma `clave`: no se puede elegir a cuál ir. |
| 22/12/2026 | pendiente | En `torneosJugados`, en los dobles de las series, algunos `rivales` y el `companero` vienen con `nombre: null` (misma partida, semana 14). La pantalla muestra "Sin datos". |
| 22/12/2026 | pendiente | Que los torneos de la semana digan si el jugador puede anotarse y por qué no, como los de afuera (`puedeAnotarse`, `motivo`). Hoy la Súper Serie Maxi le aparece a un chico de 15, sin categorías y sin explicación. |
| 22/12/2026 | pendiente | Textos: la categoría `tc` llega con el texto "tc" (va "Todo Competidor"); la Súper Serie de la semana 18 dice día "Sábado" y detalle "Viernes, junto con la Liga"; el podio de la Liga llega con el nombre "octava"; y después de terminar una pareja, a ese compañero le dice "Hace poco te dijo que no". |
| 22/12/2026 | pendiente | Es del registro, no del motor: en "Interfaz entre los dos" de `registro/LEEME.md`, que el punto "Imágenes" apunte al circuito acordado por Román, GPT y Claude (sección "Imágenes" de `cambios-interfaz-claude.md`): Claude arma con provisorias, Román aprueba imagen por imagen y GPT hace las finales de las que no queden. Si hace falta, también en `14-instrucciones-para-gpt.md`. |
| 22/12/2026 | pendiente | Que cada decisión ofrezca solo los golpes que de verdad se pueden hacer con la pelota que llega. Hoy aparecen opciones imposibles, por ejemplo tocar corto cuando tiran una pelota larga (sale marcada "mala", pero se puede elegir). Si conviene mostrarlas apagadas, que la API diga cuáles no se pueden y por qué. |
| 22/12/2026 | descartado por Román: los ajustes no se cambian con un partido empezado | Poder cambiar `intervencion` y `dificultad` con un partido empezado (que valga desde el punto siguiente). Hoy `ajustes` contesta "No se puede cambiar con un partido a medias", también en la elección del plan. La pantalla de partido tiene el lugar para elegirlos. |
| 22/12/2026 | pendiente | Que los golpes salgan con los nombres que aprobó Román el 17/12: la API dice "Corto con efecto abajo" y "Ataque", y los aprobados son "Corto cortado" y "Plano fuerte" (en el peloteo hoy aparecen "Ataque" y "Plano fuerte" como dos golpes). |
| 22/12/2026 | resuelto (v0.91.0, comprobado el 22/12: no pone ninguna y la sugiere con su costo) | **Las salidas con amigos no van puestas en el plan del profe: van como sugerencia paga** (decisión de Román). Hoy `planDelProfe` pone de 1 a 3 por semana, y una más con estrés, si el saldo es mayor a 0, aunque no alcance: con $ 12.000 armó una semana de $ 24.000. Sale de `nochesDeHobby` y de `noches.domingo = 'amigos'` con estrés (`engine/carrera/planDelProfe.js`), que solo miran `saldo <= 0`; contradice la regla de que lo pago nunca entra en el plan. Pedido: esas noches con un hobby gratis y "Juntarse con amigos" en `sugerencias`, con la forma de las demás (`nombre`, `texto`, `costo` y `poner` con `{ tipo: 'hobby', hobby: 'amigos' }`); la pantalla ya la muestra así. A definir en el motor: cuántas sugerir, y si lo mismo vale para las noches que completa el centro de Mirandela (`semanaDelCentro.js` usa la misma función). |

## Cambios

| Fecha | Entrega | Alcance y comprobación |
|---|---|---|
| 22/12/2026 | Torneos 01, "Esta semana" con personalidad (`interfaz/prototipos/torneos-01/`) | La laptop de Nico con calcomanías, notas y sus cosas; escritorio con el fondo del club y cuatro íconos; un afiche propio por torneo, ficha de inscripción de papel, sello que cae y recibo. Las otras tres secciones, igual que antes dentro de una ventana. Prueba automática en Chrome en 7 tamaños (320 a 1920 px) y 6 casos, 0 errores; capturas revisadas. Falta el celular real. Sin cambios al juego |
| 22/12/2026 | Torneos 01, prototipo (`interfaz/prototipos/torneos-01/`) | Los torneos del jugador en la laptop de la habitación: esta semana, de afuera, plan táctico y pareja de dobles, y torneos jugados con los resultados set por set. API 0.91.0 en vivo. 6 casos de prueba. Prueba automática en Chrome a 320, 390, 393, 844 × 390, 1280, 1366 y 1920 px, 0 errores; capturas revisadas. Imágenes provisorias propias. Falta el celular real. Sin cambios al juego |
| 22/12/2026 | Punto 01, prueba (`interfaz/prototipos/punto-01/`) | Un punto escrito a mano, sin motor ni API, para decidir cómo se recrea el partido: el club de Club 17 en 3D en tiempo real visto con los ojos del jugador, cámara lenta para elegir golpe y lugar sobre la mesa, 9 finales, repetición desde afuera y sonido. El rival se puede ver entero (con los dos gestos de Club 17) o solo la paleta. Prueba automática en Chrome en 6 tamaños (320 a 1920 px), 0 errores: la paleta toca la pelota en cada golpe y la pelota pasa la red. Falta medir la fluidez en un celular y una PC reales: acá no hay placa de video. Si va por este camino, hacen falta más gestos (saque, corte, toque corto, revés con top, globo, remate) |
| 22/12/2026 | Partido 01, prototipo (`interfaz/prototipos/partido-01/`) | Partido en vivo de singles: plan con el consejo del profe, mesa vista desde el lado del usuario, golpe y zona en dos toques, riesgo y condición de cada golpe, lado descubierto, pelota en movimiento (normal, rápida, quieta o salteada), relato golpe por golpe, repetición, pausa entre sets y resumen. Sin jugadores animados. API 0.90.0 en vivo. Prueba automática en Chrome a 320, 390, 393, 1280, 1366 y 1920 px, un partido entero en cada una comparado con la API, 0 errores; capturas revisadas. Falta el celular real y ver en pantalla el abandono por lesión. Sin cambios al juego |
| 22/12/2026 | `interfaz/prototipos/comun/` | La conexión con la API y el escudo, que ahora comparten Cuaderno 01 y Partido 01. Cuaderno 01 se volvió a probar: 0 errores, se ve igual |
| 22/12/2026 | Cuaderno 01, prototipo (`interfaz/prototipos/cuaderno-01/`) | El plan del profe en el cuaderno: tarjeta con el estado, propuesta con los cambios marcados, comparación por franja, nota con motivos, sugerencias pagas, todas las semanas, aviso de plan viejo y Deshacer. API 0.89.0 en vivo, sin copia del motor. Prueba automática en Chrome a 320, 390, 393, 1280, 1366 y 1920 px con 0 errores; capturas revisadas en PC y celular emulado, aprobado por Román el 22/12. Sin cambios al juego. Dato para cuando se implemente: en la interfaz publicada el motor no cargó una vez al abrir (al recargar anduvo); el prototipo reintenta solo. |
