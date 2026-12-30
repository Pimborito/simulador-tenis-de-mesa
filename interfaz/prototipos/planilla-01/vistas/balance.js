// La hoja del balance: lo que entrenó cada alumno, lo que se hizo con las acciones, el estrés y la plata.

import { limpio } from '../../comun/objetos/piezas.js';
import { plural } from '../datos.js';

const cara = (a) => `<img${a.peloAlto ? ' class="alto"' : ''} src="${a.cara}" alt="" decoding="sync">`;
const partidos = ({ ganados, perdidos }) => (ganados + perdidos ? `${plural(ganados, 'ganado', 'ganados')} y ${plural(perdidos, 'perdido', 'perdidos')}` : '');

const jugado = (t) => `<p class="jugado${t.medalla ? ` con-medalla medalla-${t.medalla}` : ''}"><span>${limpio(t.que)}</span><b>${limpio(t.resultado ?? '')}</b><small>${partidos(t)}</small></p>`;
const comoLeFue = (a) => `<li>${cara(a)}<div><p class="quien-fue"><b>${limpio(a.nombre)}</b></p>${a.torneos.map(jugado).join('')}</div></li>`;

const sesiones = (n) => (n ? plural(n, 'entrenamiento', 'entrenamientos') : 'No entrenó');

function alumno(a) {
  const subieron = a.subieron.map((s) => `<i class="subio">${limpio(s.nombre)} <span>${s.antes} →</span> <b>${s.despues}</b></i>`).join('');
  return `<li>${cara(a)}<div><p class="quien-fue"><b>${limpio(a.nombre)}</b><small>${sesiones(a.sesiones)}</small></p>
    ${a.lesion ? `<p class="mal-dado">Lesión: ${limpio(a.lesion)}</p>` : ''}${subieron ? `<p class="numeros">${subieron}</p>` : ''}
    ${a.mejoras ? `<p>Mejoró ${limpio(a.mejoras)}.</p>` : ''}${a.faltas.length ? `<p class="falto">No fue: ${a.faltas.map(limpio).join(', ')}.</p>` : ''}</div></li>`;
}

const hecho = (h) => `<li class="${h.hecha ? '' : 'no-salio'}"><i aria-hidden="true">${h.hecha ? '✓' : '✗'}</i><span>${limpio(h.que)}${h.quien ? ` a ${limpio(h.quien)}` : ''}${h.hecha ? '' : `<small>${limpio(h.motivo ?? 'No salió')}</small>`}</span></li>`;

function comoQuedaste({ estres, plata }) {
  const { valor, tenia, tono, cambio, texto, causas } = estres;
  return `<section class="como-quedaste"><h3>Cómo quedaste</h3>
    <div class="estres"><span>Estrés · ${limpio(texto)}</span><b>${valor}${cambio ? `<i class="${cambio > 0 ? 'sube' : 'baja'}" aria-label="${cambio > 0 ? 'subió' : 'bajó'}"></i>` : ''}</b><div class="pista"><i class="${tono}" style="width:${valor}%"></i><i class="cambio" style="left:${Math.min(valor, tenia)}%;width:${Math.abs(valor - tenia)}%"></i></div>${causas.length ? `<small>${causas.map(limpio).join(' · ')}</small>` : ''}</div>
    <div class="la-plata"><span>Entró<b>${limpio(plata.entro)}</b></span><span>Salió<b>${limpio(plata.salio)}</b></span><span class="queda">Te queda<b>${limpio(plata.queda)}</b></span></div></section>`;
}

export function balance(b) {
  const titulos = b.alumnos.flatMap((a) => a.titulos.map((t) => `Título para ${a.nombre}: ${t}`));
  const varias = b.cuantas > 1;
  return `<div class="encabezado del-balance"><h2>${varias ? `Pasaron ${b.cuantas} semanas` : 'Cómo salió la semana'}</h2><p>${varias ? 'Desde: ' : ''}${limpio(b.fecha)}</p></div>
    ${b.motivos.length ? `<p class="por-que-freno">${b.motivos.map(limpio).join('<br>')}</p>` : ''}
    ${titulos.length ? `<p class="los-titulos">${titulos.map(limpio).join('<br>')}</p>` : ''}
    <div class="balance">${b.competencias.length ? `<section class="como-les-fue"><h3>Cómo les fue</h3><ul>${b.competencias.map(comoLeFue).join('')}</ul></section>` : ''}<aside><section class="lo-hecho"><h3>Lo que hiciste${varias ? ' la primera' : ''}</h3>${b.hecho.length ? `<ul>${b.hecho.map(hecho).join('')}</ul>` : '<p>No usaste acciones en tus alumnos.</p>'}${b.sinUsar ? `<p class="al-pie">Te ${b.sinUsar === 1 ? 'quedó 1 acción' : `quedaron ${b.sinUsar} acciones`} sin usar.</p>` : ''}${varias ? '<p class="al-pie">Las demás pasaron sin usar acciones.</p>' : ''}</section>${comoQuedaste(b)}</aside>
    <section class="lo-entrenado"><h3>Lo que entrenaron</h3>${b.alumnos.length ? `<ul>${b.alumnos.map(alumno).join('')}</ul>` : '<p>Todavía no tenés alumnos.</p>'}</section></div>`;
}
