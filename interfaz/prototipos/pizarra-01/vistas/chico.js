// La ficha de un chico que se puede ir a ver: él de cuerpo entero con la remera de su club y, al lado, lo que se sabe de él y lo que se puede hacer.

import { cartelito } from '../../comun/objetos/cartelito.js';
import { deCuerpoEntero } from '../../comun/objetos/ficha.js';
import { limpio } from '../../comun/objetos/piezas.js';

/** El margen del potencial sobre una regla de 0 a 100, con una marca en el nivel de hoy. */
const regla = ({ nivel, potencial: { desde, hasta } }) => `<div class="regla" role="img" aria-label="Hoy ${nivel}; puede llegar a entre ${desde} y ${hasta}"><i style="left:${desde}%;width:${Math.max(2, hasta - desde)}%"></i><b style="left:${nivel}%"></b></div><div class="referencias"><span><b class="hoy"></b>Hoy: ${nivel}</span><span><b class="puede"></b>Puede llegar: ${desde} a ${hasta}</span></div>`;

const mayuscula = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1);

const informe = ({ informe: i, lo }) => (i
  ? `${regla(i)}<p class="nota">${mayuscula(lo)} viste ${i.veces}. ${i.sinMargen ? 'Ya no se puede afinar más.' : 'Cada visita achica el margen.'}</p>`
  : `<p class="nota">Todavía no ${lo} fuiste a ver: no sabés cuánto puede llegar a dar.</p>`);

const hacer = (accion, texto, { hecho, disponible, detalle }) => `<button class="hacer" data-a="${accion}" aria-pressed="${hecho}" ${disponible ? '' : 'disabled'}><i aria-hidden="true"></i><span><b>${texto}</b><small>${limpio(detalle)}</small></span></button>`;

function queHacer(c) {
  const id = limpio(c.id); const { lo, el } = c;
  const mirar = c.mirar ? hacer(`mirar:${id}`, `Ir a ver${lo}`, c.mirar) : `<p class="nota">Esta semana no aparece para ir a ver${lo}.</p>`;
  const invitar = c.invitar ? hacer(`invitar:${id}`, `Invitar${lo} a tu grupo`, c.invitar) : `<p class="nota">Invitar${lo} a tu grupo es cosa del entrenador principal. Lo que veas de ${el} te queda anotado.</p>`;
  const resuelve = c.invitar?.hecho ? '<p class="nota">La respuesta llega al terminar la semana.</p>' : '';
  return `<div class="haceres uno-abajo">${mirar}${invitar}</div>${resuelve}`;
}

const quienEs = (c) => `<div class="cartel-del-alumno de-un-chico"><b>${limpio(c.completo)}</b><span>${[`${c.edad} años`, c.comoJuega].filter(Boolean).map(limpio).join(' · ')}</span><span class="su-club">${c.escudo}${limpio(c.club.nombre ?? 'Sin club')}</span></div>`;

export function fichaDelChico(porId, s, id) {
  const c = porId[id];
  return `${cartelito({ dibujo: 'cerrar', texto: 'La pizarra', accion: 'volver', clase: 'volver' })}<div class="vitrina">${deCuerpoEntero({ foto: s.entero, mano: c.mano })}${quienEs(c)}</div>
    <div class="ficha de-chico"><article class="papel"><h2>El informe</h2>${informe(c)}<h2>Qué hacés<small class="quedan">${s.datos.chicos.acciones.quedan} ${s.datos.chicos.acciones.quedan === 1 ? 'acción' : 'acciones'}</small></h2>${queHacer(c)}</article></div>`;
}
