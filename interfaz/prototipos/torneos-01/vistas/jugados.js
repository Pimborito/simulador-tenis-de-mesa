// "Mis torneos": la pared con las medallas y la carpeta con las planillas de todo lo jugado. Con la semana recién jugada, los partidos se anotan de a uno.

import { cartelDe, nombreSolo } from '../carteles.js';
import { conAlias, idDe, medallaDe, nombreDelJugado, plural, rivalesDe } from '../datos.js';
import { aMano, afiche, datosAMano, deCerca, limpio, vacio } from './piezas.js';

const imagenDeMedalla = (metal, clase = '') => `<img class="${clase}" src="imagenes/medalla-${metal}.webp" alt="Medalla de ${metal}">`;

/** Qué se sabe de un torneo: los de la semana recién jugada se revelan en orden. */
function estadoDe(t, vivo) {
  const i = vivo ? vivo.cola.findIndex((x) => idDe(x) === idDe(t)) : -1;
  if (i < 0 || i < vivo.torneo) return 'terminado';
  return i === vivo.torneo ? 'enJuego' : 'porJugar';
}

function pared(conMedalla, { jugados, finales, titulos }) {
  const medallas = conMedalla.map((t) => `<button data-a="elegir:${limpio(idDe(t))}">${imagenDeMedalla(medallaDe(t))}<small>${limpio(conAlias(nombreSolo(t.nombre)).replace(/^Torneo (TMT) en/, '$1'))}<br>${t.anio}</small></button>`);
  return `<div class="placas"><p><b>${jugados}</b>Jugados</p><p><b>${finales}</b>Finales</p><p><b>${titulos}</b>Títulos</p></div>
    <div class="barral" tabindex="0" aria-label="Medallas">${medallas.length ? medallas.join('') : '<p>Acá van a colgar tus medallas: las dan la final y las semifinales.</p>'}</div>`;
}

const COLORES_DE_SOLAPA = ['rojo', 'azul', 'verde', 'violeta', 'naranja', 'celeste'];
const solapa = ({ clave, texto }, i, elegida) => `<button class="solapa ${clave ? COLORES_DE_SOLAPA[i % COLORES_DE_SOLAPA.length] : ''}" data-a="tipo:${clave}" aria-pressed="${clave === elegida}">${limpio(texto)}</button>`;

/** Un torneo en la carpeta: su afiche en un papel con clip, los datos a mano y el resultado como sello. */
function hoja(t, vivo) {
  const estado = estadoDe(t, vivo);
  const tinta = { terminado: medallaDe(t) ?? (t.serie?.ganada ? 'gano' : ''), enJuego: 'falta', porJugar: 'falta' }[estado];
  const queDice = { terminado: t.resultado, enJuego: 'En juego', porJugar: 'Por jugar' }[estado];
  const nombre = t.serie ? `Contra ${conAlias(t.serie.rival)}` : conAlias(nombreSolo(nombreDelJugado(t))).replace('Torneo ', '');
  return `<button class="hoja" data-a="elegir:${limpio(idDe(t))}" ${estado === 'porJugar' ? 'disabled' : ''}>${afiche({ ...cartelDe({ ...t, nombre: conAlias(t.nombre), serie: t.serie && { ...t.serie, rival: conAlias(t.serie.rival) } }), cuando: '' }, { etiqueta: 'span' })}
    <span class="a-mano"><b>${limpio(nombre)}</b>${limpio(t.serie ? t.tipoTexto : t.categoria)}<br>Semana ${t.semana}</span><span class="estampa ${tinta}">${limpio(queDice)}</span></button>`;
}

/** Las hojas, con un separador cada vez que cambia el año. */
const porAnio = (torneos, vivo) => torneos.map((t, i) => `${t.anio === torneos[i - 1]?.anio ? '' : `<h3 class="separador">${t.anio}</h3>`}${hoja(t, vivo)}`).join('');

function carpeta({ vivo, jugados: { torneos, tipos, filtro, pagina, paginas }, tiposJugados }) {
  const solapas = [{ clave: '', texto: 'Todos' }, ...tipos.filter((x) => tiposJugados.includes(x.clave))];
  return `<section class="carpeta" aria-label="Planillas">${vivo ? '' : `<div class="solapas">${solapas.map((x, i) => solapa(x, i - 1, filtro.tipo ?? '')).join('')}</div>`}
    <div class="hojas">${porAnio(vivo ? vivo.cola : torneos, vivo)}${!vivo && pagina < paginas ? '<button class="mas" data-a="masTorneos">Ver más</button>' : ''}</div></section>`;
}

const parciales = (p, hasta) => p.sets.slice(0, hasta).map(([a, b]) => `<i class="${a > b ? 'gano' : ''}">${a}-${b}</i>`).join('');

/** Una fila de la planilla. `sets`: cuántos ya se vieron; `null` si el partido terminó de mostrarse. */
function fila(p, sets) {
  const listo = sets === null;
  const fin = p.wo ? 'W.O.' : p.abandono ? 'Abandono' : '';
  return `<tr class="${listo ? (p.gano ? 'gano' : 'perdio') : 'jugando'}"><td class="ronda">${limpio(p.ronda)}${p.modalidad === 'individual' ? '' : ` · ${limpio(p.modalidad)}`}</td>
    <td class="rival">${limpio(rivalesDe(p))}</td><td class="sets">${parciales(p, listo ? undefined : sets)}${listo ? limpio(fin) : ''}</td>
    <td class="fin">${listo ? (p.gano ? 'Ganado' : 'Perdido') : '<span class="puntos" aria-label="Jugando"><u></u><u></u><u></u></span>'}</td></tr>`;
}

function planilla(t, vivo) {
  const enJuego = estadoDe(t, vivo) === 'enJuego';
  const partidos = t.partidos ?? [];
  const filas = enJuego ? partidos.slice(0, vivo.partido + 1).map((p, i) => fila(p, i < vivo.partido ? null : vivo.sets)) : partidos.map((p) => fila(p, null));
  const sede = t.nombre.match(/\(sede ([^)]*)\)/)?.[1];
  const cierre = enJuego ? '<p aria-live="polite">Anotando los resultados…</p><button class="borde" data-a="verTodo">Ver todo</button>'
    : `<p>${partidos.length ? `<small>${plural(t.ganados, 'ganado', 'ganados')} y ${plural(t.perdidos, 'perdido', 'perdidos')}</small>` : ''}<b>${limpio(t.resultado)}</b></p>`;
  return `<h2>Planilla</h2>${datosAMano(aMano(t.serie ? 'Serie' : 'Torneo', t.serie ? nombreDelJugado(t) : conAlias(nombreSolo(nombreDelJugado(t)))), aMano(t.serie ? 'Torneo' : 'Categoría', t.serie ? t.tipoTexto : t.categoria), aMano('Fecha', `Semana ${t.semana}, ${t.anio}`), aMano('Sede', sede))}
    ${filas.length ? `<table class="planilla"><tbody>${filas.join('')}</tbody></table>` : t.wo ? '<p>No te presentaste.</p>' : '<p>De este torneo quedó solo el resultado final.</p>'}<div class="talon">${cierre}</div>`;
}

const avisos = (lista) => (lista.length ? `<ul class="avisos">${lista.map((a) => `<li><b>${limpio(a.titulo)}</b>${limpio(a.texto)}</li>`).join('')}</ul>` : '');

export function vistaDeMisTorneos(d) {
  const total = d.resumenDeSiempre;
  const conMedalla = d.conMedalla.filter((t) => estadoDe(t, d.vivo) === 'terminado');
  if (d.enDetalle) {
    const t = [...(d.vivo?.cola ?? []), ...d.jugados.torneos, ...d.conMedalla].find((x) => idDe(x) === d.elegido) ?? d.jugados.torneos[0];
    const metal = estadoDe(t, d.vivo) === 'terminado' ? medallaDe(t) : null;
    return deCerca('La pared', afiche(cartelDe({ ...t, nombre: conAlias(t.nombre), serie: t.serie && { ...t.serie, rival: conAlias(t.serie.rival) } }), { clase: 'pieza', pie: String(t.anio), encima: metal ? imagenDeMedalla(metal, `colgada ${d.recien ? 'cae' : ''}`) : '' }), planilla(t, d.vivo));
  }
  if (!total.jugados) return `<div class="lista pared">${avisos(d.avisos)}${pared([], total)}${vacio('Todavía no jugaste ningún torneo', 'Anotate a uno en "Esta semana". Acá van a quedar todos, con sus partidos.')}</div>`;
  return `<div class="lista pared">${avisos(d.avisos)}${pared(conMedalla, total)}${carpeta(d)}</div>`;
}
