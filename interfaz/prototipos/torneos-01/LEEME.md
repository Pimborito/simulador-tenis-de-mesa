# Torneos 01: los torneos del jugador en la laptop

Prototipo de Claude (22/12/2026), **pendiente de que Román lo apruebe**. El jugador se anota a los torneos desde la laptop de su habitación. Abre con la laptop ya en primer plano: tocarla desde la habitación (Inicio, de GPT) queda para cuando se implemente. La cartelera del club es para la etapa de entrenador.

Se abre en https://pimborito.github.io/simulador-tenis-de-mesa/interfaz/prototipos/torneos-01/ (o con un servidor en la raíz del repo). Usa la API actual, sin copia del motor. Los partidos solo se simulan.

## Qué tiene

La laptop es la del jugador: calcomanías, notas pegadas y sus cosas alrededor. Al abrirla está su escritorio, con el fondo del club y cuatro íconos.

- **Esta semana:** los torneos son afiches sobre el escritorio, cada uno con su letra y su color. Al tocar uno se ve en grande con su ficha de inscripción (categorías y dobles se marcan con una cruz) y, al anotarse, le cae el sello. Abajo, un recibo con lo que gastás y lo que te queda.
- **De afuera, Mi plan y Mis torneos:** abren en una ventana, todavía con el diseño anterior. Aprobado para después: pasajes de avión, pizarra táctica y pared de medallas.

`prueba/afiches.html` muestra todos los afiches juntos.

"Avanzar semana" y "Casos de prueba" son de la prueba: en el juego, la semana se avanza desde la habitación y los avisos se contestan ahí.

## Lo que completa la prueba

`prueba/trabajador.js` agrega el costo de la inscripción y el nombre de la categoría "tc", que la API todavía no da (ver "Pedidos al motor" en `registro/cambios-interfaz-claude.md`). Cuando lleguen, se borra `conLoPedido`.

## Archivos

| Archivo | Qué hace |
|---|---|
| `principal.js` | El estado y qué hace cada botón |
| `datos.js` | De la API a lo que se muestra: nombres, imagen de cada torneo, orden |
| `carteles.js` | Qué afiche, título y bajada lleva cada torneo |
| `vistas/` | Las cuatro secciones |
| `estilos/laptop.css` | La foto y dónde cae la página sobre su pantalla |
| `estilos/escritorio.css` | El escritorio, los íconos, la ficha, el recibo y las ventanas |
| `estilos/afiches.css` | La letra y el color de cada afiche, y el sello |
| `estilos/pagina.css` | Lo que hay adentro de las ventanas |
| `fuentes/` | Las letras de los afiches, todas de licencia libre (OFL) |
| `imagenes/` | Todas provisorias, una por archivo |
| `prueba/` | Casos, partidas ya jugadas (`armar.mjs` las rehace) y `prueba.py` |

## Imágenes

Las hizo Claude con geometría 3D y luz calculada, sin personas. La laptop sale de la habitación de Inicio 04 (GPT), con teclado y bisagra nuevos; los afiches y los íconos son objetos propios; `de-afuera` y `medallas` salen del club de Club 17 (GPT). Al reemplazar `laptop-pc.webp` (2560 × 1466) o `laptop-celular.webp` (1730 × 2400), la pantalla de la laptop tiene que quedar en el mismo lugar: las medidas están arriba de todo en `laptop.css`. En los afiches (900 × 1260, sin textos) los títulos ocupan el 40 % de arriba y la fecha con el precio, el 12 % de abajo.
