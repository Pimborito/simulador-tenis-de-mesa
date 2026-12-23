# Placard 01: el perfil del jugador en su placard

Prototipo de Claude (22/12/2026), **aprobado por Román el 22/12 (segunda versión)**. Es el primero de tres objetos de la habitación: después vienen la lata de ahorros (plata) y el álbum de figuritas (carrera). Abre con el placard ya abierto: tocarlo desde la habitación queda para cuando se implemente.

Se abre en https://pimborito.github.io/simulador-tenis-de-mesa/interfaz/prototipos/placard-01/ (o con un servidor en la raíz del repo). Usa la API actual, sin copia del motor.

## Qué tiene

Cada objeto se toca, sale de su estante y al lado muestra su papel.

| Objeto | De un vistazo | De cerca |
|---|---|---|
| Paleta | Promedio de técnica | Los 7 atributos técnicos y las gomas para elegir el material |
| Zapatillas | Promedio físico | Piernas y resistencia, en la etiqueta de la caja |
| Vincha | Promedio mental | Cabeza, consistencia y lectura táctica |
| Reloj | La energía | Energía, ánimo, estrés, cansancio y ritmo, en palabras, y los avisos |
| Botiquín | La lesión y cuánto falta | La ficha médica: lesión o vuelta, lo que te cuida y la historia |
| Camiseta | El club | El profe y lo que dice esta semana, las clases particulares y el pase |
| Carnet | Foto, nombre y división | Datos, rankings, partidos y, si toca, pasar a la federación |

En los atributos, el mejor va en un círculo, el más flojo subrayado, y una flecha marca los que subieron la última semana.

"Avanzar semana" y "Casos de prueba" son de la prueba.

## Lo que falta decidir

La foto del carnet es siempre la de Nico.

## El club

La camiseta colgada, la de cerca, el escudo del bolso y el del carnet cambian con el club. La foto del placard trae las cosas de Deportivo Berazategui; con otro club se le pone encima el pedazo que cambia (`imagenes/camisetas/<id>-pc.webp` y `<id>-celular.webp`). Un club que nació en la partida usa la camiseta lisa (`neutra`) con su escudo de iniciales encima.

## Archivos

| Archivo | Qué hace |
|---|---|
| `principal.js` | Qué lee de la API y qué hace cada botón propio |
| `datos.js` | De la API a lo que se muestra, y qué palabra le toca a cada estado |
| `vistas/placard.js` | La lista de objetos, con su cartel |
| `vistas/{carnet,paleta,zapatillas,vincha,reloj,botiquin,camiseta}.js` | Cada objeto de cerca |
| `estilos/placard.css` | La foto y dónde cae cada objeto sobre ella (medidas arriba de cada tamaño) |
| `estilos/` (los demás) | Cada papel |
| `../comun/objetos/` | Lo que comparte con la lata: tocar, sacar y guardar los objetos, y la base de estilos |
| `imagenes/` | Una por archivo; en `camisetas/`, las de cada club (de cerca, y colgada en la PC y en el celular) |
| `taller/` | El código con el que se hacen las imágenes (ver su LEEME); el juego no lo usa |
| `prueba/` | Casos, partidas ya jugadas (`armar.mjs` las rehace, tarda unos 6 minutos) y `prueba.py` |

## Imágenes

Las hizo Claude en Blender, sin texto del juego adentro: las camisetas son un molde cosido que cae sobre la percha con una simulación de tela. El botiquín y la vincha de cerca son los de la primera versión, que Román aprobó así. El placard tiene dos fotos: `placard-pc.webp` (2560 × 1440) y `placard-celular.webp` (1290 × 2400). Si se reemplazan, los objetos tienen que quedar en el mismo lugar, el gancho del carnet libre y el vidrio del reloj en negro. La foto del carnet sale del modelo de Nico de Inicio 04 (GPT).
