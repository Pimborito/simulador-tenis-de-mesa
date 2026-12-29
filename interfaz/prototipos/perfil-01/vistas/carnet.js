// Quién soy: el carnet y, en la ficha, dónde está en los rankings, lo que lleva y las decisiones grandes de la carrera.

import { nivelGeneral } from './nivel.js';
import { dejarDeJugar, recategorizarse } from './etapa.js';
import { aMano, datosAMano, limpio } from '../../comun/objetos/piezas.js';

/** Un nombre largo va más chico, para que no empuje los datos abajo de la medalla. */
const LARGO = 10;

/** El carnet de cualquiera de las dos etapas: `renglones` va debajo del nombre y `pie` es el dato grande de abajo. */
export const carnetDe = ({ quien, club, escudo, retrato, nombre, renglones, pie: [que, valor], nivel }) => `<div class="objeto carnet"><header>${escudo}<div><small>Carnet de ${quien}</small><b>${limpio(club)}</b></div></header>
  <span class="foto"><img src="${retrato}" alt="" decoding="sync"></span><div class="datos-de-quien"><h2 class="${nombre.length > LARGO ? 'largo' : ''}">${limpio(nombre)}</h2>${renglones.map((r) => `<p>${limpio(r)}</p>`).join('')}</div>
  <footer><span><small>${que}</small>${limpio(valor)}</span></footer>${nivelGeneral(nivel)}</div>`;

export const carnet = (c) => carnetDe({ ...c, renglones: [`${c.edad} años · ${c.mano}`, c.estilo], pie: ['División', c.division?.corta ?? 'Sin federar'] });

const puesto = (n, total) => `${n}° de ${total}`;

function federarse({ federarse: accion }) {
  if (!accion) return '';
  const boton = accion.disponible ? `<div class="botones">${accion.parametros.sigueEnTmt.map((o) => `<button class="tinta" data-a="federarse:${o.clave}">${o.clave === 'si' ? 'Federarme y seguir en el TMT' : 'Federarme y dejar el TMT'}</button>`).join('')}</div>` : `<p class="nota">${limpio(accion.motivo)}.</p>`;
  return `<h3>Pasar a la federación</h3>${boton}`;
}

/** Cómo le quedaría cada barba. La puede cambiar cuando quiera, desde los 18. */
export const miBarba = ({ barbas }) => (barbas.length ? `<h2>Mi barba</h2><div class="barbas">${barbas.map((b) => `<button data-a="barba:${b.clave}" aria-pressed="${b.actual}"><i><img src="${b.foto}" alt="" decoding="sync"></i><span>${limpio(b.texto)}</span></button>`).join('')}</div>` : '');

export function quienSoy(c, { confirma }) {
  const { jugados, ganados } = c.partidos;
  const rankings = [
    c.division && aMano(c.division.completa, puesto(c.posicion, c.deCuantos)), c.division && aMano('Puntos', c.puntos.toLocaleString('es-AR')),
    ...c.nacional.map((r) => aMano(`Nacional ${limpio(r.texto)}`, puesto(r.puesto, r.deCuantos))),
    c.tmt && aMano(`TMT, ${limpio(c.tmt.divisionTexto)}`, `${c.tmt.rating.toLocaleString('es-AR')} puntos`),
  ].filter(Boolean);
  return `<h2>Dónde estoy</h2>${rankings.length ? datosAMano(...rankings) : '<p class="nota">Todavía no estás en ningún ranking.</p>'}${federarse(c)}${recategorizarse(c, confirma)}
    <h2>Lo que llevo</h2>${datosAMano(aMano('Partidos jugados', jugados), aMano('Ganados', jugados ? `${ganados} (${Math.round((ganados / jugados) * 100)} %)` : ganados), aMano('Títulos nacionales', c.titulos))}${miBarba(c)}
    ${dejarDeJugar(c, confirma)}`;
}
