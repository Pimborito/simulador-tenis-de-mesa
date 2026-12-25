# Habitación 01: provisoria

A donde se entra al empezar o continuar una vida desde `juego-01/`. Muestra los datos de la vida y los seis objetos con su cartel. El cuaderno, la laptop y el placard ya abren; los otros tres, todavía no (`CONECTADOS`, en `pantalla.js`).

La foto es el cuarto 3D de Inicio 04, quieto, con los tres objetos que le faltaban (placard, lata y álbum). Se ve a Nico y no al personaje creado: se reemplaza por la habitación nueva.

- `pantalla.js` y `estilos/habitacion.css`: la pantalla. `medidas.js` dice dónde cae cada objeto y lo escribe el taller.
- `taller/foto.py <copia de inicio-04 con three y esbuild> 2560 1290`: saca las dos fotos (unos 15 segundos). `objetos.js` son los tres objetos nuevos y `foto.js`, la cámara.
