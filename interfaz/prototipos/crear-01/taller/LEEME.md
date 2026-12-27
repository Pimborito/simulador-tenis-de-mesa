# Taller de los personajes

El modelo sale de Contextura 10 (GPT) y se corre con Blender por pip (`bpy`). Todo lo que usa el juego se saca de acá; el juego no usa nada de esta carpeta.

- `formas.py`: los colores, las formas con que se modela y `EDADES`, cuánto cambia el cuerpo con los años. `cuerpo.py`: el cuerpo parado, con la paleta o, de entrenador, con pantalón largo, silbato y planilla. `cabeza.py`: la cara, los gestos, las arrugas y las barbas. `pelos.py`: los 14 peinados.
- `escena.py`: la cámara, la luz y las fotos.
- `piezas.py` y `a_la_pagina.py`: las piezas de la figura joven y cómo pasan a `../../comun/persona/`. `curvas.py`: de qué color queda cada luz.
- `edades.py` y `edades_a_la_pagina.py`: lo que cambia a las otras edades y de entrenador (una hora), y cómo pasa a `../../comun/persona/edades/`.
- `sombra.py`: cuánto oscurece el pelo al cuerpo y a la cabeza.

Las personas sentadas salen de `../../habitacion-01/taller/`, con este mismo modelo.
