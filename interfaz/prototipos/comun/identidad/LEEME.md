# La identidad de un club nuevo

Con qué se arman el escudo y la camiseta de los clubes que no son del catálogo: los que funda el jugador y los que nacen en la partida. Los 21 del catálogo siguen con los suyos (`../escudos.js`).

`lamina.html` muestra todas las piezas (con un servidor en la raíz del repo, o en https://pimborito.github.io/simulador-tenis-de-mesa/interfaz/prototipos/comun/identidad/lamina.html). Aprobada por Román con todas las piezas (23/12/2026).

| Archivo | Qué tiene |
|---|---|
| `colores.js` | La paleta, los que van solo en detalles y `seConfunden`, que avisa si dos colores se parecen demasiado |
| `escudo.js` | Formas, fondos y dibujos, y `escudoArmado({ forma, fondo, dibujo, iniciales, colores })`, que devuelve el SVG |
| `camiseta.js` | Los patrones y `pintarCamiseta(lienzo, { patron, colores })` |
| `elegir.js` y `elegir.css` | El editor para elegir escudo y camiseta (hoy, al fundar un club): tiras de botones, una al azar y lo que se manda a la API |
| `imagenes/` | La tela gris con sus pliegues (`tela.webp`) y, por patrón, el mapa de qué color va en cada lugar |

En los dos, `colores` son tres claves de la paleta: el principal, el segundo y el de los detalles. Las imágenes salen de `../../comun/taller/patrones.py` y `recortar.py`.
