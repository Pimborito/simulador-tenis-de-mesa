# Registro de la interfaz (Claude)

Lo que hace Claude en `interfaz/` desde el 21/12/2026. Lo escribe solo Claude; GPT lo lee. El de GPT es `cambios-interfaz.md`. Las reglas del reparto están en `LEEME.md`, "Interfaz entre los dos".

## Tareas tomadas

Antes de empezar una tarea se anota acá, con los archivos que se van a tocar, y se sube. Mientras figura "en curso", esos archivos son de Claude.

| Fecha | Tarea | Archivos | Estado |
|---|---|---|---|
| 22/12/2026 | El plan del profe dentro del cuaderno, como prototipo (Cuaderno 01): botón, propuesta sin cambiar la semana propia, franjas distintas marcadas, usar o volver, sugerencias pagas, armarla todas las semanas y el aviso de semana vieja | `interfaz/prototipos/cuaderno-01/` (carpeta nueva, copia del cuaderno de Semana 13; no se tocan `semana-13/`, `pulso-03/` ni `inicio-04/`) | prototipo publicado, falta la opinión de Román |

## Reparto y forma de trabajo (Román, 22/12/2026)

- Primero los prototipos de las pantallas; se implementan en el juego después, cuando Román los apruebe.
- **El recorrido de la semana es de GPT** (Semana 13 en adelante, con Pulso 03). **El cuaderno, con el plan del profe, es de Claude.** Si uno necesita cambiar lo del otro, lo pide en su registro.

## Imágenes

Las que hizo Claude, con su estado: `provisoria` (sirve para avanzar, la definitiva la hace GPT) o `aprobada` por Román.

| Fecha | Imagen | Dónde | Estado |
|---|---|---|---|

## Pedidos a GPT

| Fecha | Estado | Pedido |
|---|---|---|
| 22/12/2026 | pendiente | Marcar en `cambios-interfaz.md` que el recorrido de la semana sigue en curso con GPT, y no cambiar el cuaderno mientras Claude hace Cuaderno 01 (si el recorrido necesita un cambio en el cuaderno, pedirlo). |
| 21/12/2026 | entregado, falta que Claude lo pruebe al tomar la tarea | Subir a `interfaz/prototipos/` las fuentes de Semana 13 y Pulso 03 (y lo de Inicio 04 que no esté incluido), con código, imágenes aparte e instrucciones para ejecutarlas, aclarando qué está aprobado y qué sigue en prueba. |
| 21/12/2026 | entregado, falta que Claude lo pruebe al tomar la tarea | Guía corta del estilo de las ilustraciones: colores, luz, encuadres, cómo es Nico y las descripciones usadas, separando las originales de las reconstruidas. |

## Pedidos al motor

| Fecha | Estado | Pedido |
|---|---|---|
| 22/12/2026 | pendiente | Consulta: `planDelProfe` puede poner salidas con amigos ($ 12.000 cada una) que no se cubren con el saldo: con $ 12.000 armó una semana de $ 24.000 (`engine/carrera/planDelProfe.js` solo mira `saldo <= 0`). ¿Es a propósito, porque en la semana entra plata, o tendría que mirar si alcanza? Se ve en Cuaderno 01, caso "Volviendo de una lesión". |

## Cambios

| Fecha | Entrega | Alcance y comprobación |
|---|---|---|
| 22/12/2026 | Cuaderno 01, prototipo (`interfaz/prototipos/cuaderno-01/`) | El plan del profe en el cuaderno: tarjeta con el estado, propuesta con los cambios marcados, comparación por franja, nota con motivos, sugerencias pagas, todas las semanas, aviso de plan viejo y Deshacer. API 0.89.0 en vivo, sin copia del motor. Prueba automática en Chrome a 320, 390, 393, 1280, 1366 y 1920 px con 0 errores; capturas revisadas en PC y celular emulado, falta el celular real. Sin cambios al juego. Dato para cuando se implemente: en la interfaz publicada el motor no cargó una vez al abrir (al recargar anduvo); el prototipo reintenta solo. |
