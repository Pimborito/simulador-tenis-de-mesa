# Los sonidos del partido, para elegir

Página de prueba para que Román escuche dos o tres grabaciones de cada sonido del cuaderno (`pruebas/partido-jugable/`) y elija. No es parte del juego. Los elegidos reemplazan a los sonidos generados por código de `partido-jugable/js/sonido.js`.

- `preparar/fuentes.py`: qué grabación usa cada opción y qué pedazos. Una opción nueva se suma ahí.
- `preparar/preparar.py <carpeta de grabaciones>`: baja las grabaciones que falten a esa carpeta (enteras no están en el repo), corta, limpia y empareja el volumen; escribe `sonidos/`, `js/indice.js` y `CREDITOS.md`. Necesita `ffmpeg`, `numpy` y `scipy`.
- `js/sonidos.js`: hace sonar una opción, con el eco del salón. `js/muestra.js`: el peloteo de ejemplo que junta lo elegido. `js/principal.js`: la página.
- `node armar.mjs <carpeta de salida>`: la junta para publicarla.

Todas las grabaciones son CC0 (libres, también para un juego que se vende). Las de la pelota son peloteos reales: de cada uno se sacan seis piques en la mesa y seis golpes de paleta, y suena uno distinto cada vez.
