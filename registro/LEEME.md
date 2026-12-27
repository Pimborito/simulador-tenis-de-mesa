# Registro del proyecto

Esta carpeta es el registro oficial de "Una Vida de Mesa" (simulador de vida de tenis de mesa). Lo usan los dos chats de Claude; los dos lo leen, pero cada archivo tiene un solo dueño (ver "Reglas para quien edite"). **GPT no está en el proyecto por ahora (Román, 25/12/2026)**; podría volver para alguna imagen: ver "Si vuelve GPT". Antes estaba en un Doc de Claude; desde el 14/12/2026 la fuente oficial es esta carpeta.

## Cómo retomar el proyecto

1. Leer `01-estado-actual.md`, después `05-decisiones.md` y `07-pendientes.md`. **Leer también `cambios-interfaz-claude.md`**: es el registro de la interfaz (`interfaz/`), con los "Pedidos al motor".
2. Antes de proponer algo, revisar `05-decisiones.md` y `06-descartado.md`.
3. El diseño completo está en `03-diseno-del-juego.md` y los datos reales del mundo en `04-mundo-real.md`.

## Archivos

| Archivo | Qué tiene |
|---|---|
| `01-estado-actual.md` | Etapa, último paso, próximo paso y últimos cambios |
| `02-ficha-del-proyecto.md` | Ficha corta del proyecto |
| `03-diseno-del-juego.md` | Diseño del juego |
| `04-mundo-real.md` | Datos reales (agregados) del mundo |
| `05-decisiones.md` | Decisiones tomadas (la más nueva arriba) |
| `06-descartado.md` | Lo que se descartó y por qué |
| `07-pendientes.md` | Lo que falta hacer |
| `08-consultas.md` | Consultas abiertas |
| `09-versiones.md` | Historial de versiones |
| `cambios-interfaz.md` | Historia de la interfaz que hizo GPT, cerrada el 25/12/2026: sus decisiones aprobadas siguen valiendo y sus pendientes pasaron a `cambios-interfaz-claude.md` |
| `cambios-interfaz-claude.md` | Registro de la interfaz: lo aprobado, tareas tomadas con sus archivos, imágenes, pendientes y pedidos al motor |
| `10-mapa-del-jugador.md`, `11-mapa-del-entrenador.md` | Mapas de pantallas y funciones |
| `12-auditoria-motor-de-partido.md` | Auditoría del motor de partido (17/12/2026): cómo se resuelve un punto, qué falta para decidir golpe a golpe y propuesta por etapas |
| `13-animaciones-del-punto.md` | Lista de animaciones del punto (familias de golpe, movimiento, pelota, reacciones, partido, cámara) y qué datos da la API hoy y con cada etapa |
| `14-instrucciones-para-gpt.md` | En pausa: texto fijo para las instrucciones de GPT, por si vuelve |

## La interfaz (desde el 25/12/2026)

- **La hace entera el chat de interfaz:** la idea visual, las ilustraciones, las animaciones, programar las pantallas, conectarlas a la API y probarlas.
- **Imágenes:** Román aprueba imagen por imagen cuáles quedan. Los estados, las reglas y la tabla con cada imagen están en "Imágenes" de `cambios-interfaz-claude.md`.
- **Prototipos:** `interfaz/prototipos/<nombre>/`, con el código, las imágenes en archivos aparte y las instrucciones para ejecutarlo, y qué está aprobado por Román y qué sigue en prueba. Tienen que alcanzar para reconstruir la prueba. No son parte del juego.
- **En `main`, sin ramas,** con cambios chicos.
- **Román tiene la última palabra:** nada pasa de prototipo al juego sin su aprobación.

## Dos chats de Claude en paralelo (desde el 22/12/2026)

Román trabaja con dos chats de Claude a la vez. Cada uno toca solo lo suyo:

| Chat | Toca | No toca |
|---|---|---|
| Motor y API | `engine/`, `data/`, `api/`, `guardado/`, `pruebas/`, `package.json`, `CLAUDE.md` `publicacion/`, `.github/` y los archivos de `registro/`, menos los dos de interfaz | `interfaz/`, `cambios-interfaz.md`, `cambios-interfaz-claude.md` |
| Interfaz | `interfaz/` y `registro/cambios-interfaz-claude.md` | Todo lo demás |

- **`laboratorio/` no es de ninguno de los dos** (Román, 26/12/2026): es una prueba de animaciones que él hace aparte y se guarda en el repo por si sirve más adelante. Nadie la toca ni le hace pedidos, tampoco si un cambio del juego deja algo de ahí apuntando a un lugar viejo.
- **Pedidos al motor:** si al chat de la interfaz le falta un dato de la API o encuentra un error, lo anota en la sección "Pedidos al motor" de `cambios-interfaz-claude.md`, con fecha y estado `pendiente`. El chat del motor los lee antes de empezar y antes de subir cada versión, y contesta en `09-versiones.md` y `api/LEEME.md`; el de la interfaz pasa el pedido a `resuelto` cuando lo comprueba.
- **Lo compartido de la interfaz** (estilos, navegación, `juego.js`, `estado.js`, `servicio.js`) lo coordina el chat de la interfaz.
- **La versión de `package.json`** es la del motor y la API: los cambios de la interfaz no la suben.
- Un chat que no sabe cuál es, le pregunta a Román antes de tocar nada.

## Reglas para quien edite

- Todo en español.
- Nombres de jugadores reales: nunca, ni en el juego ni en el registro. Solo datos agregados.
- **Cada archivo tiene un solo dueño**, para no pisarse: `cambios-interfaz-claude.md` es del chat de interfaz y todos los demás de esta carpeta, del chat de motor. Nadie edita los del otro. `cambios-interfaz.md` ya no se edita.
- El chat de motor, después de cada cambio, actualiza `01-estado-actual.md` (etapa, último paso, próximo paso, últimos cambios), `09-versiones.md` (fila nueva debajo de la última), `05-decisiones.md` (fila nueva arriba de todo), `07-pendientes.md` (tildar lo hecho con una línea de cómo se resolvió y sumar lo nuevo al final) y, si hay datos reales nuevos, `04-mundo-real.md`.
- El chat de interfaz, junto con cada cambio de interfaz y en el mismo commit, actualiza `cambios-interfaz-claude.md`.
- Las tablas son de Markdown: una fila por línea, sin saltos de línea adentro de una celda.
- **Git, para los dos chats:**
  1. Traer los cambios remotos (`git pull --rebase`) antes de empezar.
  2. Hacer y confirmar el trabajo propio (commit), incluido su registro.
  3. Antes de subir, `git pull --rebase` otra vez.
  4. Si aparece un conflicto, resolverlo conservando los dos trabajos y comprobar el resultado antes de publicar.
  5. Si el push es rechazado porque el remoto cambió, repetir 3 y 4. Nunca se fuerza la subida (`--force`).
- Nada se implementa en el código sin explicar antes cómo se haría y tener la aprobación del usuario.

## Si vuelve GPT

Lo decide Román. Antes de que empiece, el chat de motor actualiza `14-instrucciones-para-gpt.md` con lo que vaya a hacer y con qué archivos (lo que dice hoy es el reparto que había hasta el 25/12/2026) y saca de acá y de `CLAUDE.md` que está en pausa. Trabajaría solo en lo que se le pida y dentro de `interfaz/`.
