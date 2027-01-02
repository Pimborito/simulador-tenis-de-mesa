// El papel de antes de empezar otra vida: quién sigue en este mundo.

import { limpio } from '../../comun/objetos/piezas.js';

export function quienSigue({ nombre }) {
  const apellido = nombre.split(' ').at(-1);
  return `<article class="aviso-del-motor quien-sigue" role="dialog" aria-labelledby="titulo-del-aviso"><h2 id="titulo-del-aviso">¿Quién sigue?</h2>
    <p>El mundo queda como está: los clubes, la gente y los rankings. La vida nueva ocupa este lugar de la mesa y de esta queda anotado el resumen.</p>
    <div class="aviso-opciones varias">
      <button data-a="sigue:heredero">Un heredero<small>Se apellida ${limpio(apellido)} y en el barrio ya lo conocen un poco</small></button>
      <button data-a="sigue:nuevo">Una persona nueva<small>Sin nada que ver con ${limpio(nombre)}</small></button>
      <button class="tranquila" data-a="cerrar">Todavía no</button>
    </div></article>`;
}
