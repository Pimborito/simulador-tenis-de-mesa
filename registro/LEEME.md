# Registro del proyecto

Esta carpeta es el registro oficial de "Una Vida de Mesa" (simulador de vida de tenis de mesa). Lo usan Claude y GPT; los dos pueden leerlo y editarlo. Antes estaba en un Doc de Claude; desde el 14/12/2026 la fuente oficial es esta carpeta.

## Cómo retomar el proyecto

1. Leer `01-estado-actual.md`, después `05-decisiones.md` y `07-pendientes.md`.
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
| `10-mapa-del-jugador.md`, `11-mapa-del-entrenador.md` | Mapas de pantallas y funciones |

## Reglas para quien edite (Claude o GPT)

- Todo en español.
- Nombres de jugadores reales: nunca, ni en el juego ni en el registro. Solo datos agregados.
- Después de cada cambio se actualiza el registro: `01-estado-actual.md` (etapa, último paso, próximo paso, últimos cambios), `09-versiones.md` (fila nueva debajo de la última), `05-decisiones.md` (fila nueva arriba de todo), `07-pendientes.md` (tildar lo hecho con una línea de cómo se resolvió y sumar lo nuevo al final) y, si hay datos reales nuevos, `04-mundo-real.md`.
- Las tablas son de Markdown: una fila por línea, sin saltos de línea adentro de una celda.
- Antes de editar, bajar los cambios más recientes (`git pull`), y subir el cambio enseguida (`git commit` + `git push`) para no pisarse con el otro. Cada cambio del registro va en su propio commit o junto con el código que lo causó.
- Nada se implementa en el código sin explicar antes cómo se haría y tener la aprobación del usuario.
