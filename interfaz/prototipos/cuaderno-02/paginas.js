// Las dos páginas del cuaderno abierto. Izquierda: la semana o la propuesta del profe. Derecha: la franja elegida, el plan del profe y la plata, o la comparación de una franja con la propuesta.
import { casilla, icono, LAMINAS, limpio } from '../cuaderno-01/dibujos.js';
import { nombreDelPlan } from '../cuaderno-01/nota.js';
import { recorteListo } from './avance/fotos.js';
import { enLaHoja, sobreLaGrilla } from './campamento.js';
import { deLaConcentracion } from './concentracion.js';
import { deLaEscuela } from './escuela.js';
import { foto } from './foto.js';
import { ejerciciosDelTurno, profeEnLaHoja } from './profe.js';
import { detalleDe, diaDe, enElCatalogo, FRANJAS, franjaDe, gastoDe, pesos } from '../cuaderno-01/semana.js';

const TITULO = new URL('./imagenes/mi-semana.webp', import.meta.url);
const DEL_CLUB = ['gestos', 3]; // la charla con el profe junto a la mesa: la del turno del club
/** La foto de una actividad, para el papel donde se elige la actividad. */
export const fotoDelEditor = (dibujo) => (recorteListo(dibujo) ? `<div class="pista">${foto(dibujo)}</div>` : foto(dibujo));
const lugar = ({ dias, elegida }) => `${diaDe(dias, elegida).nombre} · ${franjaDe(dias, elegida).nombre}`;
const flecha = (accion, texto) => `<button class="flecha" data-a="${accion}" aria-label="${texto}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5M11 5l-7 7 7 7"/></svg></button>`;

function grilla({ dias, propios, elegida, distintas, paraPoner, escudo }, encima = '') {
  const filas = dias.map((d, i) => `<div class="fila"><strong>${d.nombre.slice(0, 3).toUpperCase()}</strong>${d.franjas.map((f, k) => {
    const c = i * FRANJAS + k; const cambia = propios && distintas.has(c); const nota = f.fija ? ', fijo' : cambia ? `, cambia: vos tenés ${franjaDe(propios, c).texto}` : '';
    return `<button class="casilla ${cambia ? 'distinta' : paraPoner.has(c) ? 'para-poner' : ''}" data-a="casilla:${c}" aria-pressed="${c === elegida}" aria-label="${limpio(`${d.nombre} ${f.nombre}: ${f.texto}${nota}`)}">${casilla(f, escudo)}</button>`;
  }).join('')}</div>`).join('');
  return `<div class="columnas"><b></b>${[['amanecer', 'Mañana'], ['tarde', 'Tarde'], ['noche', 'Noche']].map(([i, t]) => `<span>${icono(i, 24)}${t}</span>`).join('')}</div><div class="grilla">${filas}${encima}</div>`;
}
export const semana = (d) => `<header>${flecha('salir', 'Volver a la habitación')}<img src="${TITULO}" alt="Mi semana"><p class="fecha">${limpio(d.inicio.fecha)}</p>${deLaConcentracion(d)}${deLaEscuela(d)}</header>${grilla(d, d.campamento ? sobreLaGrilla(d.campamento) : '')}`;
export const propuesta = (d) => `<header>${flecha('volver', 'Volver a mi semana')}<h1 class="titulo-pegado">${nombreDelPlan(d.propuesta)}</h1><p class="fecha">${d.distintas.size ? `<i class="resaltador"></i>${d.distintas.size} ${d.distintas.size === 1 ? 'cambio' : 'cambios'} contra tu semana` : 'Igual que tu semana'}</p></header>${grilla(d)}`;

function franja(d) {
  const { dias, elegida, plan } = d; const f = franjaDe(dias, elegida); const a = f.actividad; const libre = a.tipo === 'libre';
  const dibujo = a.tipo === 'club' ? DEL_CLUB : LAMINAS[a.hobby ?? a.tipo]; const costo = f.fija ? null : enElCatalogo(plan.catalogo, a)?.costo;
  const que = f.fija ? 'Horario fijo' : f.estudio === 'elegido' ? 'Solo esta semana' : f.estudio === 'automatico' ? 'Si no elegís otro horario, acá estudiás' : f.turnoDelClub ? (a.tipo === 'club' ? 'Turno del club: vas a ir' : 'Turno del club: no vas') : libre ? 'No tenés nada en este horario' : '';
  const detalle = detalleDe(plan.catalogo, a.ejercicios?.length > 1 && a.intensidad === 'normal' ? { ...a, intensidad: null } : a); // con dos ejercicios ocupa: la intensidad de siempre no se dice, y el turno al que no va ya se ve en la grilla
  return `<section class="franja"><div><h2 class="marcado">${lugar(d)}</h2><h3>${libre ? 'Libre' : limpio(f.texto)}</h3>${[a.tipo !== 'club' && f.turnoDelClub && detalle ? '' : que, detalle, costo && `Sale ${costo.texto}`].filter(Boolean).map((t) => `<p>${limpio(t)}</p>`).join('')}
    ${f.fija ? '' : f.estudio === 'elegido' ? '<button class="goldbtn" data-a="noEstudiar">Sacar</button>' : `<button class="goldbtn" data-a="editar">${libre ? 'Elegir actividad' : 'Cambiar'}</button>`}</div>${f.delProfe ? ejerciciosDelTurno(f) : dibujo ? `<figure>${foto(dibujo)}</figure>` : ''}</section>`;
}
/** Con una actividad ya elegida, falta el horario. */
function elegirHorario({ poniendo, queSePinta, plan }) {
  const x = enElCatalogo(plan.catalogo, poniendo); const dibujo = x.tipo === 'club' ? DEL_CLUB : LAMINAS[x.hobby ?? x.tipo];
  return `<section class="franja"><div><h2 class="marcado">Elegí un horario</h2><h3>${limpio(x.nombre)}</h3><p>${DONDE_PONERLO[queSePinta]}</p>${x.costo ? `<p>Sale ${limpio(x.costo.texto)}</p>` : ''}<button class="linea" data-a="dejarDePoner">Cancelar</button></div>${dibujo ? `<figure>${foto(dibujo)}</figure>` : ''}</section>`;
}
export const DONDE_PONERLO = { estudio: 'Tocá uno. Vale solo esta semana.', libres: 'Los pintados están libres.', turnos: 'Los pintados son turnos del club a los que no vas.', entrenamientos: 'Tocá el entrenamiento que quieras cambiar.', ninguno: 'No tenés horarios libres: tocá el que quieras cambiar.' };
const pie = ({ dias, plan, inicio, campamento }) => `<footer><dl><div><dt>${campamento ? 'Campamento' : 'Gasto en actividades'}</dt><dd>${campamento ? limpio(campamento.texto) : pesos(gastoDe(dias, plan.catalogo))}</dd></div><div><dt>Tengo</dt><dd>${limpio(inicio.saldo)}</dd></div></dl><button class="goldbtn avanzar" data-a="avanzar">Avanzar semana</button></footer>`;
export const resumen = (d) => (d.campamento ? enLaHoja(d, d.campamento) : (d.poniendo ? elegirHorario(d) : franja(d)) + profeEnLaHoja(d)) + pie(d);

/** La franja elegida en la propuesta, al lado de la que tiene el jugador. */
export function comparada(d) {
  const f = franjaDe(d.dias, d.elegida); const mia = franjaDe(d.propios, d.elegida); const cambia = d.distintas.has(d.elegida); const una = (titulo, x) => `<div><small>${titulo}</small><b>${limpio(x.texto)}</b><p>${limpio(detalleDe(d.plan.catalogo, x.actividad, { corto: true }))}</p></div>`;
  return `<section class="comparada ${cambia ? 'cambia' : ''}"><h2 class="marcado">${lugar(d)}</h2>${cambia ? una(d.propuesta.delCentro ? 'El centro pone' : 'El profe pone', f) + una('Vos tenés', mia) : una(f.fija ? 'Horario fijo' : 'Igual que en tu semana', f)}</section>`;
}
