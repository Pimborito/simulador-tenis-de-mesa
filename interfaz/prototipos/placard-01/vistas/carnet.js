// El carnet de jugador: el que cuelga en el placard y, de cerca, el frente con la foto y el dorso con los rankings.

import { estudioYTrabajo } from './estudio.js';
import { dejarDeJugar, recategorizarse } from './etapa.js';
import { aMano, datosAMano, deCerca, limpio } from '../../comun/objetos/piezas.js';

const foto = (c) => `<span class="foto"><img src="${c.retrato}" alt="" decoding="sync"></span>`;

export const carnetChico = (c) => `<span class="colgado"><span class="cinta"></span><span class="tarjeta"><span class="franja">${c.escudo}<i>Carnet</i></span>${foto(c)}<b>${limpio(c.nombre)}</b><small>${c.division?.completa ?? 'Sin federar'}</small></span></span>`;

function frente(c) {
  return `<div class="objeto carnet-grande"><header>${c.escudo}<div><small>Carnet de ${c.quien}</small><b>${limpio(c.club)}</b></div></header>
    ${foto(c)}<div class="quien"><h2>${limpio(c.nombre)}</h2><p>${c.edad} años</p><p>${c.estilo}</p><p>Mano ${c.mano.toLowerCase()}</p></div>
    <footer><span><small>División</small>${c.division?.corta ?? 'Sin federar'}</span><span><small>Nivel</small>${c.nivel}</span></footer></div>`;
}

const puesto = (n, total) => `${n}° de ${total}`;

function federarse({ federarse: accion }) {
  if (!accion) return '';
  const boton = accion.disponible ? `<div class="botones">${accion.parametros.sigueEnTmt.map((o) => `<button class="tinta" data-a="federarse:${o.clave}">${o.clave === 'si' ? 'Federarme y seguir en el TMT' : 'Federarme y dejar el TMT'}</button>`).join('')}</div>` : `<p class="nota">${limpio(accion.motivo)}.</p>`;
  return `<h3>Pasar a la federación</h3>${boton}`;
}

export function vistaDelCarnet(c, { vidaElegida, confirma }) {
  const { jugados, ganados } = c.partidos;
  const rankings = [
    c.division && aMano(c.division.completa, puesto(c.posicion, c.deCuantos)), c.division && aMano('Puntos', c.puntos.toLocaleString('es-AR')),
    ...c.nacional.map((r) => aMano(`Nacional ${limpio(r.texto)}`, puesto(r.puesto, r.deCuantos))),
    c.tmt && aMano(`TMT, ${limpio(c.tmt.divisionTexto)}`, `${c.tmt.rating.toLocaleString('es-AR')} puntos`),
  ].filter(Boolean);
  const papel = `<h2>Dónde estoy</h2>${rankings.length ? datosAMano(...rankings) : '<p class="nota">Todavía no estás en ningún ranking.</p>'}${federarse(c)}${recategorizarse(c, confirma)}
    <h2 data-parte="estudio">Estudio y trabajo</h2>${estudioYTrabajo(c.vida, vidaElegida)}
    <h2>Lo que llevo</h2>${datosAMano(aMano('Partidos jugados', jugados), aMano('Ganados', jugados ? `${ganados} (${Math.round((ganados / jugados) * 100)} %)` : ganados), aMano('Títulos nacionales', c.titulos))}
    ${dejarDeJugar(c, confirma)}`;
  return deCerca(frente(c), papel, 'dorso');
}
