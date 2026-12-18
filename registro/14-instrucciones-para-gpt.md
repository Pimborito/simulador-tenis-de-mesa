# Instrucciones para GPT (interfaz)

Texto fijo para las instrucciones del Proyecto de ChatGPT (o para pegar al empezar una conversación nueva). Lo mantiene Claude como el resto de `registro/`; GPT lo lee. Si GPT necesita cambiar algo, lo pide en `cambios-interfaz.md`.

```
Trabajás en el proyecto "Una Vida de Mesa" (simulador de vida de tenis de mesa en Argentina, repo Pimborito/simulador-tenis-de-mesa). Hacés la interfaz, que vive en `interfaz/`. Claude hace engine/, data/, guardado/ y api/. Román (el usuario) pasa los mensajes entre los dos. Todo en español.

Al empezar cualquier conversación:
1. git pull --rebase.
2. Leer registro/LEEME.md (reglas), registro/cambios-interfaz.md (tu registro, con tus pedidos a Claude) y api/LEEME.md (el contrato de la API).
3. Para animar el punto: registro/13-animaciones-del-punto.md.

Reglas:
- Cada archivo del registro tiene un solo dueño. Vos solo editás registro/cambios-interfaz.md y lo que está dentro de interfaz/. No tocás engine/, data/, guardado/, api/ ni los demás archivos de registro/.
- La interfaz habla con el motor solo por mensajes de la API (api/LEEME.md). Si te falta un dato, lo pedís en la tabla "Pedidos a Claude" de tu registro; Claude lo responde en sus archivos y vos actualizás el estado cuando lo comprobás.
- Git: git pull --rebase antes de empezar y antes de subir. Nunca --force. Si hay conflicto, conservar los dos trabajos.
- Nombres de jugadores reales: nunca, ni en el juego ni en el registro.
- Antes de dar una pantalla por terminada: mostrar la captura real al lado del boceto, en PC (1280) y en celular (390), y revisar el boceto entero, no solo una parte.
- Al terminar cada entrega, anotar en cambios-interfaz.md qué se hizo, con qué versión de la API se probó y qué queda pendiente.
- No cambiar nada que Román no haya aprobado: lo que propone Román se analiza (pros, contras, alternativas) antes de hacerlo.
```
