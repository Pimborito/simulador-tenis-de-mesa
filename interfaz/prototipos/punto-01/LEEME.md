# Punto 01: un punto del partido en 3D

Prueba de Claude (22/12/2026) para decidir si el partido se recrea así. Es un solo punto, 10 iguales en el quinto set, con una elección en el medio. **Está escrito a mano: no usa el motor ni la API.** Estado: **no aprobado** (22/12/2026), obliga a animar a los jugadores.

Se abre en https://pimborito.github.io/simulador-tenis-de-mesa/interfaz/prototipos/punto-01/ (o con un servidor en la raíz del repo).

## Qué muestra

- El club de `club-17/` (GPT) con una mesa en el centro, vista con los ojos del jugador. En la PC la cámara sube al decidir; en el celular parado mira desde más arriba.
- La pelota con vuelo, pique, efecto, estela y sombra. Cámara lenta mientras se elige golpe y lugar de la mesa: espera todo lo que haga falta.
- 9 finales (3 golpes por 3 lugares), repetición desde afuera, sonido y baja de luz por ser un punto que define.
- En "Prueba": el rival entero o solo su paleta, y los cuadros por segundo con la definición. Si baja de 45, achica la definición sola (`?fija` lo evita).

Los gestos son los dos que ya existían en Club 17, top de derecha y bloqueo de revés; el saque usa el de revés. Falta un gesto por cada golpe del juego.

## Archivos

| Archivo | Qué hace |
|---|---|
| `principal.js` | El tiempo: jugar, frenar, elegir, terminar, repetir |
| `pantalla.js`, `estilos.css` | Lo escrito encima de la escena |
| `punto/guion.js` | Los golpes y los finales |
| `punto/vuelo.js`, `punto/jugada.js` | El vuelo de la pelota y la línea de tiempo de los dos |
| `escena/` | Lo que se ve. `gesto.js` y `brazo.js` son los de Club 17 |
| `recursos/` | Las mallas, hechas por `preparar/convertir.mjs` desde `Club-17-fuentes.zip` |
| `lib/` | Three.js 0.180 (MIT, con su licencia) |
| `prueba/prueba.py` | 6 tamaños y los 9 finales |
