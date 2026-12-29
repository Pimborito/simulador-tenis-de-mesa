// La Selección: en qué está, a qué torneos viaja y los selectivos que vienen.

import { SOL } from '../../comun/seleccion/emblema.js';
import { limpio } from '../../comun/objetos/piezas.js';
import { cuandoFalta, plural, sinPartir } from '../datos.js';

const mayuscula = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1);
const escrito = (texto) => limpio(sinPartir(texto));
/** La hojita del calendario: semana y mes. */
const hojita = ({ semana, texto }) => `<span class="hojita-de-semana"><i>Sem</i><b>${semana}</b><i>${texto.split(' · ')[1].slice(0, 3)}</i></span>`;
const lista = (titulo, filas) => (filas.length ? `<h2 class="titulo-de-lista">${titulo}</h2>${filas.join('')}` : '');

/** Lo más importante de hoy, sobre la bandera. */
function portada(p, { confirma }) {
  const noIr = !p.puedeAvisar ? '' : p.noVa ? `<p class="por-que-no">Avisaste que no vas.</p><button class="suave" data-a="noVoy:${p.clave}:no">Al final voy</button>`
    : confirma === `noVoy-${p.clave}` ? `<p class="por-que-no"><b>¿Avisás que no vas?</b> ${p.siNoVa}</p><div class="dos"><button class="suave" data-a="confirmar">Mejor voy</button><button class="fuerte" data-a="noVoy:${p.clave}:si">No voy</button></div>` : `<button class="suave" data-a="confirmar:noVoy-${p.clave}">Avisar que no voy</button>`;
  return `<section class="tarjeta-del-celular bandera ${p.adentro ? 'adentro' : ''}"><i class="sol">${SOL}</i>${p.antes ? `<small>${p.antes}</small>` : ''}<h2>${escrito(p.titulo)}</h2><p>${escrito(p.texto)}</p>${noIr}</section>`;
}

const lugar = (s) => `<div class="tarjeta-del-celular renglon-de-seleccion"><b class="categoria">${escrito(s.categoria.nombre)}</b><span><b>Selección ${s.anio}</b></span><em class="${s.titular ? 'si' : ''}">${s.titular ? 'Titular' : 'Suplente'}</em></div>`;

const VIAJES = { va: ['Viajás', 'si'], suplente: ['Suplente', ''], lesionado: ['Lesión', 'ojo'], candidato: ['A definir', ''] };
const DETALLE = { va: '', suplente: 'Viajás si falta un titular.', lesionado: 'Te esperan si te recuperás.', candidato: 'Van los mejor ubicados.' };
function viaje(t) {
  const [estado, clase] = VIAJES[t.estado];
  return `<div class="tarjeta-del-celular renglon-de-seleccion">${hojita(t.cuando)}<span><b>${escrito(t.nombre)}</b><small>${`${escrito(t.categoria.nombre)} · ${cuandoFalta(t.faltan)}`}</small>${DETALLE[t.estado] ? `<small>${DETALLE[t.estado]}</small>` : ''}</span><em class="${clase}">${estado}</em></div>`;
}

/** Los lugares del selectivo: los que entran por ranking, con el suyo marcado, y los que elige el cuerpo técnico. */
function lugares({ puesto, estado, porRanking, convocados }) {
  const suyo = estado === 'elegido' ? porRanking + 1 : puesto;
  return `<ol class="lugares" aria-hidden="true">${Array.from({ length: convocados }, (_, i) => `<li class="${i < porRanking ? 'por-ranking' : 'elegido'} ${i + 1 === suyo && (i < porRanking || estado === 'elegido') ? 'vos' : ''}">${i + 1 === suyo && (i < porRanking || estado === 'elegido') ? 'Vos' : i < porRanking ? `${i + 1}º` : '★'}</li>`).join('')}</ol>`;
}
const ESTADOS = { paseDirecto: ['Pase directo', 'si'], reserva: ['Reserva', ''], afuera: ['Afuera', ''] };
function comoViene(s) {
  if (s.estado === 'porRanking') return `Entraste por ranking: ${s.puesto}º.`;
  if (s.estado === 'elegido') return 'Te eligió el cuerpo técnico.';
  if (s.estado === 'paseDirecto') return 'Entrás directo a la Selección por tu medalla: no lo jugás.';
  if (s.estado === 'reserva') return `Sos el ${s.lugar}º en la espera: si alguno no puede ir, te llaman.`;
  if (s.puesto === null) return s.estado === 'afuera' ? 'No tenías puesto en el Ranking Nacional.' : 'Todavía no tenés puesto en el Ranking Nacional.';
  const faltan = s.puesto - s.porRanking;
  if (s.estado === 'afuera') return `Estabas ${s.puesto}º. Por ranking se entró hasta el ${s.corte}º.`;
  return faltan <= 0 ? `Vas ${s.puesto}º: hoy entrás por ranking.` : `Vas ${s.puesto}º: te ${faltan === 1 ? 'falta' : 'faltan'} ${plural(faltan, 'puesto', 'puestos')} para entrar por ranking.`;
}
function selectivo(s, convocado) {
  const [estado, clase] = ESTADOS[s.estado] ?? (s.estado === 'abierta' ? [] : [convocado, 'si']);
  return `<section class="tarjeta-del-celular selectivo"><header>${hojita(s.cuando)}<span><b>Selectivo ${escrito(s.categoria.nombre)}</b><small>${s.estado === 'abierta' ? `La lista cierra ${cuandoFalta(s.cierra)}` : mayuscula(cuandoFalta(s.faltan))}</small></span>${estado ? `<em class="${clase}">${estado}</em>` : ''}</header>${s.estado === 'paseDirecto' ? '' : lugares(s)}<p>${comoViene(s)}</p></section>`;
}

/** La concentración va arriba; debajo, lo de siempre, solo si también pide contestar algo. */
const portadas = ({ concentracion, portada: otra }, estado) => (concentracion ? `${portada(concentracion, estado)}${otra.clave ? portada(otra, estado) : ''}` : portada(otra, estado));
export const seleccion = ({ seleccion: x }, estado) => `${portadas(x, estado)}${lista('Tus lugares', x.selecciones.map(lugar))}${lista('Torneos', x.torneos.map(viaje))}${lista('Selectivos', x.selectivos.map((s) => selectivo(s, x.convocado)))}
  ${x.selectivos.length ? `<p class="al-pie">Los primeros ${x.lugares.porRanking} entran por ranking y a los ★ los elige el cuerpo técnico.</p>` : ''}`;
