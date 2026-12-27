# Los sonidos del partido, para elegir

Página de prueba para que Román escuche dos o tres grabaciones de cada sonido del cuaderno (`pruebas/partido-jugable/`) y elija. No es parte del juego. Un grupo con una sola opción en `preparar/fuentes.py` ya está elegido, y el cuaderno lo usa solo.

- `preparar/fuentes.py`: qué grabación usa cada opción y qué pedazos. Una opción nueva se suma ahí.
- `preparar/preparar.py <carpeta de grabaciones>`: baja las grabaciones que falten a esa carpeta (enteras no están en el repo), corta, limpia y empareja el volumen; escribe `sonidos/`, `js/indice.js` y `CREDITOS.md`. Necesita `ffmpeg`, `numpy` y `scipy`.
- `js/sonidos.js`: hace sonar una opción; la usa también el cuaderno. `js/muestra.js`: el peloteo de ejemplo que junta lo elegido. `js/principal.js`: la página.
- `node armar.mjs <carpeta de salida>`: la junta para publicarla.

Todas las grabaciones son CC0 (libres, también para un juego que se vende). Las de la pelota son golpes sueltos: hasta seis piques en la mesa y seis de paleta, y suena uno distinto cada vez.

Ya las escuchó y no le gustaron (27/12/2026), así que no se vuelven a ofrecer: la pelota sacada de peloteos (265041, 610681, 594450), los aplausos 462362, 858309 y 481646, y los lamentos 764324, 870634 y 480773. Tampoco quiso eco.
