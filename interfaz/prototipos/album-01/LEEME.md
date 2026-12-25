# Album 01: la carrera en un álbum de figuritas

Prototipo de Claude (23/12/2026), aprobado por Román el 23/12/2026. Es el último de los tres objetos de la habitación, después del placard y la lata.

Se abre en https://pimborito.github.io/simulador-tenis-de-mesa/interfaz/prototipos/album-01/ (o con un servidor en la raíz del repo). Usa la API actual, sin copia del motor.

## Qué tiene

14 páginas: dos a la vez en la PC, una en pantalla parada. Se pasan con las puntas, las solapas, las flechas del teclado o el dedo.

| Solapa | Páginas |
|---|---|
| Jugador | La portada con el dueño y sus mejores marcas; Primeros pasos, Entre los mejores, Campeón y Por el mundo |
| Profe | El profe, Mis alumnos y mi club, La Selección |
| Vida | Toda la vida y Todas mis vidas (los logros que se juntan entre vidas) |
| Títulos | Títulos y medallas, y Año por año |
| Clubes | Los clubes donde jugó, con años, partidos y títulos |
| Rivales | Su clásico y los otros seis con los que más jugó, sin caras: escudo e historial. De cerca, los últimos partidos |

Las figuritas son las 41 metas y los 7 logros. La que falta es un hueco con su sombra y lo que falta. Al cumplir una meta llega un sobre: se rompe, y cada figurita se pega en su lugar.

"Avanzar semana" y "Casos de prueba" son de la prueba.

## Lo que completa la prueba

Las figuritas pegadas y la historia de la carrera salen de la API (v0.101.0). Acá cada caso abre su partida de cero, así que al recargar vuelve a empezar: en el juego se guardan con la partida.

El escudo de cada club sale de `escudoDe` (`../comun/escudo.js`): los 21 del catálogo tienen el suyo y los que nacen en la partida, el de su identidad. En la portada va la foto del personaje creado (`comun/persona/`).

## Archivos

| Archivo | Qué hace |
|---|---|
| `album.js` | El plan del álbum: páginas, orden, nombre corto y lugar de cada figurita |
| `pantalla.js` | Qué lee de la API y qué hace cada botón |
| `principal.js` | La misma pantalla suelta, con los casos de prueba y sin guardar |
| `datos.js` | De la API a lo que se muestra: lo que falta para cada meta, clubes y rivales |
| `vistas/` | El libro y cómo gira la hoja, las páginas, la figurita, el sobre y el rival |
| `estilos/` | La mesa y el libro, la figurita, lo impreso en las páginas y lo que se mira de cerca |
| `imagenes/` | Todas provisorias |
| `taller/` | Los modelos de Blender: `figuritas.py` (uno por meta), `piezas.py`, `album.py` y `recortar.py`; usan piezas de `placard-01/taller/` |
| `prueba/` | Casos, partidas, `armar.mjs` (las juega de nuevo) y `prueba.py` |

## Imágenes

Las hizo Claude en Blender, sin palabras adentro. Para reemplazar una figurita alcanza con otra de 640 × 640 con fondo transparente y el mismo nombre (el id de la meta); las medallas van con la cinta pegada al borde de arriba. `album.webp` tiene las hojas en blanco: si cambia, las hojas tienen que quedar en el mismo lugar (`--hoja-x` y `--hoja-y` de `libro.css`). El mapa de los globos es de Natural Earth, de dominio público.
