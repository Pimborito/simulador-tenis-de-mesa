// El libro de pases: los clubes a los que puede ir, con lo que ofrece cada uno al lado de lo que tiene hoy.

import { escudoDe } from '../../comun/escudo.js';
import { aMano, cambio, datosAMano, limpio } from '../../comun/objetos/piezas.js';
import { enElGrupo } from './entreno.js';

const TAMANOS = { chico: 0, mediano: 1, grande: 2 };
const porCuota = (a, b) => a.cuota.valor - b.cuota.valor; const porLugar = (a, b) => a.grupoDeCompetencia.faltan - b.grupoDeCompetencia.faltan;
/** Cómo se ordena la lista. Con empate, primero el más barato. */
const ORDENES = { lugar: ['Mi lugar', (a, b) => porLugar(a, b) || porCuota(a, b)], cuota: ['Cuota', porCuota], tamano: ['Tamaño', (a, b) => TAMANOS[b.tamano.clave] - TAMANOS[a.tamano.clave] || porCuota(a, b)] };
export const ORDEN_DE_ENTRADA = 'lugar';
const enCorto = (grupo) => enElGrupo(grupo).replace(/ puntos?$/, ''); // al lado de otro no entra entero
const cuotaDe = ({ valor, texto }) => (valor ? texto : 'No pagás');

/** El cambio, antes de pedirlo. */
function asiCambia(c, { cuota, grupo, profe }, probada) {
  return `<div class="asi-quedaria"><dl>${cambio('Cuota por semana', cuota ? cuotaDe(cuota) : '-', cuotaDe(c.cuota))}${cambio('Los 8 mejores', grupo ? enCorto(grupo) : '-', enCorto(c.grupoDeCompetencia))}</dl>${probada ? `<img class="con-su-remera" src="${probada.foto}" alt="" decoding="sync">` : ''}${profe.nombre ? `<p>Dejás a tu profe, ${limpio(profe.nombre)}.</p>` : ''}<button class="tinta" data-a="pedirPase">Irme a ${limpio(c.texto)}</button></div>`;
}
const club = (c, elegido, d, probada) => `<button class="ficha-para-elegir club-del-pase" data-a="club:${c.clave}" aria-pressed="${c.clave === elegido}">${escudoDe(c.clave, c.texto, c.identidad)}<span><b>${limpio(c.texto)}</b>${limpio(c.tamano.texto)}</span><span><b>${cuotaDe(c.cuota)}</b><em class="${c.grupoDeCompetencia.clave}">${enElGrupo(c.grupoDeCompetencia)}</em></span></button>${c.clave === elegido ? asiCambia(c, d, probada) : ''}`; // el cambio va pegado al elegido: la lista es larga

export function pase(d, { clubElegido, probada, orden }) {
  const { pase: accion, cuota, grupo } = d; const titulo = '<h2>Pase</h2>';
  if (!accion?.disponible) return `${titulo}<p class="nota">${limpio(accion?.motivo ?? 'Hoy no podés cambiar de club')}.</p>`;
  return `${titulo}<p class="nota">El libro de pases está abierto. Hoy tenés:</p>${datosAMano(aMano('Cuota por semana', cuota && cuotaDe(cuota)), aMano('Los 8 mejores', grupo && enElGrupo(grupo)))}
    <div class="ritmos ordenar"><span id="ordenar">Ordenar</span><div role="group" aria-labelledby="ordenar">${Object.entries(ORDENES).map(([clave, [texto]]) => `<button data-a="ordenar:${clave}" aria-pressed="${clave === orden}">${texto}</button>`).join('')}</div></div>
    <div class="para-elegir clubes">${[...accion.parametros.clubId].sort(ORDENES[orden][1]).map((c) => club(c, clubElegido, d, probada)).join('')}</div>`;
}
/** El libro de pases está abierto: la pestaña lleva el punto rojo. */
export const paseAbierto = ({ pase: accion }) => Boolean(accion?.disponible);
