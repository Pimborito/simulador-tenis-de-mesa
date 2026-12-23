// Un rival de cerca: su carta y los últimos partidos.

import { cartaDelRival } from './paginas.js';
import { plural } from '../datos.js';
import { deCerca, limpio } from '../../comun/objetos/piezas.js';

const partido = (p) => `<li class="${p.gano ? 'gano' : 'perdio'}"><b>${p.gano ? 'Ganaste' : 'Perdiste'}</b><span>${limpio(p.torneo)}, ${p.anio}</span><small>${limpio(p.marcador)}</small></li>`;
const balance = (r) => (r.ganados > r.perdidos ? 'Vas arriba en el historial.' : r.ganados < r.perdidos ? 'Va arriba en el historial.' : 'Están empatados.');

export const vistaDelRival = (r) => deCerca(`<div class="objeto grande"><div class="rival">${cartaDelRival(r)}</div></div>`,
  `<h2>${limpio(r.nombre)}</h2><p class="consigna">${r.sigueJugando ? `${limpio(r.club?.nombre ?? 'Sin club')} · ${r.edad} años` : 'Ya no juega'}</p><p>${balance(r)} De los ${plural(r.partidos, 'partido', 'partidos')}, ${plural(r.ajustados, 'fue ajustado', 'fueron ajustados')}.</p>${r.ultimos.length ? `<h3>Los últimos</h3><ol class="ultimos">${r.ultimos.map(partido).join('')}</ol>` : ''}`, 'ficha');
