# Las vidas guardadas

Lo que comparten la pantalla principal, crear al jugador y la habitación para jugar una misma vida.

- `vidas.js`: `crearVidas(trabajador)` da `iniciar`, `listar` (los tres lugares de la mesa), `lugarLibre`, `empezar`, `abrir`, `guardar`, `borrar`, `copiar`, `traer` y `ajustar`; en `servicio` queda la conexión con la API para lo demás.
- Cada vida se guarda siempre en su lugar (`manual1`, `manual2` o `manual3`). Volver a entrar a la que ya está abierta no la lee de nuevo.
- La dificultad vale para todas las vidas y el motor no la guarda: queda en `localStorage` y se manda al abrir el juego.
- `apuntes(lugar)` y `apuntar(lugar, cambios)`: lo que cada vida elige en las pantallas y al motor no le importa (como qué frena a "Hasta que pase algo"). Queda en `localStorage`, se borra con la vida y no viaja en la copia.
- `atender.js` es el trabajador; `juego-01/trabajador.js` le suma los mensajes propios de las pantallas (como `sortear`, de crear). La base se llama `una-vida-de-mesa-prototipos`, aparte de la del juego publicado.
