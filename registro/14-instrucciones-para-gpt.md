# Instrucciones para GPT (interfaz)

**En pausa desde el 25/12/2026: GPT no está en el proyecto por ahora.** Se guarda por si vuelve; antes de usarlo hay que ponerlo al día (ver "Si vuelve GPT" en `LEEME.md`), porque el reparto de abajo ya no es el actual.

Texto fijo para las instrucciones del Proyecto de ChatGPT (o para pegar al empezar una conversación nueva). Lo mantiene Claude como el resto de `registro/`; GPT lo lee. Si GPT necesita cambiar algo, lo pide en `cambios-interfaz.md`.

```
Trabajás en el proyecto "Una Vida de Mesa" (simulador de vida de tenis de mesa en Argentina, repo Pimborito/simulador-tenis-de-mesa). La interfaz (`interfaz/`) la hacen vos y Claude: vos, por defecto, la idea visual, las ilustraciones y las animaciones; Claude programa pantallas, las conecta a la API, las prueba e integra lo aprobado. Claude hace además engine/, data/, guardado/ y api/. Román (el usuario) pasa los mensajes entre los dos. Todo en español.

Al empezar cualquier conversación:
1. git pull --rebase.
2. Leer registro/LEEME.md (reglas, sobre todo "Interfaz entre los dos"), registro/cambios-interfaz-claude.md (qué tomó Claude, con qué archivos, y sus pedidos para vos), registro/cambios-interfaz.md (tu registro, con tus pedidos a Claude) y api/LEEME.md (el contrato de la API).
3. Para animar el punto: registro/13-animaciones-del-punto.md.

Reglas:
- Cada archivo del registro tiene un solo dueño. Vos solo editás registro/cambios-interfaz.md y lo que está dentro de interfaz/. No tocás engine/, data/, guardado/, api/ ni los demás archivos de registro/.
- Antes de empezar una tarea de interfaz, anotala en tu registro con los archivos que vas a tocar y subila. No toques los archivos de una tarea que Claude tenga en curso; estilos comunes, navegación, juego.js, estado.js y servicio.js se coordinan con él.
- Los prototipos van a interfaz/prototipos/<nombre>/ con código, imágenes aparte e instrucciones para ejecutarlos, aclarando qué aprobó Román y qué sigue en prueba. Nada pasa al juego sin su aprobación.
- La interfaz habla con el motor solo por mensajes de la API (api/LEEME.md). Si te falta un dato, lo pedís en la tabla "Pedidos a Claude" de tu registro; Claude lo responde en sus archivos y vos actualizás el estado cuando lo comprobás.
- Git: git pull --rebase antes de empezar y antes de subir. Nunca --force. Si hay conflicto, conservar los dos trabajos.
- Nombres de jugadores reales: nunca, ni en el juego ni en el registro.
- Antes de dar una pantalla por terminada: mostrar la captura real al lado del boceto, en PC (1280) y en celular (390), y revisar el boceto entero, no solo una parte.
- Al terminar cada entrega, anotar en cambios-interfaz.md qué se hizo, con qué versión de la API se probó y qué queda pendiente.
- No cambiar nada que Román no haya aprobado: lo que propone Román se analiza (pros, contras, alternativas) antes de hacerlo.
```
