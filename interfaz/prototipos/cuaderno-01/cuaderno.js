// El cuaderno: la semana del jugador o la propuesta del profe, con la misma grilla.

import { FRANJAS, diaDe, franjaDe, gastoDe, detalleDe, pesos } from './semana.js';
import { casilla, icono, limpio } from './dibujos.js';
import { nombreDelPlan } from './nota.js';

const estadoDeLaFranja = (f, catalogo) => {
  if (f.fija) return 'Horario fijo'; if (f.estudio) return f.estudio === 'elegido' ? 'Solo esta semana' : 'Si no elegís otro, acá estudiás';
  if (f.turnoDelClub) return f.actividad.tipo === 'club' ? 'Turno del club · Vas a ir' : 'Turno del club · No vas';
  return f.actividad.tipo === 'libre' ? 'Elegí una actividad' : detalleDe(catalogo, f.actividad);
};

/** El pie del cuaderno: la franja elegida. En la propuesta, además, qué hay hoy en esa franja. */
export function pie({ dias, propios, elegida, plan, distintas }) {
  const f = franjaDe(dias, elegida);
  const titulo = `<strong>${diaDe(dias, elegida).nombre} · ${f.nombre}</strong><b>${limpio(f.texto)}</b>`;
  const delProfe = f.delProfe ? `<button class="lo-del-profe" data-a="turno">${limpio(f.delProfe.map((e) => e.nombre).join(' · '))}</button>` : '';
  if (!propios) return `<section>${titulo}<small>${limpio(estadoDeLaFranja(f, plan.catalogo))}</small>${delProfe}</section>${f.fija ? '' : f.estudio === 'elegido' ? '<button class="goldbtn" data-a="noEstudiar">Sacar</button>' : `<button class="goldbtn" data-a="editar">${f.actividad.tipo === 'libre' ? 'Agregar' : 'Editar'}</button>`}`;
  const mia = franjaDe(propios, elegida);
  const detalle = detalleDe(plan.catalogo, f.actividad, { corto: true });
  const detalleMio = detalleDe(plan.catalogo, mia.actividad, { corto: true });
  const cambia = distintas.has(elegida);
  const propio = `<section class="comparado ${cambia ? 'cambia' : ''}"><small>${cambia ? 'Vos tenés' : f.fija ? 'Horario fijo' : 'Igual que en tu semana'}</small>${cambia ? `<b>${limpio(mia.texto)}</b>${detalleMio ? `<small>${limpio(detalleMio)}</small>` : ''}` : ''}</section>`;
  return `<section>${titulo}${detalle ? `<small>${limpio(detalle)}</small>` : ''}</section>${propio}`;
}

/**
 * @param {object} op
 * @param {Array} op.dias la semana que se muestra
 * @param {Array} [op.propios] la del jugador, si lo que se muestra es la propuesta del profe
 * @param {Set<number>} op.distintas las casillas que cambian contra la del jugador
 * @param {Set<number>} [op.paraPoner] las que se ofrecen para poner una actividad ya elegida
 * @param {{ bajoLaFecha?: string, sobreLaGrilla?: string, pie?: string, gasto?: string }} [op.escrito] lo que la pantalla suma o cambia en la hoja
 */
export function cuaderno(op) {
  const { dias, propios, elegida, plan, distintas, inicio, escudo, propuesta, paraPoner = new Set(), escrito = {} } = op;
  const filas = dias.map((d, i) => `<div class="fila"><strong>${d.nombre.slice(0, 3).toUpperCase()}</strong>${d.franjas.map((f, k) => {
    const c = i * FRANJAS + k;
    const nota = f.fija ? ', fijo' : propios ? (distintas.has(c) ? `, cambia: vos tenés ${franjaDe(propios, c).texto}` : ', igual que en tu semana') : f.turnoDelClub ? ', turno del club' : '';
    return `<button class="casilla ${distintas.has(c) ? 'distinta' : paraPoner.has(c) ? 'para-poner' : ''}" data-a="casilla:${c}" aria-pressed="${c === elegida}" aria-label="${limpio(`${d.nombre} ${f.nombre}: ${f.texto}${nota}`)}">${casilla(f, escudo)}</button>`;
  }).join('')}</div>`).join('');
  const bajada = propios ? `<span class="referencia ${distintas.size ? 'hay' : ''}">${distintas.size ? `${distintas.size} ${distintas.size === 1 ? 'cambio' : 'cambios'} contra tu semana` : 'Igual que tu semana'}</span>` : limpio(inicio.fecha);
  return `<section class="cuaderno ${propios ? 'propuesta' : ''}" aria-label="${propios ? nombreDelPlan(propuesta) : 'Mi semana'}">
    <button class="salir" data-a="${propios ? 'volver' : 'salir'}" aria-label="${propios ? 'Volver a mi semana' : 'Volver al inicio'}"></button>
    ${propios ? `<h1 class="tapa">${nombreDelPlan(propuesta)}</h1>` : '<h1 class="oculto">Mi semana</h1>'}
    <div class="hoja ${escrito.bajoLaFecha ? 'con-renglon' : ''}">
      <div class="fecha">${bajada}${escrito.bajoLaFecha ?? ''}</div>
      <div class="columnas"><b></b>${[['amanecer', 'Mañana'], ['tarde', 'Tarde'], ['noche', 'Noche']].map(([i, t]) => `<span>${icono(i, 24)}${t}</span>`).join('')}</div>
      <div class="grilla">${filas}${escrito.sobreLaGrilla ?? ''}</div>
      <div class="pie" aria-live="polite">${escrito.pie ?? pie(op)}</div>
      <div class="gasto">Gasto en actividades <strong>${escrito.gasto ?? pesos(gastoDe(dias, plan.catalogo))}</strong></div>
    </div>
  </section>`;
}
