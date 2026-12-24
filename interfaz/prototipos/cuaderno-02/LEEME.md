# Cuaderno 02: armar la semana

Una sola pantalla con dos formas de verse: en PC, el cuaderno abierto en dos páginas (disposición aprobada por Román el 24/12); en el celular, el de una hoja de `cuaderno-01/` con dos botones abajo, "Plan del profe" y "Avanzar semana" (`barra` de `vista.js`, `estilos/celular.css`). En las dos la hoja gira al avanzar (`avance.js`). El corte es 861 px de ancho y 540 de alto (`vista.js` y los `media` de `index.html`).

- `modelo.js`: la semana, lo que se elige y lo que se manda a la API (guardar, usar el plan del profe, deshacer). No sabe cómo se ve.
- `vista.js`: arma una u otra vista. `paginas.js`: las páginas del cuaderno abierto. La lista y el detalle de una actividad, la nota y la tarjeta del profe son los de `cuaderno-01/`, con otra hoja de estilo en PC (`estilos/derecha.css`).
- `avance.js`: al avanzar gira la hoja derecha (`../comun/libro/hoja.js`). Lo que aparece es provisorio y la semana no se juega: es la próxima etapa.
- `principal.js`: los botones y los avisos.
- `taller/mesa.py` saca la mesa con la planta, el lápiz, la paleta y la pelota (Blender); `taller/titulo.py`, el título dibujado.

"Casos de prueba" (o `?caso=cansado`) cambia la situación.
