// La hoja de los torneos: a cuáles de esta semana va a acompañar a sus alumnos. Se tilda como pasando lista.

import { limpio } from '../../comun/objetos/piezas.js';
import { plural } from '../datos.js';

const CRUZ = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 8c6 5 12 11 18 17M25 7C19 13 12 19 7 25"/></svg>';

const torneo = (t) => `<button class="renglon torneo${!t.vas && t.porQueNo ? ' no' : ''}" data-a="voy:${limpio(t.clave)}" aria-pressed="${t.vas}"><span class="casillero${t.vas ? ' marcado' : ''}">${t.vas ? CRUZ : ''}</span><span><b>${limpio(t.nombre)}</b><small>${[t.cuando, t.pueden === null ? null : t.pueden ? `${plural(t.pueden, 'alumno puede', 'alumnos pueden')} jugar` : 'Ninguno de los tuyos puede jugar', t.costo].filter(Boolean).map(limpio).join(' · ')}</small>${!t.vas && t.porQueNo ? `<small class="por-que">${limpio(t.porQueNo)}</small>` : ''}</span></button>`;

export function torneos({ torneos: deEstaSemana, viajes, masAdelante, semana }) {
  return `<div class="los-torneos"><h3>Esta semana</h3>${deEstaSemana.length ? `${deEstaSemana.map(torneo).join('')}<p class="total">Viajes: <b>${limpio(viajes)}</b></p>` : '<p class="vacia">Tus alumnos no juegan esta semana.</p>'}
    ${masAdelante.length ? `<h3>Más adelante</h3><ul class="proximos">${masAdelante.map((p) => `<li><span>${limpio(p.nombre)}</span><small>${p.semana - semana === 1 ? 'La semana que viene' : `En ${(p.semana - semana + 52) % 52} semanas`}</small></li>`).join('')}</ul>` : ''}</div>`;
}
