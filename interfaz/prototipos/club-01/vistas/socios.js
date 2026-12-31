// La pestaña «Socios» del club propio: cuántos son, lo que pagan, cuándo entrenan, en qué se anota el club y sus auspicios. Solo arma el HTML.

import { datosAMano, aMano, limpio } from '../../comun/objetos/piezas.js';
import { plata as pesos } from '../../lata-01/datos.js'; // con el signo pegado al número
import { DIAS, FRANJAS } from '../datos-del-manejo.js';
import { anotado, seVa } from './caja.js';
import { opciones } from './opciones.js';

const seccion = (titulo, marcado, contenido) => `<h3>${titulo}${anotado(marcado)}</h3>${contenido}`;
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

/** Sin administrador, algunas cosas gastan acciones de la semana. */
function tiempo(acciones) {
  if (!acciones) return '<p class="nota">Con administrador, nada de esto gasta acciones.</p>';
  return acciones.noEntran ? `<p class="por-que-no">Esta semana no te entra todo: ${plural(acciones.noEntran, 'cosa queda', 'cosas quedan')} sin hacer.</p>`
    : `<p class="nota">La cuota, los turnos y publicar gastan acciones: te quedan ${acciones.quedan}.</p>`;
}

function cuota(c) {
  const contraLaNormal = c.deLaNormal === 0 ? 'la cuota normal' : `${Math.abs(c.deLaNormal)} % ${c.deLaNormal > 0 ? 'más' : 'menos'} que la normal`;
  const paso = (factor, signo, nombre) => `<button data-a="club:cuota:${factor}" aria-label="${nombre}" ${factor === null ? 'disabled' : ''}>${signo}</button>`;
  const opinion = c.cara ? 'Les parece cara: se van y entran menos.' : c.aceptan > c.porSocio * 1.05 ? `Tus socios pagarían hasta ${pesos(c.aceptan)}.` : 'Tus socios la ven justa.';
  return seccion('La cuota', c.anotada, `<div class="paso-a-paso cuota">${paso(c.menos, '−', 'Bajar la cuota')}<p><b>${pesos(c.porSocio)}</b><small>por semana · ${contraLaNormal}</small></p>${paso(c.mas, '+', 'Subir la cuota')}</div>
    <p class="${c.cara ? 'por-que-no' : 'nota'}">${opinion}${c.seIrian ? ` Con esta cuota se irían ${plural(c.seIrian, 'socio', 'socios')} por año.` : ''}</p>`);
}

function turnos({ elegidos, anotados, minimo, maximo }) {
  const abre = (dia, franja) => elegidos.some((t) => t.dia === dia && t.franja === franja);
  const filas = DIAS.map(([dia, corto]) => `<tr><th scope="row">${corto}</th>${FRANJAS.map(([franja, nombre]) => `<td><button data-a="club:turno:${dia}-${franja}" aria-pressed="${abre(dia, franja)}" aria-label="${corto} a la ${nombre.toLowerCase()}">${abre(dia, franja) ? '✓' : ''}</button></td>`).join('')}</tr>`).join('');
  return seccion('Turnos', anotados, `<p class="nota">El club abre ${plural(elegidos.length, 'turno', 'turnos')} por semana (de ${minimo} a ${maximo}).</p>
    <table class="turnos"><thead><tr><td></td>${FRANJAS.map(([, nombre]) => `<th scope="col">${nombre}</th>`).join('')}</tr></thead><tbody>${filas}</tbody></table>`);
}

function inscripciones({ liga, copa, anotadas, costo }) {
  return seccion('Competir por el club', anotadas, `${opciones('', [{ accion: 'club:inscripcion:liga', puesto: liga, texto: 'La Liga', abajo: liga ? 'Juega' : 'No juega' }, { accion: 'club:inscripcion:copa', puesto: copa, texto: 'La Copa', abajo: copa ? 'Juega' : 'No juega' }])}
    <p class="nota">Por año, la Liga sale ${pesos(costo.liga)} y la Copa ${pesos(costo.copa)}. Se paga de a poco cada semana.</p>`);
}

const contrato = (c) => `<li><p><b>${limpio(c.marca)}</b><small>${pesos(c.paga)} por semana · publicó ${c.hechas} de ${c.pide} · ${plural(c.quedan, 'semana más', 'semanas más')}</small>${c.aviso ? `<small class="ojo">${limpio(c.aviso)}</small>` : ''}</p></li>`;
function auspicios(a, publicar) {
  return `${seccion('Auspicios', false, `${datosAMano(aMano('Fama del club', `${a.fama} de 100`), aMano('Se ve en redes', `${a.visibilidad} de 100`), aMano('Marcas a la vez', `${a.contratos.length} de ${a.maximo}`))}
    ${a.contratos.length ? `<ul class="filas">${a.contratos.map(contrato).join('')}</ul>` : '<p class="nota">Todavía no te auspicia nadie.</p>'}
    ${a.ofertas ? `<p class="nota">Hay ${plural(a.ofertas, 'oferta esperando', 'ofertas esperando')}: se contesta en los avisos.</p>` : ''}`)}
    ${seccion('Publicar por el club', Boolean(publicar), `${opciones('', [0, 1, 2, 3].map((n) => ({ accion: `club:publicar:${n}`, puesto: publicar === n, texto: n ? plural(n, 'vez', 'veces') : 'Nada' })), 'en-cuatro')}
    <p class="nota">Cada vez gasta una acción y hace que el club se vea más.${a.conCommunityManager ? ' El community manager publica una vez por semana aparte.' : ''}</p>`)}`;
}

const socio = (j) => `<li><p><b>${limpio(j.nombre)} ${limpio(j.apellido)}</b><small>${j.edad} años · nivel ${j.nivel}${j.esAlumno ? ' · tu alumno' : ''}${j.lesionado ? ' · lesionado' : ''}</small></p></li>`;

export function socios(d, s) {
  const abierta = s.abierto === 'lista';
  return `${seVa(s.datos.caja.salir.elegido)}<h2>Los socios</h2>
    ${datosAMano(aMano('Socios', `${d.cantidad} de ${d.cupo} lugares`), aMano('Lesionados', d.lesionados || ''))}
    <button class="atras" data-a="detalle:lista" aria-expanded="${abierta}">${abierta ? 'Cerrar la lista' : 'Ver quiénes son'}</button>${abierta ? `<ul class="filas">${d.lista.map(socio).join('')}</ul>` : ''}
    ${tiempo(d.acciones)}${cuota(d.cuota)}${turnos(d.turnos)}${inscripciones(d.inscripciones)}${auspicios(d.auspicios, d.publicar)}
    <p class="nota">Lo que decidas se hace cuando pase la semana.</p>`;
}
