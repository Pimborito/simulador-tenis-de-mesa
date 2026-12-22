// "Mi plan": la pizarra con la jugada de cada plan, y pegada al lado la ficha de tu pareja de dobles.

import { plural } from '../datos.js';
import { conAlias } from '../../comun/escudo.js';
import { aMano, datosAMano, limpio } from './piezas.js';

const balance = ({ ganados, perdidos }) => (ganados + perdidos ? `${ganados} G · ${perdidos} P` : 'Sin usar');

const jugada = (p, abajo) => `<button class="jugada" data-a="plan:${p.clave}" aria-pressed="${p.elegido}"><b>${limpio(p.nombre)}</b><img src="imagenes/jugada-${p.clave}.webp" alt=""><small>${limpio(p.texto)}</small><i>${limpio(abajo)}</i></button>`;

const PARECIDO = 60; // de diferencia, en la escala en que la API da el nivel de cada uno
const comparado = (c, vos) => (Math.abs(c.nivel - vos.nivel) <= PARECIDO ? 'De tu nivel' : c.nivel > vos.nivel ? 'Juega mejor que vos' : 'Juega menos que vos');

function fichaDeLaPareja({ disponible, motivo, vos, pareja: p, candidatos }, mostrar) {
  if (!disponible) return `<p>${limpio(motivo)}.</p>`;
  if (p) {
    return `${datosAMano(aMano('Nombre', p.nombre), aMano('Edad', `${p.edad} años`), aMano('Juego', `${p.estilo}, ${p.mano}`), aMano('Nivel', comparado(p, vos)), aMano('Club', conAlias(p.club ?? p.afiliada ?? '')), aMano('Juntos', p.partidosJuntos ? plural(p.partidosJuntos, 'partido', 'partidos') : 'Todavía no'))}
      ${p.manosOpuestas ? '<p>Son zurdo y diestro: se tapan menos.</p>' : ''}${p.lesionado ? '<p class="aviso">Está con una lesión.</p>' : ''}
      <p>Se anotan juntos cada vez que marcás el dobles.</p><div class="talon"><button class="borde" data-a="cortar">Terminar la pareja</button></div>`;
  }
  if (!candidatos.length) return '<p>Por ahora no hay nadie a quien invitar. La lista cambia a medida que jugás.</p>';
  return `<p>Sin pareja fija, te la arma cada torneo. Invitá a alguien:</p>
    <ul class="candidatos">${candidatos.slice(0, mostrar).map((c) => `<li><span><b>${limpio(c.nombre)}</b><small>${c.edad} años, ${limpio(c.estilo)}, ${limpio(c.mano)}. ${comparado(c, vos)}.</small><small class="${c.puedeInvitarse ? c.probabilidad.clave : ''}">${limpio(c.motivo ?? c.probabilidad.texto)}</small></span>${c.puedeInvitarse ? `<button class="borde" data-a="invitar:${limpio(c.id)}">Invitar</button>` : ''}</li>`).join('')}</ul>
    ${candidatos.length > mostrar ? '<button class="mas" data-a="masCandidatos">Ver más</button>' : ''}`;
}

export function vistaDeMiPlan({ plan: { planes, delProfe }, pareja, candidatosALaVista }) {
  return `<div class="lista pizarra"><section class="plan"><h2>Cómo salís a jugar</h2><p>Vale para todos tus partidos hasta que lo cambies.</p>
    <div class="jugadas">${planes.map((p) => jugada(p, balance(p))).join('')}${jugada(delProfe, delProfe.motivo ?? '')}</div></section>
    <aside class="ficha con-iman"><h2>Tu pareja de dobles</h2>${fichaDeLaPareja(pareja, candidatosALaVista)}</aside></div>`;
}
