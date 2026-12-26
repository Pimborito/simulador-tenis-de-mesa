# Celular 01: las redes, las marcas, los cursos y la Selección del jugador

Hecho por Claude y aprobado por Román (25/12/2026). Se abre desde la habitación; suelto, con casos de prueba, en https://pimborito.github.io/simulador-tenis-de-mesa/interfaz/prototipos/celular-01/ (o con un servidor en la raíz del repo).

| App | Qué tiene |
|---|---|
| Inicio | La hora de verdad (la del equipo), la semana del juego, un resumen de cada app y las cuatro apps, con un numerito si hay algo para mirar |
| Redes | El perfil con el personaje creado, seguidores, títulos y marcas, alcance y fama, el community manager y las publicaciones |
| Marcas | Los contratos; cada uno se abre como una conversación, y desde ahí se rompe |
| Cursos | El próximo módulo del nivel que cursa, con su precio, y los tres niveles |
| Selección | Lo de hoy (juega el selectivo, viaja, está adentro o todavía no lo llamaron), sus lugares, los torneos y cada selectivo con sus 8 lugares y cuánto le falta |

- Las publicaciones salen de lo que le pasó: títulos, finales, semifinales y clubes. Los "me gusta" son solo para mostrar (`ME_GUSTA` de `datos.js`): salen de los seguidores de hoy, el resultado y el tiempo que pasó.
- Antes de los 13 años (`redes.porLaEdad` de la API), Redes está bloqueada (Román, 25/12/2026).
- Publicar ocupa una franja, así que el botón lleva al cuaderno. Las ofertas de marcas y los módulos del curso también llegan como aviso al avanzar la semana.
- La semana que juega un selectivo o viaja con la Selección, la app lleva numerito y la laptop muestra un afiche que la abre.
- "Avisar que no voy" aparece solo cuando `noVa` llega como verdadero o falso en `seleccion`: la semana en que se juega.
- Un aviso puede abrirlo en una app: `ir('celular', { vida, app: 'marcas' })` (ver `DESTINOS` de `comun/avisos/avisos.js`).

| Archivo | Qué hace |
|---|---|
| `pantalla.js` | Qué lee de la API y qué hace cada botón |
| `datos.js` | De la API a lo que se muestra |
| `vistas/` | El aparato con su inicio (`telefono.js`), cada app y los íconos |
| `estilos/` | Una hoja por vista; lo que comparten las apps está en `telefono.css` |
| `principal.js` | La misma pantalla suelta |
| `prueba/` | Los casos y `prueba.py`; las partidas son las del álbum y las de `../comun/prueba/` |

Está dibujado por código, sin imágenes propias. Usa las figuritas del álbum, los escudos y la foto del cuarto.
