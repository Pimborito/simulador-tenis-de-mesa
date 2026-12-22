# Pedido a GPT: los afiches de los torneos

Los 12 afiches de Torneos 01 (`../imagenes/afiche-*.webp`). La pantalla ya está aprobada por Román y las provisorias funcionan. Lo que falta, en sus palabras: "le daría más personalidad a los flyers de los torneos".

## Qué se busca

Hoy cada afiche es un objeto (una copa, una paleta) sobre un fondo gráfico. Tienen que parecer afiches de verdad, de torneos distintos: que cada uno tenga su mundo y su clima, y se reconozca de un vistazo sin leer el título. Lo que sigue en la tabla es el punto de partida. Si tenés una idea mejor para alguno, proponela antes de producirla.

## Reglas

- **Mismo nombre, 900 × 1260, webp, sin transparencia.** Reemplazan a las provisorias y no hay que tocar código.
- **Sin textos, números ni logos.** El título, la sede, la fecha y el precio los escribe el código arriba de la imagen.
- **Lugar para lo que va encima** (ver `guia.webp`): el 42 % de arriba es para el título y el 12 % de abajo, para la fecha y el precio. Ahí la imagen sigue, pero calma y con contraste con el color de letra de la tabla. Lo importante, entre esas dos franjas y lejos de los bordes.
- **Se ven chicos:** a unos 130 px de ancho en la grilla y en la carpeta, y a unos 450 px de cerca. Una idea clara por afiche, sin detalle fino que importe.
- **Encima caen** el sello "Anotado" en el centro, un clip en la esquina de arriba a la izquierda y la medalla sobre el borde derecho. Que ninguno tape algo sin lo cual no se entienda.
- Si hay personas, inventadas y sin parecido con jugadores reales. No dependen del personaje del usuario: puede ser cualquiera.
- Sin escudos de clubes: el del equipo lo pone Claude por código, porque cambia con el club del usuario.
- El estilo general del juego: miniatura 3D, tono maduro, luz cálida. Dentro de eso cada afiche puede tener su paleta y su forma de ilustrar.

## Los afiches

| Archivo | Torneo | Qué es | De dónde partir | Color de las letras |
|---|---|---|---|---|
| `afiche-tmt-1.webp` | TMT | El torneo de barrio de cada fin de semana, en un club o un bar | Un club de barrio de noche, con la puerta abierta y luz adentro | Crema, con sombra oscura |
| `afiche-tmt-2.webp` | TMT | Lo mismo. Salen dos o tres por semana y tienen que verse distintos entre sí | Un bar con una mesa de ping pong al fondo | Crema, con sombra oscura |
| `afiche-tmt-3.webp` | TMT | Lo mismo | Un salón de sociedad de fomento, con mesas armadas y sillas apiladas | Crema, con sombra oscura |
| `afiche-super-serie.webp` | Súper Serie | El torneo oficial de la federación, para menores, todo competidor y maxi | Un gimnasio lleno de mesas azules, ordenado y serio | Blanco; la bajada, amarilla |
| `afiche-grand-slam.webp` | Grand Slam | El más importante del año de la federación | Una final de noche: una sola mesa iluminada y la copa | Dorado |
| `afiche-grand-prix.webp` | Grand Prix | Parada nacional, de mucho ritmo | Velocidad: una pelota que deja estela en una sala que se borronea | Blanco |
| `afiche-challenger.webp` | Challenger | Abierto nacional, para los que vienen de abajo a desafiar | Dos lados que chocan, con energía y colores fuertes | Amarillo; la bajada y el pie, blancos |
| `afiche-regional.webp` | Regional Abierto | Se juega en una provincia y se viaja: Salta, Rosario, Mendoza | Un viaje por la Argentina, con ruta y paisaje. No puede ser una sola provincia, porque la sede cambia | Rojo con borde blanco; la bajada, azul oscuro |
| `afiche-republica.webp` | Abierto de la República y Campeonato Argentino | Los dos grandes nacionales | Lo argentino sin caer en la bandera sola: fiesta, tribuna, celeste y blanco | Azul oscuro; el pie, blanco |
| `afiche-interescuelas.webp` | Interescuelas | Torneo entre colegios, para chicos | Un patio de escuela en el recreo, con la mesa en el medio | Tiza blanca |
| `afiche-equipos.webp` | Series con tu equipo (Liga y Copa) | Jugar con los compañeros del club | Un equipo antes de salir a jugar: camperas, bolsos, el banco. Dejar un lugar calmo en el centro para el escudo | Blanco; la bajada, amarilla |
| `afiche-mundial.webp` | WTT y Selección | Jugar afuera del país | Un aeropuerto o un estadio enorme, lejos de casa | Blanco; la bajada, amarilla |

## Archivos

- `guia.webp`: las zonas que ocupan los textos, a tamaño real.
- `todos.webp`: los 12 con sus títulos, como están hoy.
- `en-la-semana.webp`, `de-cerca.webp`, `en-la-carpeta.webp` y `celular.webp`: dónde se ven.
- Para probarlos: `python3 -m http.server` en la raíz del repo y abrir `interfaz/prototipos/torneos-01/prueba/afiches.html`.

Conviene empezar por tres bien distintos (`afiche-tmt-1`, `afiche-super-serie` y `afiche-regional`), mostrárselos a Román y seguir con el resto cuando esté de acuerdo con el rumbo.
