# La oficina del entrenador

En el juego desde el 28/12/2026: es a donde se entra con una vida de entrenador, como la habitación con la del jugador. Hay dos, con todo en el mismo lugar: la de ayudante y la de principal, más profesional. El entrenador está sentado atrás de su escritorio, de frente (Román, 26/12: en un sillón en el medio de la oficina, de espaldas a todo, no).

Se tocan ocho cosas: el propio entrenador, la bandera, la pizarra de los alumnos, la lata, la laptop, la tablilla, el álbum y el celular; con pareja o hijos, además el portarretratos sobre el escritorio (`comun/pieza/familia.js`), que abre la repisa de los retratos (`repisa-01/`). Ya abren el entrenador (su perfil, `perfil-01/`), la pizarra (`pizarra-01/`), la tablilla (la semana, `planilla-01/`), la lata (`lata-01/`) y el álbum (`album-01/`), que son las mismas pantallas del jugador, la laptop (`torneos-01/`, en su versión del entrenador), el celular (`celular-01/`, con redes, marcas y cursos) y la bandera (`club-01/`, en su versión del entrenador). Con borde dorado: la pizarra si un alumno necesita algo y la tablilla si quedan acciones.

- `datos.js`: de la partida a lo que se ve.
- `pizarra.js`: pinta lo que va en la pizarra de la pared ("Mis alumnos", con foto, nombre y nivel; con más de 8, solo las caras, más grandes).
- `pieza.js`: arma la oficina con `comun/pieza/`. `pantalla.js`: la pantalla. `estilos/oficina.css`: lo propio.
- `medidas.js`, `personas.js` e `imagenes/`: los escribe el taller.
- `taller/`: `oficina.py` arma las dos oficinas con las piezas de la habitación y la misma cámara. `preparar.sh` dice cómo se saca todo.
- `prueba/prueba.py`: las dos en doce tamaños de pantalla. Para verlas sueltas, abrir `index.html` (usa los casos de la pizarra).
