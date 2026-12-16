# Interfaz de Una vida de mesa

La interfaz se ejecuta desde un servidor web en la raíz del proyecto. Abrir `/interfaz/`.

- `juego.js` coordina el estado de la sesión, los eventos y las respuestas recibidas.
- `estado.js` define los valores iniciales de la interfaz.
- `servicio.js` crea la conexión con el cliente público de la API.
- `vistas/` contiene las funciones de presentación, organizadas por área. Cada una recibe los datos necesarios para dibujar.
- `estilo.css` contiene el estilo provisional.

La interfaz utiliza mensajes a la API. No importa reglas del motor ni de los datos. El estado de la partida continúa siendo responsabilidad de la API. El controlador conserva el estado visual y enlaza las acciones de las vistas con los mensajes.

La separación es inicial: el controlador de eventos todavía concentra las acciones de todas las pantallas. Al ampliar áreas conviene dividir también esos controladores y sumar pruebas de integración.
