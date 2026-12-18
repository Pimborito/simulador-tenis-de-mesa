---
name: afinar-balance
description: Usar cuando un cambio del motor de partido del simulador hace fallar una prueba de balance (golpes-ampliados, posicion, recuerdo) o hay que ajustar un número de la IA o de un golpe.
---

# Afinar el balance de un cambio del motor

El motor tiene dos motores de punto: el rápido (todo el mundo) y el detallado (solo los partidos del usuario). El balance del detallado tiene que parecerse al del rápido, dentro de una tolerancia, y ningún golpe ni estrategia puede dominar.

## Qué tolerancias vigilan
- `pruebas/revisiones/golpes-ampliados.js`: tasa de victoria del de más nivel (±5 puntos contra el rápido), golpes por punto (±0,35), errores de saque (±0,02), ganadores (±0,05); un golpe forzado el 100 % de las veces no puede ganar más de 5 puntos por encima del mejor de los de siempre; cada golpe nuevo se usa con frecuencia razonable según el estilo (algún estilo más del 2 % y ninguno de más del 45 %). La prueba de ganadores mide 600 partidos: antes medía 200 y era ruidosa.
- `pruebas/revisiones/posicion.js`: ninguna zona fija arrasa (las puntas ≤ 65 %, el medio ≤ 50 %); mandar siempre a la zona descubierta ≤ 65 % y no peor que alternar las puntas −4 puntos; el efecto de la posición está centrado (promedio ≈ 0).
- `pruebas/revisiones/recuerdo.js`: que el rival recuerde no le sirve al que repite siempre lo mismo y no lo aplasta.
- La calibración del mundo (`calibracion.js 1000`) tiene que seguir IDENTICA: el motor rápido no se toca.

## El ciclo
1. Correr la prueba que falló y anotar el número exacto y el margen (cuánto falta o sobra).
2. Si el margen es chico (menos de ~0,5 puntos), sospechar ruido: repetir con más partidos o otra semilla antes de tocar nada. Cambiar el consumo de azar mueve las semillas.
3. Cambiar **un solo número a la vez**, el que mueve la causa (un peso de la IA, una `calidadBase`, un factor de `data/adaptacionIA.js`, `data/posicion.js` o `data/golpes.js`), nunca la tolerancia de la prueba.
4. Volver a medir la prueba que falló y las vecinas (un ajuste arregla una y rompe otra: por ejemplo, subir la fuerza de la IA sube los ganadores). Si se necesita un compromiso, anotarlo en `registro/05-decisiones.md` con el motivo (cómo pasó con la fuerza de lectura de posición, que quedó en 0,8 y no en 1).
5. Cuando todas dan `ok`, correr la batería completa de `subir-version`.

## Reglas
- El riesgo se marca, no se usa para recortar la propuesta: se arregla con números, no sacando funciones.
- No cambiar el balance del motor rápido ni de los partidos del mundo.
- Los números van en `data/`, no en la lógica.
