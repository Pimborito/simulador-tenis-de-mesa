// Las dos páginas del cuaderno abierto. Izquierda: la semana o la propuesta del profe. Derecha: la franja elegida, el plan del profe y la plata, o la comparación de una franja con la propuesta.
import { casilla, icono, LAMINAS, lamina, limpio } from '../cuaderno-01/dibujos.js';
import { nombreDelPlan, tarjeta } from '../cuaderno-01/nota.js';
import { recorteListo } from './avance/fotos.js';
import { detalleDe, diaDe, enElCatalogo, FRANJAS, franjaDe, gastoDe, pesos } from '../cuaderno-01/semana.js';

const TITULO = new URL('./imagenes/mi-semana.webp', import.meta.url);
const DEL_CLUB = ['gestos', 3]; // la charla con el profe junto a la mesa: la del turno del club
/** El recorte, que aparece de una; mientras no está hecho, la lámina entera. */
const foto = (dibujo) => { const listo = recorteListo(dibujo); return listo ? `<img src="${listo.grande}" alt="" decoding="sync">` : lamina(dibujo); };
/** La misma, para el papel donde se elige la actividad. */
export const fotoDelEditor = (dibujo) => (recorteListo(dibujo) ? `<div class="pista">${foto(dibujo)}</div>` : lamina(dibujo));
const lugar = ({ dias, elegida }) => `${diaDe(dias, elegida).nombre} · ${franjaDe(dias, elegida).nombre}`;
const flecha = (accion, texto) => `<button class="flecha" data-a="${accion}" aria-label="${texto}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5M11 5l-7 7 7 7"/></svg></button>`;

function grilla({ dias, propios, elegida, distintas, escudo }) {
  const filas = dias.map((d, i) => `<div class="fila"><strong>${d.nombre.slice(0, 3).toUpperCase()}</strong>${d.franjas.map((f, k) => {
    const c = i * FRANJAS + k; const cambia = propios && distintas.has(c); const nota = f.fija ? ', fijo' : cambia ? `, cambia: vos tenés ${franjaDe(propios, c).texto}` : '';
    return `<button class="casilla ${cambia ? 'distinta' : ''}" data-a="casilla:${c}" aria-pressed="${c === elegida}" aria-label="${limpio(`${d.nombre} ${f.nombre}: ${f.texto}${nota}`)}">${casilla(f, escudo)}</button>`;
  }).join('')}</div>`).join('');
  return `<div class="columnas"><b></b>${[['amanecer', 'Mañana'], ['tarde', 'Tarde'], ['noche', 'Noche']].map(([i, t]) => `<span>${icono(i, 24)}${t}</span>`).join('')}</div><div class="grilla">${filas}</div>`;
}
export const semana = (d) => `<header>${flecha('salir', 'Volver a la habitación')}<img src="${TITULO}" alt="Mi semana"><p class="fecha">${limpio(d.inicio.fecha)}</p></header>${grilla(d)}`;
export const propuesta = (d) => `<header>${flecha('volver', 'Volver a mi semana')}<h1 class="titulo-pegado">${nombreDelPlan(d.propuesta)}</h1><p class="fecha">${d.distintas.size ? `<i class="resaltador"></i>${d.distintas.size} ${d.distintas.size === 1 ? 'cambio' : 'cambios'} contra tu semana` : 'Igual que tu semana'}</p></header>${grilla(d)}`;

function franja(d) {
  const { dias, elegida, plan } = d; const f = franjaDe(dias, elegida); const a = f.actividad; const libre = a.tipo === 'libre';
  const dibujo = a.tipo === 'club' ? DEL_CLUB : LAMINAS[a.hobby ?? a.tipo]; const costo = f.fija ? null : enElCatalogo(plan.catalogo, a)?.costo;
  const que = f.fija ? 'Horario fijo' : f.turnoDelClub ? (a.tipo === 'club' ? 'Turno del club: vas a ir' : 'Turno del club: no vas') : libre ? 'No tenés nada en este horario' : '';
  return `<section class="franja"><div><h2 class="marcado">${lugar(d)}</h2><h3>${libre ? 'Libre' : limpio(f.texto)}</h3>${[que, detalleDe(plan.catalogo, a), costo && `Sale ${costo.texto}`].filter(Boolean).map((t) => `<p>${limpio(t)}</p>`).join('')}
    ${f.fija ? '' : `<button class="goldbtn" data-a="editar">${libre ? 'Elegir actividad' : 'Cambiar'}</button>`}</div>${dibujo ? `<figure>${foto(dibujo)}</figure>` : ''}</section>`;
}
const pie = ({ dias, plan, inicio }) => `<footer><dl><div><dt>Gasto en actividades</dt><dd>${pesos(gastoDe(dias, plan.catalogo))}</dd></div><div><dt>Tengo</dt><dd>${limpio(inicio.saldo)}</dd></div></dl><button class="goldbtn avanzar" data-a="avanzar">Avanzar semana</button></footer>`;
export const resumen = (d) => franja(d) + tarjeta(d) + pie(d);

/** La franja elegida en la propuesta, al lado de la que tiene el jugador. */
export function comparada(d) {
  const f = franjaDe(d.dias, d.elegida); const mia = franjaDe(d.propios, d.elegida); const cambia = d.distintas.has(d.elegida); const una = (titulo, x) => `<div><small>${titulo}</small><b>${limpio(x.texto)}</b><p>${limpio(detalleDe(d.plan.catalogo, x.actividad, { corto: true }))}</p></div>`;
  return `<section class="comparada ${cambia ? 'cambia' : ''}"><h2 class="marcado">${lugar(d)}</h2>${cambia ? una(d.propuesta.delCentro ? 'El centro pone' : 'El profe pone', f) + una('Vos tenés', mia) : una(f.fija ? 'Horario fijo' : 'Igual que en tu semana', f)}</section>`;
}
