// "Mis torneos": todo lo que jugaste y la planilla de cada torneo. Con la semana recién jugada, los partidos se cargan de a uno.

import { imagenDelTorneo } from '../carteles.js';
import { idDe, metalDe, nombreDelJugado, plural, rivalesDe } from '../datos.js';
import { dosColumnas, limpio, portada, vacio, volver } from './piezas.js';

const resultado = (t) => `<b class="resultado ${metalDe(t)}">${limpio(t.resultado)}</b>`;

/** Qué se sabe de un torneo: los de la semana recién jugada se revelan en orden. */
function estadoDe(t, vivo) {
  const i = vivo ? vivo.cola.findIndex((x) => idDe(x) === idDe(t)) : -1;
  if (i < 0 || i < vivo.torneo) return 'terminado';
  return i === vivo.torneo ? 'enJuego' : 'porJugar';
}

function renglon(t, elegido, vivo) {
  const estado = estadoDe(t, vivo);
  return `<button class="renglon" data-a="elegir:${limpio(idDe(t))}" aria-current="${idDe(t) === elegido}" ${estado === 'porJugar' ? 'disabled' : ''}>
    <img src="${imagenDelTorneo(t)}" alt=""><span class="que"><b>${limpio(nombreDelJugado(t))}</b><small>Semana ${t.semana} · ${t.anio}</small></span>
    ${{ terminado: resultado(t), enJuego: '<b class="resultado vivo">En juego</b>', porJugar: '<b class="resultado">Por jugar</b>' }[estado]}</button>`;
}

const parciales = (p, hasta) => p.sets.slice(0, hasta).map(([a, b]) => `<i class="${a > b ? 'gano' : ''}">${a}-${b}</i>`).join('');

/** Una fila de la planilla. `sets`: cuántos ya se vieron; `null` si el partido terminó de mostrarse. */
function fila(p, sets) {
  const listo = sets === null;
  const fin = p.wo ? 'W.O.' : p.abandono ? 'Abandono' : '';
  return `<tr class="${listo ? (p.gano ? 'gano' : 'perdio') : 'jugando'}"><td class="ronda">${limpio(p.ronda)}${p.modalidad === 'individual' ? '' : `<small>· ${limpio(p.modalidad)}</small>`}</td>
    <td class="rival">${limpio(rivalesDe(p))}</td><td class="sets">${parciales(p, listo ? undefined : sets)}${listo ? limpio(fin) : ''}</td>
    <td class="fin">${listo ? `<b>${p.gano ? 'Ganado' : 'Perdido'}</b>` : '<span class="puntos" aria-label="Jugando"><u></u><u></u><u></u></span>'}</td></tr>`;
}

function planilla(t, vivo) {
  const enJuego = estadoDe(t, vivo) === 'enJuego';
  const partidos = t.partidos ?? [];
  const filas = enJuego ? partidos.slice(0, vivo.partido + 1).map((p, i) => fila(p, i < vivo.partido ? null : vivo.sets)) : partidos.map((p) => fila(p, null));
  const cierre = enJuego ? '<p class="cierre" aria-live="polite">Cargando resultados…</p><div class="acciones"><button class="borde" data-a="verTodo">Ver todo</button></div>'
    : `<p class="cierre">${resultado(t)}${partidos.length ? `<span>${plural(t.ganados, 'ganado', 'ganados')} y ${plural(t.perdidos, 'perdido', 'perdidos')}</span>` : ''}</p>`;
  return `${volver('Mis torneos')}${portada(imagenDelTorneo(t))}<h2>${limpio(nombreDelJugado(t))}</h2>
    <p class="datos"><span>${limpio(t.tipoTexto)}</span><span>Semana ${t.semana} · ${t.anio}</span></p>
    ${partidos.length || enJuego ? `<table class="planilla"><caption>Planilla</caption><tbody>${filas.join('')}</tbody></table>` : t.wo ? '<p>No te presentaste.</p>' : '<p>De este torneo quedó solo el resultado final.</p>'}${cierre}`;
}

const avisos = (lista) => (lista.length ? `<ul class="notas">${lista.map((a) => `<li><b>${limpio(a.titulo)}</b>${limpio(a.texto)}</li>`).join('')}</ul>` : '');

export function vistaDeMisTorneos(d) {
  const { resumen, torneos, tipos, filtro, pagina, paginas } = d.jugados;
  if (!resumen.jugados && !filtro.tipo) {
    return `<div class="lista ancha">${avisos(d.avisos)}${portada('imagenes/medallas.webp')}${vacio('Todavía no jugaste ningún torneo', 'Anotate a uno en "Esta semana". Acá van a quedar todos, con sus partidos.')}</div>`;
  }
  const t = torneos.find((x) => idDe(x) === d.elegido) ?? d.vivo?.cola[d.vivo.torneo] ?? torneos[0];
  const conAlguno = tipos.filter((x) => resumen.porTipo.some((r) => r.tipo === x.clave));
  const cabeza = d.vivo ? '' : `<dl class="resumen"><div><dt>Jugados</dt><dd>${resumen.jugados}</dd></div><div><dt>Finales</dt><dd>${resumen.finales}</dd></div><div><dt>Títulos</dt><dd>${resumen.titulos}</dd></div></dl>
    ${conAlguno.length > 1 || filtro.tipo ? `<label class="filtro">Ver <select name="tipo"><option value="">todos</option>${(filtro.tipo ? tipos.filter((x) => d.tiposJugados.includes(x.clave)) : conAlguno).map((x) => `<option value="${x.clave}" ${x.clave === filtro.tipo ? 'selected' : ''}>${limpio(x.texto)}</option>`).join('')}</select></label>` : ''}`;
  return dosColumnas(`${cabeza}${avisos(d.avisos)}${(d.vivo ? d.vivo.cola : torneos).map((x) => renglon(x, t && idDe(t), d.vivo)).join('')}
    ${!d.vivo && pagina < paginas ? '<button class="mas" data-a="masTorneos">Ver más</button>' : ''}`, t ? planilla(t, d.vivo) : '');
}
