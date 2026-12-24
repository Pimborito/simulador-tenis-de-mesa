# Las vidas guardadas

Lo que comparten la pantalla principal, crear al jugador y la habitación para jugar una misma vida.

- `vidas.js`: `crearVidas()` da `iniciar`, `listar` (los tres lugares de la mesa), `lugarLibre`, `abrir`, `guardar`, `borrar`, `copiar`, `traer` y `ajustar`; en `servicio` queda la conexión con la API para lo demás. `PANTALLAS` tiene las direcciones de cada una.
- Cada vida se guarda siempre en su lugar (`manual1`, `manual2` o `manual3`). La pantalla la recibe en la dirección, `?vida=1`, y la abre.
- La dificultad vale para todas las vidas y el motor no la guarda: queda en `localStorage` y se manda al abrir cada pantalla.
- `atender.js` es el trabajador; una pantalla con mensajes propios (como `sortear` en crear) hace el suyo con él. La base se llama `una-vida-de-mesa-prototipos`, aparte de la del juego publicado.
