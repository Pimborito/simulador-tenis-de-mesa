# Lata 01: la plata del jugador en su lata de ahorros

Prototipo de Claude (22/12/2026), **aprobado por Román el 23/12**. Es el segundo de los tres objetos de la habitación (después sigue el álbum de figuritas). Abre con la lata ya abierta sobre el escritorio. La usan el jugador (desde la habitación) y el entrenador (desde la oficina).

Se abre en https://pimborito.github.io/simulador-tenis-de-mesa/interfaz/prototipos/lata-01/ (o con un servidor en la raíz del repo). Usa la API actual, sin copia del motor.

## Qué tiene

| Objeto | De un vistazo | De cerca |
|---|---|---|
| La lata | Cuánta plata hay: seis niveles, de vacía a rebalsada. En rojo, cuánto debés | El saldo, a cuánto equivale en pesos de 2026, si venís juntando o perdiendo y para cuánto te alcanza, el respaldo de la familia y **la casa y el auto** (`vistas/bienes.js`, pantalla `bienes`): cada uno con su miniatura y, al elegirlo, lo que cambia antes de comprarlo o venderlo. Antes de los 18 solo se ven |
| La libreta | Lo que entró y salió en la semana, en qué se fue (con nombres cortos) y la curva del saldo | La curva de las últimas 104 semanas con la mejor y la peor, las cuentas por semana, año y años cerrados (cada gasto con una raya según lo que pesa) y las ocho semanas anteriores |
| Los pagarés | Lo que debés | El pagaré se completa mientras elegís quién te presta y cuánto; se firma, y se puede romper hasta avanzar la semana |

El nivel de la lata sale del saldo en pesos de 2026 (`NIVELES` de `datos.js`), para que con los años la inflación no la llene sola.

"Avanzar semana" y "Casos de prueba" son de la prueba.

## Archivos

| Archivo | Qué hace |
|---|---|
| `pantalla.js` | Qué lee de la API y qué hace cada botón propio |
| `principal.js` | La misma pantalla suelta, con los casos de prueba y sin guardar |
| `datos.js` | De la API a lo que se muestra: niveles, ritmo, hojas y préstamos |
| `medidas.js` | Dónde está cada hoja en las fotos, para escribirle encima |
| `vistas/` | El escritorio y cada objeto de cerca |
| `estilos/` | La foto y lo escrito sobre ella, la libreta y los pagarés |
| `imagenes/` | Todas provisorias. `*-nivel-N` es lo que hay adentro de la lata, encima de la foto con la lata vacía |
| `taller/lata.py` | El modelo en Blender; usa las piezas de `comun/taller/` |
| `taller/bienes.py`, `bienes.sh` | El departamento, la casa y el auto, con las piezas de las figuritas del álbum |
| `prueba/` | Casos y `prueba.py`; las partidas son las de `../comun/prueba/` |

Lo que comparte con las otras pantallas está en `../comun/objetos/`: el manejo de los objetos, la base de estilos y cómo se pega un papel sobre la foto.

## Imágenes

Las hizo Claude en Blender. Los billetes son inventados, sin números ni letras. Lo que hay en la lata se suelta con física y se guarda dónde quedó (`taller/caida-N.json`), así nada se atraviesa. Si se reemplaza una foto (`escritorio-pc.webp`, 2560 × 1440; `escritorio-celular.webp`, 1290 × 2400), la lata, la libreta y los pagarés tienen que quedar en el mismo lugar, con las hojas en blanco y la lata vacía.
