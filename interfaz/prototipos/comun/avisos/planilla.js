// La planilla de un torneo jugado, con sus partidos.

import { limpio } from '../../cuaderno-01/dibujos.js';
import { instanciaDe, jugadoALaVista, medallaDe, modalidadDe, rivalesDe } from '../../torneos-01/datos.js';

export const medalla = (t) => (medallaDe(t) ? `<img class="medalla" src="../torneos-01/imagenes/medalla-${medallaDe(t)}.webp" alt="Medalla de ${medallaDe(t)}">` : '');

const partido = (p) => `<li class="${p.gano ? 'gano' : 'perdio'}"><i>${p.gano ? 'G' : 'P'}</i><em>${limpio(instanciaDe(p))}</em><span>${limpio(rivalesDe(p))}</span><b>${p.wo ? 'W.O.' : `${p.setsGanados} a ${p.setsPerdidos}`}</b><small>${limpio(p.marcador ?? '')}</small></li>`;

export const planilla = (t) => `<article class="planilla"><header><h3>${limpio(jugadoALaVista(t).nombre)}</h3><p>${limpio([t.serie ? t.titulo : null, modalidadDe(t), t.categoria].filter(Boolean).join(' · '))}</p>${medalla(t)}</header>
  <ol>${(t.partidos ?? []).map(partido).join('')}</ol><p class="resultado">${limpio(t.resultado)}</p></article>`;
