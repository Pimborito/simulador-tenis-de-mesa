# Cuaderno 01 · El plan del profe

Prototipo de Claude (22/12/2026). **Aprobado por Román el 22/12/2026 como prototipo; todavía no es parte del juego.** Falta que el motor pase las salidas con amigos a sugerencia (ver Pedidos al motor en `registro/cambios-interfaz-claude.md`). El recorrido de la semana no está acá: es de GPT.

## Abrirlo

- Publicado: https://pimborito.github.io/simulador-tenis-de-mesa/interfaz/prototipos/cuaderno-01/
- En la PC: `python3 -m http.server 8766` en la raíz del repo y abrir `http://localhost:8766/interfaz/prototipos/cuaderno-01/`.

No hay que armar nada: son módulos web y usan la API y el motor **actuales** del repo, no una copia. Hecho con la v0.89.0. "Casos de prueba" cambia la situación (también con `?caso=cansado` en la dirección) y avanza una semana.

## Qué muestra

- **Mi semana** con la tarjeta "Plan del profe", que dice en qué está: propone, está en uso, la arma siempre, quedó vieja (en amarillo) o el club no tiene profe.
- **La propuesta** en el mismo cuaderno: lo que cambia va pintado con resaltador y el pie compara la franja con la del jugador. Mirarla no cambia nada.
- **La nota del profe** con sus motivos, lo que se paga aparte (nunca viene puesto) y "Que la arme todas las semanas".
- **Usar este plan** con Deshacer durante 9 segundos; después cada franja se edita como siempre.

## Archivos

| Archivo | Qué hace |
|---|---|
| `principal.js` | Estado de la pantalla y botones |
| `servicio.js` | Conexión con la API; si el motor no baja la primera vez, prueba de nuevo |
| `semana.js` | Cuentas sobre la semana (cambios, gasto), sin pantalla |
| `cuaderno.js`, `nota.js`, `editor.js` | Lo que se ve |
| `dibujos.js`, `escudo.js` | Figuritas, íconos e ilustraciones |
| `estilos/` | Base, cuaderno, editor y nota |
| `prueba/` | Casos, el trabajador que los arma y la prueba automática |

Las imágenes, Nunito y Barlow Condensed se leen de `../semana-13/interfaz/inicio/` (de GPT): si esa carpeta se mueve, hay que cambiar las rutas. El selector de actividades conserva el diseño de Semana 13. Letra de la nota: Kalam (SIL OFL, `fuentes/kalam-LICENCIA.txt`).

## Probarlo

`python3 interfaz/prototipos/cuaderno-01/prueba/prueba.py [carpeta]` con el servidor prendido (Playwright y Chrome). Recorre todo a 320, 390, 393, 1280, 1366 y 1920 px y tiene que dar 0 errores.
