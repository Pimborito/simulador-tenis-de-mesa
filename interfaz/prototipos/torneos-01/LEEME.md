# Torneos 01: los torneos del jugador en la laptop

Prototipo de Claude (22/12/2026), **aprobado entero por Román el 22/12**; faltan los 12 afiches finales, que hace GPT (ver `pedido-afiches/`). El jugador se anota a los torneos desde la laptop de su habitación. En el juego se abre tocándola en la habitación, con la partida de verdad, o con "Ver torneos" cuando el cuaderno frena por uno. La cartelera del club es para la etapa de entrenador.

Se abre en https://pimborito.github.io/simulador-tenis-de-mesa/interfaz/prototipos/torneos-01/ (o con un servidor en la raíz del repo). Usa la API actual, sin copia del motor. Los partidos solo se simulan.

## Qué tiene

La laptop es la del jugador: calcomanías en el marco y sus cosas alrededor. Al abrirla está su escritorio, con el fondo del club y siete íconos.

- **Esta semana:** los torneos son afiches sobre el escritorio, cada uno con su letra y su color. Al tocar uno se ve en grande con su ficha de inscripción (categorías y dobles se marcan con una cruz) y, al anotarse, le cae el sello. Abajo, un recibo con lo que gastás y lo que te queda. Los WTT de esta semana que podés jugar también tienen su afiche; de cerca se ven con su pasaje y su control, como en De afuera. El viaje se paga solo si entra: en el recibo va aparte.
- **De afuera:** los WTT y Grand Smash de las próximas 12 semanas son pasajes, con el mapa del destino, el costo del viaje y las chances de entrar como un sello. De cerca, el pasaje y su control de entrada. Con la beca de proyección, arriba va su credencial (por qué la ganó, un cupón por viaje y cuánto dura) y los pasajes que cubre dicen "Con la beca"; a un titular, los de la Argentina le dicen "Pago" y no gastan cupón.
- **Mi plan:** una pizarra con la jugada de cada plan en tiza y cuánto ganaste y perdiste con él; el elegido queda en un círculo. Pegada con un imán, la ficha de la pareja de dobles.
- **Mis torneos:** la pared con las medallas (final y semifinales) y, abajo, una carpeta con una hoja por torneo, separadas por año; las solapas eligen el tipo. Al tocar una hoja o una medalla se ve la planilla; en un torneo por equipos, también con quiénes estuvo y todas las series del equipo. También dice con qué plan táctico salió: una vez arriba si fue el mismo en todos los partidos, o debajo de cada rival si cambió; los partidos que no lo guardaron no dicen nada.
- **Equipos:** el sitio de la Liga de Equipos y la Copa de Clubes, que ocupa toda la pantalla de la laptop y tiene sus propias secciones: Inicio (cómo va su equipo en las dos), Resultados, Próximos, Competencias (la edición en juego y la anterior, con cada división, etapa, zona y llave) y Mi equipo (quiénes son, cuánto jugó cada uno y todas las series). Al tocar una serie jugada se ve quiénes jugaron. Sale de `torneosPorEquipos`.
- **Rankings:** la planilla de la federación con tres solapas: Federación (cualquier división, Damas o Caballeros, hasta 100 puestos), Campeones (la Carrera de Campeones: todas las categorías, con quiénes van al Nacional) y Mundial. La fila propia va en amarillo y queda siempre a la vista. Viviendo en Europa se suma la solapa "Mi liga", con la tabla de su liga (`europa.tabla` de `inicioJugador`), y es la que abre primero.
- **Clubes:** un banderín por club, con sus colores (`coloresDe`, de `comun/escudo.js`), su escudo y su nivel; de cerca, su ficha. Abajo, la repisa con los últimos campeones, con las copas del álbum.

Debajo de los afiches de "Esta semana" está **Lo que viene** (`vistas/viene.js`, pantalla `torneosQueVienen` de la API): los torneos de las próximas 8 semanas, lo que cuestan y si alcanza la plata. En el celular se llega con la tira de papel de arriba. Aprobado por Román el 25/12/2026.

Si un torneo abierto coincide con la fecha del equipo, lleva una nota pegada y en su ficha se elige si se falta (`faltarAlEquipo`).

Aprobado por Román el 25/12/2026.

`prueba/afiches.html` muestra todos los afiches juntos.

No guarda por su cuenta: el jugador guarda desde el menú. La semana se avanza en el cuaderno, que es donde se ven los resultados recién jugados. El botón de volver del celular va del torneo a la lista y de la lista a la habitación.

## La del entrenador (borrador del 30/12/2026, sin aprobar)

La misma laptop abierta desde la oficina (`pantallaDelEntrenador`), con cuatro secciones: **Mis alumnos** (`vistas/alumnos.js` y `entrenador/modelo.js`: los de ahora y los que ya no están, y de cada uno sus medallas y planillas año por año), y **Equipos**, **Rankings** y **Clubes**, que son las del jugador vistas desde el entrenador (todos los equipos de su club en "Mis equipos", con sus alumnos resaltados). El historial de cada alumno espera un arreglo del motor (ver `registro/cambios-interfaz-claude.md`).

## Archivos

| Archivo | Qué hace |
|---|---|
| `pantalla.js` | La pantalla del juego: qué hace cada botón, los mensajes y el guardado |
| `modelo.js` | Lo que se está mirando y lo que dice la API |
| `principal.js` | La misma pantalla suelta, con los casos de prueba y sin guardar |
| `servicio.js`, `imagenes.js` | La conexión con la API, que pone quien la abre, y dónde están las imágenes |
| `datos.js` | De la API a lo que se muestra: nombres, imagen de cada torneo, orden |
| `carteles.js` | Qué afiche, título y bajada lleva cada torneo |
| `vistas/` | Las secciones; `planilla.js` son las piezas de las tablas, que comparten Rankings y Equipos |
| `equipos/` | El sitio de la Liga y la Copa: `modelo.js` (qué se mira), `vista.js` (las secciones), `piezas.js` (serie, fecha, tabla, llave, podio) y sus estilos |
| `taller/equipos.py` | El ícono y la tapa del sitio, en 3D |
| `estilos/laptop.css` | La foto y dónde cae la página sobre su pantalla |
| `estilos/escritorio.css` | El escritorio, los íconos, la ficha de papel y el recibo |
| `estilos/afiches.css` | La letra y el color de cada afiche, y el sello |
| `estilos/{pasajes,pizarra,medallas,rankings,clubes,viene}.css` | Lo propio de cada sección |
| `fuentes/` | Las letras de los afiches, todas de licencia libre (OFL) |
| `imagenes/` | Todas provisorias, una por archivo |
| `taller/iconos.py` | El código de Blender de los íconos de Rankings y Clubes |
| `prueba/` | Casos, partidas ya jugadas (`armar.mjs` las rehace) y `prueba.py` |

## Imágenes

Las hizo Claude con geometría 3D y luz calculada, sin personas. La laptop sale de la habitación de Inicio 04 (GPT), con teclado y bisagra nuevos; los afiches, los íconos y las medallas son objetos propios. Los mapas salen de Natural Earth, de dominio público. Al reemplazar `laptop-pc.webp` (2560 × 1466) o `laptop-celular.webp` (1730 × 2400), la pantalla de la laptop tiene que quedar en el mismo lugar: las medidas están arriba de todo en `laptop.css`. En los afiches (900 × 1260, sin textos) los títulos ocupan el 40 % de arriba y la fecha con el precio, el 12 % de abajo.
