# La persona

`pintarPersona(lienzo, { aspecto, sexo, ropa, gesto }, { encuadre, enChico })` dibuja a cualquier persona del juego. `aspecto` va con las claves del motor (`estado.persona.aspecto`, o el de cada vida en `guardados`) y `ropa` sale de `ropaDe(club)`: la tela y el detalle del club, también de los nuevos por su `identidad`. Gestos: `neutral`, `sonriente` (el del carnet) y `concentrado`. Encuadres: `entero`, `busto` y `cara`. Con `enChico` usa una sola lámina (370 KB), para fotitos.

Con `edad` la persona es un chico (hasta los 12), un joven (13 a 24, el de siempre), un adulto (25 a 49) o un mayor (desde los 50); las canas salen solas entre los 45 y los 60. Con `aspecto.barba` lleva barba (`corta`, `completa`, `candado` o `bigote`) y con `entrenador: true` va de pantalón largo, con el silbato y la planilla. Los cortes, las canas y cómo se la encuadra están en `edad.js`; las piezas, en `edades/`. Los peinados y los anteojos no se repiten: se achican y se corren con la cabeza.

Baja solo las piezas de la persona que se muestra. Todo sale de `../../crear-01/taller/`: no se edita a mano. El dibujo de la camiseta de cada club todavía no está: van sus dos colores.

`sentada(quien, vista, lugar)` da a la misma persona sentada con el celular, en su cama (`cuarto`) o atrás del escritorio (`oficina`), en partes (pelo de atrás, cuerpo, cabeza y ojos cerrados) para que la pieza las mueva. Las piezas están en `sentado/` (las de otras edades, en `sentado/cuarto-<vista>/`; las de la oficina, en `sentado/oficina-<vista>/`) y salen de `habitacion-01/taller/`.
