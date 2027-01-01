// El papel «En qué se gastan»: sale al tocar el contador de acciones. Arriba lo que se marca ahí mismo y abajo lo que se hace en otra parte, con a dónde ir.

import { cartelito } from '../../comun/objetos/cartelito.js';
import { limpio } from '../../comun/objetos/piezas.js';
import { plural } from '../datos.js';
import { cuadritos, deCurso, deRedes, deVacaciones, ocupados, tilde } from './semana.js';

const ir = (r) => `<button class="renglon a-otra" data-a="aDonde:${r.a}"><span>${limpio(r.texto)}<small>${limpio(r.detalle)}</small></span>${r.usadas ? `<em>${plural(r.usadas, 'puesta', 'puestas')}</em>` : ''}<i aria-hidden="true">›</i></button>`;

export function papelDeAcciones(gastos) {
  const { acciones, otraParte } = gastos;
  const aca = [deRedes(gastos.redes), deCurso(gastos.curso), deVacaciones(gastos.vacaciones), ...gastos.propias.map((p) => tilde(p.accion, p.marcado, p.texto, p.detalle, p.porQueNo))].join('');
  const fijos = ocupados(gastos.ocupado);
  return `${cartelito({ dibujo: 'cerrar', texto: 'La planilla', accion: 'volver', clase: 'volver' })}<div class="objeto"></div>
    <article class="papel de-acciones"><h2>En qué se gastan</h2><div class="acciones">${cuadritos(acciones)}</div>
      <section class="lo-tuyo"><h3>Marcalo acá</h3>${aca}</section>
      <section class="lo-tuyo"><h3>Se hace en otra parte</h3>${otraParte.map(ir).join('')}</section>
      ${fijos ? `<section class="lo-tuyo"><h3>Ya ocupado</h3>${fijos}</section>` : ''}</article>`;
}
