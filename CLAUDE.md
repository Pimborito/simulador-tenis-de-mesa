# Simulador de vida de tenis de mesa

Juego web para celular: una vida de tenis de mesa en Argentina que pasa de jugador a entrenador.

## Antes de trabajar

- El registro del proyecto (decisiones, diseño, pendientes, estado actual) está en un Doc de Claude:
  https://claude.ai/artifact/5qdQCP9fYZLDZkqJYkcFk3
  Leer primero la pestaña "Estado actual", después "Decisiones" y "Pendientes".
  Antes de proponer algo, revisar "Decisiones" y "Descartado".
- El registro se actualiza después de cada cambio, sin preguntar.

## Reglas del proyecto

- Todo en español: respuestas, nombres de código y comentarios.
- Nada se implementa sin explicar antes cómo se haría y tener aprobación del usuario.
- El código queda bien organizado desde el principio: que la versión terminada parezca hecha de una sola vez, sin parches.
- Propuestas ambiciosas; el riesgo de cada una se marca pero no se usa para recortarlas.

## Estructura

- `data/`: datos del mundo (atributos, ejercicios, actividades, golpes, clubes, geografía, nombres, reputación, carga, estrés y lesiones, y `economia.js`: precios en pesos de 2026, inflación, familias, deuda y préstamos, ingresos; en `data/internacional/`, países, circuito (con el calendario real de América y las reglas de los WTT), ranking mundial, Selección, continentales y Europa (Mirandela, concentraciones, ligas de Portugal y Francia, mercado de pases)). Se editan sin tocar la lógica.
- `engine/`: motor sin interfaz. Un único motor de partido (`engine/partido/`) para los modos 1, 2 y entrenador; solo cambia el decisor. El mundo de afuera (selecciones de América, resto del mundo, circuito internacional resumido y los WTT partido por partido del usuario y de Argentina, ranking mundial, la Selección Argentina con sus selectivos, los torneos continentales de América y Europa: Mirandela, las ligas de Portugal y Francia y el mercado de pases) está en `engine/internacional/`. Quien vive en Europa (`residencia`) no juega lo de FeTeMBA (`estaEnElPais`), pero vuelve al Campeonato Argentino, a los selectivos y a lo de la Selección. La carga de entrenamiento y partidos y el cansancio están en `engine/carga.js` (lo que pasa de la carga habitual cansa más; la resistencia baja cuánto cansa y acelera la vuelta); las lesiones por zona, la vuelta gradual y las recaídas, en `engine/lesiones.js`; cómo se cuida un jugador del mundo (semana más suave, torneos que saltea, parate o dejar por quemarse, la facultad), en `engine/cuidado.js`. La carrera del usuario está en `engine/carrera/`: la partida con sus tres arranques y las decisiones de la carrera (`partida.js`), la semana del usuario con sus frenos (`semanaDelUsuario.js`: su entrenamiento pasa siempre por `simularSemana`), el profe fijo de cada jugador que arma la sesión, escucha o no los pedidos y da clases particulares (`profe.js`), la ocupación y la plantilla (`vida.js`), el libro de pases y los clubes que crecen o caen (`pases.js`), el Interescuelas, la recategorización de inactivos, los rivales, el historial con el legado y un decisor automático para las pruebas. La etapa entrenador está en `engine/entrenador/` (v0.26): empieza de ayudante (2 alumnos) y llega a principal; los cursos en 3 niveles (`cursos.js`: el 1 se suele hacer de jugador, el 2 y el 3 de entrenador y habilitan selecciones y torneos internacionales), el profe del usuario dentro del club (`profeDelUsuario.js`), la semana con sus acciones (`semanaDelEntrenador.js`: plan de sesiones, pedidos, charlas, psicólogo, videos), el plan del time-out (`timeout.js`), el scouting y reclutar (`scouting.js`), el prestigio y los alumnos formados (`prestigio.js`), las ofertas de principal (`ofertas.js`) y su decisor automático, y los negocios (`negocios.js`: reventa de material y TMT propio). Los datos están en `data/entrenador.js`. La economía (v0.27) está en `engine/economia/`: la cuenta con índice de inflación y presupuesto (`cuenta.js`), la familia que sostiene al jugador hasta los 24 (`familia.js`), los préstamos de la familia y del banco (`prestamos.js`), los precios de cada cosa (`costos.js`), lo que se paga y se cobra cada semana del jugador y del entrenador (`semanaDelJugador.js`, `semanaDelEntrenador.js`) y el cierre con deuda, ayuda, semana de ajuste con changas y quiebra (`cierre.js`). Con saldo bajo las cosas no esenciales se bloquean; la cuota, el material y la vida no. El motor de partido no toca plata.
- `ui/`: pantallas, arte y sonido generados por código (pendiente).
- `guardado/`: partidas con número de versión y migraciones (pendiente).
- `pruebas/`: `node pruebas/calibracion.js [partidos]` (balance de partidos) `node pruebas/carreras.js [años] [semilla]` (mundo y progresión) y `node pruebas/vidas.js [años] [vidas] [semilla] [arranques] [años de entrenador] [familia]` (partidas completas del usuario con el decisor automático; el último argumento sigue la etapa entrenador). En `pruebas/revisiones/`, revisiones puntuales (entre ellas `entrenador.js`: cursos, ayudante, plan, scouting, ofertas y time-out, y `economia.js`: familia, bloqueos, préstamos, deuda, quiebra, reventa y TMT propio) (cada archivo dice al principio qué mira, cómo se usa y qué tiene que dar): llaves FATM, torneos abiertos contra la Liga, el usuario en lo nacional, con la Selección, en los WTT y viviendo en Europa (Mirandela), los WTT juveniles en Argentina, y el estrés, el cansancio y las lesiones del mundo.

JavaScript puro con módulos, sin frameworks. Se publica con GitHub Pages.

## Notas para trabajar

- Nombres de jugadores reales: nunca, ni en el juego ni en el registro (ver Decisiones). Solo datos agregados.
- Antes de subir una versión: `node --check` de lo tocado, `node pruebas/calibracion.js 1000`, `node pruebas/carreras.js 3 7`, `node pruebas/vidas.js 3` si se tocó la carrera, y las revisiones de `pruebas/revisiones/` que toquen lo cambiado. Comparar la velocidad por semana con la versión anterior (en Versiones).
- Versión: subir `package.json` y escribir el commit en español, con lo que cambió y lo que dieron las pruebas.
- Commit y push: `git -c user.name="Claude" -c user.email="noreply@anthropic.com" commit` y `git -c push.negotiate=true push`.
- Registro (Doc de Claude): después de cada versión se actualizan Estado actual (Etapa, Último paso, Próximo paso y una entrada arriba en Últimos cambios), Versiones (fila nueva debajo de la última), Decisiones (fila nueva arriba de todo), Pendientes (tildar lo hecho con una línea de cómo se resolvió; sumar lo nuevo al final) y, si hay datos reales nuevos, Mundo real. Las filas de tabla se insertan como bloques (row > cell > paragraph > text); en markdown, el Doc las rechaza.
