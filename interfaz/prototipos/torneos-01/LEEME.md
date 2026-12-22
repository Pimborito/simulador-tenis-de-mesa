# Torneos 01: los torneos del jugador en la laptop

Prototipo de Claude (22/12/2026), **pendiente de que Román lo apruebe**. El jugador se anota a los torneos desde la laptop de su habitación. Abre con la laptop ya en primer plano: tocarla desde la habitación (Inicio, de GPT) queda para cuando se implemente. La cartelera del club es para la etapa de entrenador.

Se abre en https://pimborito.github.io/simulador-tenis-de-mesa/interfaz/prototipos/torneos-01/ (o con un servidor en la raíz del repo). Usa la API actual, sin copia del motor. Los partidos solo se simulan.

## Qué tiene

- **Esta semana:** los torneos para anotarse, categorías, dobles, costo, cuánta plata queda, y el dobles de las series con el equipo.
- **De afuera:** los WTT y Grand Smash de las próximas 12 semanas, con el viaje, el costo y las chances de entrar.
- **Mi plan:** el plan táctico, con ganados y perdidos de cada uno, y la pareja de dobles.
- **Mis torneos:** todo lo jugado con su planilla. Al avanzar la semana, los partidos se cargan set por set; "Ver todo" lo saltea.

"Avanzar semana" y "Casos de prueba" son de la prueba: en el juego, la semana se avanza desde la habitación y los avisos se contestan ahí.

## Lo que completa la prueba

`prueba/trabajador.js` agrega el costo de la inscripción y el nombre de la categoría "tc", que la API todavía no da (ver "Pedidos al motor" en `registro/cambios-interfaz-claude.md`). Cuando lleguen, se borra `conLoPedido`.

## Archivos

| Archivo | Qué hace |
|---|---|
| `principal.js` | El estado y qué hace cada botón |
| `datos.js` | De la API a lo que se muestra: nombres, imagen de cada torneo, orden |
| `vistas/` | Las cuatro pestañas |
| `estilos/laptop.css` | La foto y dónde cae la página sobre su pantalla |
| `estilos/pagina.css` | La página |
| `imagenes/` | Todas provisorias, una por archivo |
| `prueba/` | Casos, partidas ya jugadas (`armar.mjs` las rehace) y `prueba.py` |

## Imágenes

Las hizo Claude con geometría 3D y luz calculada, sin personas. La laptop sale de la habitación de Inicio 04 (GPT), con teclado y bisagra nuevos; los afiches, del club de Club 17 (GPT) con objetos sobre la mesa. Al reemplazar `laptop-pc.webp` (2560 × 1466) o `laptop-celular.webp` (1730 × 2400), la pantalla de la laptop tiene que quedar en el mismo lugar: las medidas están arriba de todo en `laptop.css`.
