# Registro del proyecto

Esta carpeta es el registro oficial de "Una Vida de Mesa" (simulador de vida de tenis de mesa). Lo usan Claude y GPT; los dos lo leen, pero cada archivo tiene un solo dueño (ver "Reglas para quien edite"). Antes estaba en un Doc de Claude; desde el 14/12/2026 la fuente oficial es esta carpeta.

## Cómo retomar el proyecto

1. Leer `01-estado-actual.md`, después `05-decisiones.md` y `07-pendientes.md`. **Leer también `cambios-interfaz.md`**: es el registro de la interfaz (`interfaz/`), que lo escribe GPT.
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
| `cambios-interfaz.md` | Registro de la interfaz (de GPT): estado, cambios, decisiones, pendientes y pedidos a Claude con su estado |
| `10-mapa-del-jugador.md`, `11-mapa-del-entrenador.md` | Mapas de pantallas y funciones |
| `12-auditoria-motor-de-partido.md` | Auditoría del motor de partido (17/12/2026): cómo se resuelve un punto, qué falta para decidir golpe a golpe y propuesta por etapas |
| `13-animaciones-del-punto.md` | Lista de animaciones del punto para preparar con GPT (familias de golpe, movimiento, pelota, reacciones, partido, cámara) y qué datos da la API hoy y con cada etapa |
| `14-instrucciones-para-gpt.md` | Texto fijo para las instrucciones de GPT (reglas de colaboración y pasos de arranque) |

## Reglas para quien edite (Claude o GPT)

- Todo en español.
- Nombres de jugadores reales: nunca, ni en el juego ni en el registro. Solo datos agregados.
- **Cada archivo tiene un solo dueño** (desde el 16/12/2026, para no pisarse). Claude: todos los de esta carpeta menos `cambios-interfaz.md`; GPT: solo `cambios-interfaz.md`. Nadie edita los archivos del otro. Lo anterior a esa fecha (filas de interfaz que GPT escribió en `05-decisiones.md` y `09-versiones.md`) queda como historia.
- Claude, después de cada cambio, actualiza `01-estado-actual.md` (etapa, último paso, próximo paso, últimos cambios), `09-versiones.md` (fila nueva debajo de la última), `05-decisiones.md` (fila nueva arriba de todo), `07-pendientes.md` (tildar lo hecho con una línea de cómo se resolvió y sumar lo nuevo al final) y, si hay datos reales nuevos, `04-mundo-real.md`.
- GPT, junto con cada cambio de interfaz y en el mismo commit, actualiza `cambios-interfaz.md` (estado, cambios, decisiones, pendientes).
- **Pedidos de GPT a Claude** (un dato que falta en la API, un error del motor): GPT los anota en la sección "Pedidos a Claude" de `cambios-interfaz.md`, con fecha y estado `pendiente` o `resuelto`. Claude los lee al retomar y contesta en sus propios archivos (la fila de `09-versiones.md` y `api/LEEME.md`); GPT pasa el pedido a `resuelto` cuando encuentra la respuesta.
- Las tablas son de Markdown: una fila por línea, sin saltos de línea adentro de una celda.
- **Git, para los dos:**
  1. Traer los cambios remotos (`git pull --rebase`) antes de empezar.
  2. Hacer y confirmar el trabajo propio (commit), incluido su registro.
  3. Antes de subir, `git pull --rebase` otra vez.
  4. Si aparece un conflicto, resolverlo conservando los dos trabajos y comprobar el resultado antes de publicar.
  5. Si el push es rechazado porque el remoto cambió, repetir 3 y 4. Nunca se fuerza la subida (`--force`).
- Los archivos compartidos que no tienen dueño claro (`04-mundo-real.md`, `06-descartado.md`, `08-consultas.md`) son de Claude; GPT pide el cambio en "Pedidos a Claude".
- Nada se implementa en el código sin explicar antes cómo se haría y tener la aprobación del usuario.
