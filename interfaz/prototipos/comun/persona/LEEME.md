# La persona

`pintarPersona(lienzo, { aspecto, sexo, ropa, gesto }, { encuadre, enChico })` dibuja a cualquier persona del juego. `aspecto` va con las claves del motor (`estado.persona.aspecto`, o el de cada vida en `guardados`) y `ropa` sale de `ropaDe(club)`: la tela y el detalle del club, también de los nuevos por su `identidad`. Gestos: `neutral`, `sonriente` (el del carnet) y `concentrado`. Encuadres: `entero`, `busto` y `cara`. Con `enChico` usa una sola lámina (370 KB), para fotitos.

Baja solo las piezas de la persona que se muestra. Todo sale de `../../crear-01/taller/`: no se edita a mano. El dibujo de la camiseta de cada club todavía no está: van sus dos colores.

`sentada(quien, vista)` da a la misma persona sentada en su cama con el celular, en partes (pelo de atrás, cuerpo, cabeza y ojos cerrados) para que `habitacion-01/` las mueva. Las piezas están en `sentado/` y salen de `habitacion-01/taller/`.
