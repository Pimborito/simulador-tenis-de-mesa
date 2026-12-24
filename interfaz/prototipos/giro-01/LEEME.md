# Giro 01: del cuaderno de una hoja al de dos páginas

Prueba del movimiento, solo en PC. Las hojas llevan lo justo para verlo; el contenido del avance y del balance viene después de que Román apruebe el giro.

- `principal.js`: arranca con el cuaderno aprobado (`cuaderno-01/`, sin tocar) y, al avanzar, pone encima el mismo cuaderno en capas y lo corre al centro mientras gira la hoja.
- `../comun/libro/hoja.js`: la hoja, cortada en 14 tiras que doblan de a poco. Al terminar se cambia por una entera.
- `contenido.js`: lo que se ve en cada hoja.
- `../comun/libro/taller/abierto.py`: saca las capas (tapa, hojas, hoja suelta, anillos y escudo) de `libreta.webp`, la imagen aprobada. La mitad izquierda es la derecha espejada.

Chrome corta lo que una hoja en 3D saca por debajo de la ventana: por eso la perspectiva es suave y se mira desde un poco más abajo del medio.
