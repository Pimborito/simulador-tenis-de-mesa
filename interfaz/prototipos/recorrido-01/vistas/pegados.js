// Lo que se pega en la hoja: las fotos de la semana y la planilla de cada torneo.

import { LAMINAS, lamina, limpio } from '../../cuaderno-01/dibujos.js';
import { jugadoALaVista, medallaDe, rivalesDe } from '../../torneos-01/datos.js';

export const foto = ({ clave, texto }) => `<figure class="foto">${lamina(LAMINAS[clave])}<figcaption>${limpio(texto)}</figcaption></figure>`;

const medalla = (t) => (medallaDe(t) ? `<img class="medalla" src="../torneos-01/imagenes/medalla-${medallaDe(t)}.webp" alt="Medalla de ${medallaDe(t)}">` : '');

/** La planilla en chico, enganchada a la hoja. */
export const papelito = (t, i) => `<button class="papelito" data-a="verTorneo:${i}"><b>${limpio(t.serie ? `Contra ${t.serie.rival}` : jugadoALaVista(t).nombre)}</b><span>${limpio(t.resultado)}</span>${medalla(t)}</button>`;

/** Un aviso escrito en un papelito, enganchado a la hoja. */
export const nota = (texto) => `<p class="papelito"><b>${limpio(texto)}</b></p>`;

const partido = (p) => `<li class="${p.gano ? 'gano' : 'perdio'}"><i>${p.gano ? 'G' : 'P'}</i><span>${limpio(rivalesDe(p))}</span><b>${p.wo ? 'W.O.' : `${p.setsGanados} a ${p.setsPerdidos}`}</b><small>${limpio(p.marcador ?? '')}</small></li>`;

/** La planilla en grande, con sus partidos. */
export const planilla = (t) => `<article class="planilla"><h3>${limpio(jugadoALaVista(t).nombre)}</h3><p>${limpio([t.serie ? t.titulo : null, t.categoria].filter(Boolean).join(' · '))}</p>
  <ol>${(t.partidos ?? []).map(partido).join('')}</ol><p class="resultado">${limpio(t.resultado)}</p>${medalla(t)}</article>`;
