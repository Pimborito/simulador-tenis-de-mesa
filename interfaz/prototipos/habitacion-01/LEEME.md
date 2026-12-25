# La habitación

A donde se entra al empezar o continuar una vida desde `juego-01/`: la pieza del jugador a pantalla completa, con su personaje sentado en la cama. No lleva carteles: lo que se toca tiene un borde que late, y dorado si hay algo para hacer. Los seis objetos abren su pantalla.

- `datos.js`: de la partida a lo que se ve. Qué medallas cuelgan, si hay copa, cuánta plata tiene la lata y qué está pendiente. Un pendiente nuevo se suma en `conAlgoParaHacer`.
- `pieza.js`: arma la pieza. Pinta el cuarto con lo ganado, la lata y lo del club (banderín, bolsillo del bolso y pantalla de la laptop), pone a la persona (`sentada` de `comun/persona/`) y los bordes. Un objeto nuevo se suma en `OBJETOS`.
- `pantalla.js`: la pantalla. `estilos/habitacion.css`, el lugar de cada cosa; `estilos/movimiento.css`, todo lo que se mueve.
- `medidas.js` e `imagenes/`: los escribe el taller. Hay dos fotos, `celular` y `pc`, con aire alrededor para llenar pantallas más altas o más anchas.
- `taller/`: el cuarto en 3D. `preparar.sh` dice cómo se saca todo.
- `prueba/prueba.py`: la pieza en doce tamaños de pantalla.

La edad: por ahora hay una sola pieza, la de adolescente. Las de chico y adulto llevan los mismos muebles en el mismo lugar.
