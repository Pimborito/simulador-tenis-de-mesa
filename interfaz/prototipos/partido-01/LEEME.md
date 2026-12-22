# Partido 01 · La pantalla de partido

Prototipo de Claude (22/12/2026). **No aprobado (Román, 22/12/2026): hay que rehacer la imagen y revisar las opciones; ver `registro/cambios-interfaz-claude.md`. No es parte del juego.** Solo singles: la serie de equipos y los dobles vienen después.

## Abrirlo

- Publicado: https://pimborito.github.io/simulador-tenis-de-mesa/interfaz/prototipos/partido-01/
- En la PC: `python3 -m http.server 8766` en la raíz del repo y abrir `http://localhost:8766/interfaz/prototipos/partido-01/`.

Usa la API y el motor **actuales** del repo. Hecho con la v0.90.0. Los casos de prueba están en el botón de ajustes, arriba a la derecha (también `?caso=cierre`), con cuánto se decide y la dificultad.

## Cómo se juega

- La mesa se ve desde el lado del usuario. Las paletas son las fichas de los dos: están donde dice el motor y se inclinan cuando llegan desarmados.
- Dos toques: el golpe y la zona de la mesa. La barra de cada golpe es el riesgo; las etiquetas dicen si le va bien o mal a la pelota que llega. El lado descubierto del rival se ilumina.
- Se mueve solo la pelota. En ajustes va normal, rápida o quieta (con movimiento reducido del sistema arranca quieta) y siempre se puede saltear.
- Los puntos que el usuario no decide pasan rápido, solo con su resultado.
- En PC: números para el golpe, A, S y D para la zona y espacio para saltear.

## Archivos

| Archivo | Qué hace |
|---|---|
| `principal.js` | El orden: muestra las novedades de a una y espera la decisión |
| `marcha.js` | Junta lo que entrega la API y arma la cola de novedades, sin repetir puntos ni golpes |
| `lugar.js` | De los datos del motor a metros: dónde está cada uno y por dónde va la pelota. No sabe cómo se dibuja |
| `camara.js`, `escena.js` | La perspectiva y el dibujo de la mesa |
| `relato.js` | Lo que pasó, en palabras y números |
| `vistas.js`, `estilos/` | Paneles y estilos |
| `prueba/` | Casos, trabajador y prueba automática |

Si vuelven los personajes animados, se cambia `escena.js` (y `camara.js`): `lugar.js` y `marcha.js` sirven igual. La trayectoria es una interpretación para dibujar (pique según profundidad y zona, comba según altura, tiempo según velocidad), no un cálculo del motor. De `../semana-13/` se leen letras y una ilustración; de `../cuaderno-01/`, la letra del profe; de `../comun/`, la conexión y el escudo.

## Probarlo

`python3 interfaz/prototipos/partido-01/prueba/prueba.py [carpeta] [tamaños]` con el servidor prendido (Playwright y Chrome). Juega un partido entero por tamaño comparando marcador, sets, saque y resultado con la API, a 320, 390, 393, 1280, 1366 y 1920 px. Tiene que dar 0 errores. Sin probar en pantalla: el abandono por lesión, que no salió en los partidos de prueba.
