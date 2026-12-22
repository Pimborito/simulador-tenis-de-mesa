// "Mi juego": con qué plan salís a jugar los partidos y con quién hacés pareja de dobles.

import { conAlias, plural } from '../datos.js';
import { dosColumnas, icono, limpio, volver } from './piezas.js';

const balance = ({ ganados, perdidos }) => (ganados + perdidos ? `<span class="balance"><b>${ganados}</b> G <b>${perdidos}</b> P</span>` : '<span class="balance">Sin usar</span>');

const plan = (p, extra = '') => `<button class="plan" data-a="plan:${p.clave}" aria-pressed="${p.elegido}"><b>${limpio(p.nombre)}</b><small>${limpio(p.texto)}</small>${extra}</button>`;

function planes({ planes: lista, delProfe }) {
  return `<h2>Cómo salís a jugar</h2><p>Vale para todos tus partidos hasta que lo cambies.</p>
    <div class="planes">${lista.map((p) => plan(p, balance(p))).join('')}${plan(delProfe, delProfe.motivo ? `<span class="balance">${limpio(delProfe.motivo)}</span>` : '')}</div>`;
}

const PARECIDO = 60; // de diferencia, en la escala en que la API da el nivel de cada uno
const comparado = (c, vos) => (Math.abs(c.nivel - vos.nivel) <= PARECIDO ? 'de tu nivel' : c.nivel > vos.nivel ? 'juega mejor que vos' : 'juega menos que vos');
const persona = (c, vos) => `${c.edad} años · ${limpio(c.estilo)} · ${limpio(c.mano)} · ${comparado(c, vos)}`;
const entenderse = (c) => (c.partidosJuntos ? `Jugaron ${plural(c.partidosJuntos, 'partido', 'partidos')} juntos.` : 'Todavía no jugaron juntos.');

function pareja({ disponible, motivo, vos, pareja: p, candidatos }, mostrar) {
  const titulo = `${volver('Mi plan')}<h2>Tu pareja de dobles</h2>`;
  if (!disponible) return `${titulo}<p>${limpio(motivo)}.</p>`;
  if (p) {
    return `${titulo}<div class="companero"><b>${limpio(p.nombre)}</b><small>${persona(p, vos)}</small><p>${conAlias(limpio(p.club ?? p.afiliada ?? ''))}. ${entenderse(p)}${p.manosOpuestas ? ' Son zurdo y diestro: se tapan menos.' : ''}${p.lesionado ? ' Está con una lesión.' : ''}</p></div>
      <p>Se anotan juntos cada vez que marcás el dobles en un torneo.</p><div class="acciones"><button class="borde" data-a="cortar">Terminar la pareja</button></div>`;
  }
  if (!candidatos.length) return `${titulo}<p>Por ahora no hay nadie a quien invitar. La lista cambia a medida que jugás.</p>`;
  return `${titulo}<p>Sin pareja fija, te la arma cada torneo. Invitá a alguien:</p>
    <ul class="candidatos">${candidatos.slice(0, mostrar).map((c) => `<li><span class="que"><b>${limpio(c.nombre)}</b><small>${persona(c, vos)}</small><small class="${c.probabilidad.clave}">${limpio(c.motivo ?? c.probabilidad.texto)}</small></span>${c.puedeInvitarse ? `<button class="borde" data-a="invitar:${limpio(c.id)}">Invitar</button>` : ''}</li>`).join('')}</ul>
    ${candidatos.length > mostrar ? '<button class="mas" data-a="masCandidatos">Ver más</button>' : ''}`;
}

export function vistaDeMiJuego(d) {
  const quien = d.pareja.pareja?.nombre ?? (d.pareja.disponible ? 'Sin pareja fija' : 'No disponible');
  return dosColumnas(`${planes(d.plan)}<button class="renglon solo-celular" data-a="abrir">${icono('grupo')}<span class="que"><b>Tu pareja de dobles</b><small>${limpio(quien)}</small></span></button>`, pareja(d.pareja, d.candidatosALaVista));
}
