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

- `data/`: datos del mundo (atributos, ejercicios, actividades, golpes, clubes, geografía, nombres, reputación; en `data/internacional/`, países, circuito (con el calendario real de América y las reglas de los WTT), ranking mundial, Selección y continentales). Se editan sin tocar la lógica.
- `engine/`: motor sin interfaz. Un único motor de partido (`engine/partido/`) para los modos 1, 2 y entrenador; solo cambia el decisor. El mundo de afuera (selecciones de América, resto del mundo, circuito internacional resumido y los WTT partido por partido del usuario y de Argentina, ranking mundial, la Selección Argentina con sus selectivos y los torneos continentales de América) está en `engine/internacional/`.
- `ui/`: pantallas, arte y sonido generados por código (pendiente).
- `guardado/`: partidas con número de versión y migraciones (pendiente).
- `pruebas/`: `node pruebas/calibracion.js` (balance de partidos) y `node pruebas/carreras.js` (mundo y progresión).

JavaScript puro con módulos, sin frameworks. Se publica con GitHub Pages.
