# Salón 01 · el club propio por dentro

Se entra desde Mi club del entrenador («Ver el salón»). Suelta: `salon-01/?caso=vacio|aMedias|completo`.

## Qué se ve
- El local visto desde arriba: parado en el celular y apaisado en la PC.
- Cada mejora sin comprar (rincón vacío), en obra (andamio y semanas) o puesta. Piso y luces cambia todo el salón; el estacionamiento, la calle.
- Las mesas, de a una hasta 16; las de torneo y las gastadas se distinguen.
- La gente, en cuatro escalones según los socios. El alto rendimiento, sobre la primera fila.
- El escudo del club en el cartel de la entrada y en la pared.

Al tocar algo se abre su ficha: lo que da, lo que cuesta y lo que se puede hacer. Lo del local queda anotado para la semana; lo del alto
rendimiento se hace en el momento. «Todo el local» tiene la lista completa.

## Archivos
| Archivo | Qué tiene |
|---|---|
| `datos.js` | de lo que contesta la API a lo que se muestra |
| `piezas.js` | qué piezas del dibujo tiene un club |
| `dibujo.js` | junta las piezas en un lienzo |
| `medidas.js` | dónde va cada pieza (lo escribe el taller) |
| `vistas/salon.js` | los lugares que se tocan, los carteles y los escudos |
| `vistas/fichas.js` | las fichas |
| `acciones.js` | lo que hace cada botón |
| `taller/` | cómo se dibuja (Blender). `sh preparar.sh <carpeta>`, `sh tandas.sh <carpeta> <vista> <ancho> <muestras>` y `python3 al_juego.py <carpetas>` |
