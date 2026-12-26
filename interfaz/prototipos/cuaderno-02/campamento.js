// El campamento: ocupa la semana entera, así que no se pone en un horario. Acá están su lugar en la lista de actividades, el folleto donde se elige y cómo queda el cuaderno con uno puesto.
import { limpio } from '../cuaderno-01/dibujos.js';
import { FRANJAS } from '../cuaderno-01/semana.js';
import { foto } from './foto.js';

export const DIBUJOS = { tecnico: ['golpes', 0], fisico: ['deporte', 0], competitivo: ['golpes', 3] };
const DIAS_DE_CAMPAMENTO = 5; const NOCHE = 2; // mañanas y tardes de lunes a viernes; de noche se descansa y el fin de semana queda libre
export const elegidoDe = ({ campamento: { elegido, tipos } }) => tipos.find((t) => t.clave === elegido) ?? null;

/** La semana con el campamento encima de lo que había. */
export const conCampamento = (dias, { nombre }) => dias.map((d, i) => ({ ...d, franjas: d.franjas.map((f, k) => {
  const actividad = i >= DIAS_DE_CAMPAMENTO ? { tipo: 'libre' } : k % FRANJAS === NOCHE ? { tipo: 'descanso' } : { tipo: 'campamento' };
  return { ...f, actividad, texto: { libre: 'Libre', descanso: 'Descanso', campamento: nombre }[actividad.tipo], turnoDelClub: false, fija: false, delCampamento: true };
}) }));

/** El primer renglón de la lista de actividades. Si hoy no puede, dice por qué. */
export function enLaLista({ campamento: { tipos } }) {
  const barato = Math.min(...tipos.map((t) => t.costo)); const { texto } = tipos.find((t) => t.costo === barato); const motivo = tipos.every((t) => !t.puede) && tipos[0].motivo;
  return `<button class="ir-de-campamento" data-a="campamento" ${motivo ? 'disabled' : ''}><i class="figura campamento"></i><span><b>Ir de campamento</b><small>${motivo ? limpio(motivo) : `Toda la semana · desde ${limpio(texto)}`}</small></span></button>`;
}

/** Lo que se deja por ir, antes de decidir. */
const loQueDeja = ({ campamento: { faltaALaEscuela } }) => ['Esa semana no jugás torneos.', faltaALaEscuela].filter(Boolean).map((t) => `<li>${limpio(t)}</li>`).join('');
const tipo = (t, elegido) => { const no = t.puede ? (t.alcanza ? '' : 'No te alcanza') : limpio(t.motivo); return `<button class="tipo" data-a="campamento:${t.clave}" aria-pressed="${t.clave === elegido}" ${no ? 'disabled' : ''}><span class="foto">${foto(DIBUJOS[t.clave])}</span><span><b>${limpio(t.nombre)}</b>${limpio(t.descripcion)}</span><em>${limpio(t.texto)}${no ? `<small>${no}</small>` : ''}</em></button>`; };
/** @param {string|null} mirando el tipo marcado, todavía sin confirmar */
export const folleto = ({ plan, inicio, mirando }) => `<section class="papel-suelto folleto" role="dialog" aria-label="Campamentos"><header><h2>Campamentos</h2><p>10 entrenamientos en una semana, y rinden más</p></header>
  <div class="tipos">${plan.campamento.tipos.map((t) => tipo(t, mirando)).join('')}</div><ul>${loQueDeja(plan)}</ul>
  <footer><button class="linea" data-a="sacarPapel">Cerrar</button><button class="goldbtn" data-a="irDeCampamento" ${mirando ? '' : 'disabled'}>${mirando ? 'Ir' : 'Elegí uno'}</button></footer><p class="tengo">Tenés ${limpio(inicio.saldo)}</p></section>`;

/** El papel que tapa los horarios en la grilla. */
export const sobreLaGrilla = (c) => `<div class="papel-de-campamento"><i class="figura campamento"></i><b>${limpio(c.nombre)}</b><span>Lunes a viernes, mañana y tarde</span></div>`;
/** En PC, la hoja de la derecha. */
export const enLaHoja = ({ plan }, c) => `<section class="franja"><div><h2 class="marcado">Esta semana</h2><h3>${limpio(c.nombre)}</h3><p>${limpio(c.descripcion)}</p><p>Sale ${limpio(c.texto)}</p><button class="goldbtn" data-a="noIrDeCampamento">No voy</button></div><figure>${foto(DIBUJOS[c.clave])}</figure></section>
  <aside class="tarjeta de-campamento"><h2>Antes de salir</h2><ul><li>De noche se descansa y el fin de semana queda libre.</li>${loQueDeja(plan)}</ul></aside>`;
/** En el celular, el pie del cuaderno. */
export const enElPie = (c) => `<section><strong>Esta semana</strong><b>${limpio(c.nombre)}</b><small>No jugás torneos</small></section><button class="goldbtn" data-a="noIrDeCampamento">No voy</button>`;
