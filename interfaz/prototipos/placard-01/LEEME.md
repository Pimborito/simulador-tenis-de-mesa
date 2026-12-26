# Placard 01: el perfil del jugador en su placard

Prototipo de Claude (22/12/2026), **aprobado por Román el 22/12 (segunda versión)**. Es el primero de tres objetos de la habitación: después vienen la lata de ahorros (plata) y el álbum de figuritas (carrera). En el juego se abre tocándolo en la habitación, con la partida de verdad, o desde un aviso: el del libro de pases lleva a la camiseta y el de una lesión, al botiquín.

Se abre en https://pimborito.github.io/simulador-tenis-de-mesa/interfaz/prototipos/placard-01/ (o con un servidor en la raíz del repo). Usa la API actual, sin copia del motor.

## Qué tiene

Cada objeto se toca, sale de su estante y al lado muestra su papel.

| Objeto | De un vistazo | De cerca |
|---|---|---|
| Paleta | Promedio de técnica | Los 7 atributos técnicos y las gomas para elegir el material |
| Zapatillas | Promedio físico | Piernas y resistencia, en la etiqueta de la caja |
| Vincha | Promedio mental | Cabeza, consistencia y lectura táctica |
| Reloj | La energía | Energía, ánimo, estrés, cansancio y ritmo, con barras de 0 a 100, y los avisos |
| Botiquín | La lesión y cuánto falta | La ficha médica: lesión o vuelta, lo que te cuida y la historia |
| Camiseta | El club | El profe y lo que dice esta semana, las clases particulares, el equipo personal (`vistas/equipo.js`: qué cambia cada nivel antes de contratarlo; desde los 16), cómo entrena y su lugar entre los 8 mejores (`vistas/entreno.js`) y el pase (`vistas/pase.js`: tamaño, cuota y lugar en cada club, con tres órdenes; con el libro abierto va primero). Viviendo en Europa (`vistas/europa.js`), el contrato, volver antes y el club que lo espera acá |
| Carnet | Foto, nombre y división | Datos, rankings, partidos y, si toca, pasar a la federación |

En los atributos, el mejor va en un círculo, el más flojo subrayado, y una flecha marca los que subieron la última semana.

Cada cambio se guarda solo. El botón de volver del celular guarda el objeto abierto y, si no hay ninguno, va a la habitación. En el carnet está el personaje que se creó, con la remera de su club (`retratoDe`, en `comun/persona/`).

## Lo que falta

Estudiar y trabajar se cambia en el carnet (`vistas/estudio.js`), viendo antes cómo queda la semana y la plata. Recategorizarse y dejar de jugar también están ahí (`vistas/etapa.js`). Retirarse se ofrece desde los 18 y **está bloqueado hasta que esté la etapa de entrenador** (`FALTA_EL_ENTRENADOR`): el cartel para confirmar ya está hecho y aprobado (Román, 25/12/2026); falta la acción `retirarse`, que va con la escena del paso a entrenador.

## El club

La camiseta colgada, la de cerca, el escudo del bolso y el del carnet cambian con el club. La foto del placard trae las cosas de Deportivo Berazategui; con otro club se le pone encima el pedazo que cambia (`imagenes/camisetas/<id>-pc.webp` y `<id>-celular.webp`). Un club que nació en la partida usa la camiseta lisa (`neutra`) con su escudo de iniciales encima.

## Archivos

| Archivo | Qué hace |
|---|---|
| `pantalla.js` | La pantalla del juego: qué lee de la API y qué hace cada botón propio |
| `principal.js` | La misma pantalla suelta, con los casos de prueba y sin guardar |
| `imagenes.js` | Dónde están las imágenes |
| `datos.js` | De la API a lo que se muestra, y de qué color va cada estado |
| `vistas/placard.js` | La lista de objetos, con su cartel |
| `vistas/{carnet,estudio,etapa,equipo,entreno,pase,europa,paleta,zapatillas,vincha,reloj,botiquin,camiseta}.js` | Cada objeto de cerca |
| `estilos/placard.css` | La foto y dónde cae cada objeto sobre ella (medidas arriba de cada tamaño) |
| `estilos/` (los demás) | Cada papel |
| `../comun/objetos/` | Lo que comparte con la lata: tocar, sacar y guardar los objetos, y la base de estilos |
| `imagenes/` | Una por archivo; en `camisetas/`, las de cada club (de cerca, y colgada en la PC y en el celular) |
| `taller/` | El código con el que se hacen las imágenes (ver su LEEME); el juego no lo usa |
| `prueba/` | Casos, partidas ya jugadas (`armar.mjs` las rehace, tarda unos 6 minutos) y `prueba.py` |

## Imágenes

Las hizo Claude en Blender, sin texto del juego adentro: las camisetas son un molde cosido que cae sobre la percha con una simulación de tela. El botiquín y la vincha de cerca son los de la primera versión, que Román aprobó así. El placard tiene dos fotos: `placard-pc.webp` (2560 × 1440) y `placard-celular.webp` (1290 × 2400). Si se reemplazan, los objetos tienen que quedar en el mismo lugar, el gancho del carnet libre y el vidrio del reloj en negro.
