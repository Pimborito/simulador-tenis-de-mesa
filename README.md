# Simulador de vida de tenis de mesa

Juego web para celular ambientado en Argentina: arrancás como jugador en un club de barrio y la vida puede terminar como entrenador.

Estado: el motor y la API (`api/`) están listos para jugar una vida entera con mensajes (`api/LEEME.md`); falta la interfaz (carpeta `interfaz/`, la hace GPT).

## Probar el motor

Requiere Node 18 o más nuevo.

```
node pruebas/calibracion.js   # balance de partidos según diferencia de nivel
node pruebas/carreras.js      # simula el mundo varios años y muestra la progresión
```

## Probar la API

```
node pruebas/revisiones/api.js 150          # un jugador de prueba juega 150 semanas solo con mensajes
node pruebas/revisiones/api-en-vivo.js      # partidos en vivo del jugador y del entrenador
node pruebas/revisiones/api-contrato.js     # el LEEME de la API al día
```
