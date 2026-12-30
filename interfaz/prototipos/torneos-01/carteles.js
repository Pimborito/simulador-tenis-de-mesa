// Qué afiche lleva cada torneo: su imagen, su letra (la clase, en estilos/afiches.css) y cómo se reparte el nombre. Funciones puras.

import { escudoDe } from '../comun/escudo.js';
import { equipoDe } from '../comun/europa/equipos.js';
import { lugarDeAfuera } from './datos.js';
import { imagen } from './imagenes.js';

/** `nombre` reconoce a los que la API da con otro tipo, como los ya jugados, que llegan todos como "abierto". */
const CARTELES = [
  { clase: 'tmt', tipos: ['tmt'], nombre: /^Torneo TMT/, antes: 'Torneo', titulo: 'TMT', variantes: 3 },
  { clase: 'super-serie', tipos: ['superSerie', 'superSerieTC', 'superSerieMenores', 'superSerieMaxi'], nombre: /^Súper Serie/, titulo: 'Súper Serie' },
  { clase: 'grand-slam', tipos: ['grandSlam'], nombre: /^Grand Slam/, titulo: 'Grand Slam' },
  { clase: 'grand-prix', tipos: ['grandPrix'], nombre: /Grand Prix/, titulo: 'Grand Prix' },
  { clase: 'challenger', tipos: ['challenger'], nombre: /Challenger/, titulo: 'Challenger' },
  { clase: 'regional', tipos: ['regionalAbierto'], nombre: /Regional/, titulo: 'Regional' },
  { clase: 'republica', tipos: ['abiertoRepublica'], nombre: /República/, antes: 'Abierto de la', titulo: 'República' },
  { clase: 'republica', tipos: ['campeonatoArgentino', 'argentino'], nombre: /Argentino/, antes: 'Campeonato', titulo: 'Argentino' },
  { clase: 'interescuelas', tipos: ['interescuelas'], nombre: /Interescuelas/, titulo: 'Inter\u00adescuelas' },
  { clase: 'equipos', tipos: ['equipo', 'liga', 'copa', 'ligaSerie', 'copaSerie', 'ligaEuropa'], nombre: /^(Liga|Copa)/, antes: 'Jugás con', titulo: 'Tu equipo' },
  { clase: 'mundial', tipos: ['wtt'], nombre: /^WTT/, titulo: 'WTT' },
  { clase: 'mundial seleccion', tipos: ['continental', 'selectivo'], nombre: /Selectivo|Sudamericano|Panamericano/, titulo: 'Selección' },
];
const COMUN = CARTELES.find((c) => c.clase === 'republica');

const cartelDeTipo = ({ tipo, nombre = '' }) => CARTELES.find((c) => c.tipos.includes(tipo)) ?? CARTELES.find((c) => c.nombre.test(nombre));

/** Los TMT de una misma semana salen con colores distintos: sus claves son números seguidos. */
function imagenDe({ clase: clases, variantes }, clave = '', conEscudo = false) {
  const [clase] = clases.split(' ');
  if (!variantes) return imagen(`afiche-${clase}${conEscudo ? '-liso' : ''}`);
  return imagen(`afiche-${clase}-${Number(clave.replace(/\D/g, '')) % variantes + 1}`);
}

/** Lo que va debajo del título: la sede, o para quiénes es. En los de la semana la sede de un TMT viene en el nombre. */
function bajadaDe({ tipo, nombre, dia, serie, sede, fecha, afuera }, cartel) {
  const lugar = sede?.texto ?? sede;
  if (afuera) return `${nombre.replace(/^WTT /, '').replace(/ \(.*\)$/, '').replace(` ${afuera.lugar.ciudad}`, '')} en ${lugarDeAfuera(afuera)}`;
  if (serie) return `contra ${serie.rival}`;
  if (fecha) return fecha.rival ? `contra ${fecha.rival}` : fecha.fase;
  if (tipo === 'equipo') return dia;
  if (tipo === 'tmt') return lugar ?? nombre.replace(/^Torneo TMT en /, '');
  if (cartel.clase === 'regional' && lugar) return `Abierto en ${lugar}`;
  const resto = nombre.replace(cartel.antes ?? '', '').replace(cartel.titulo, '').replace('(FATM)', '').replace(/[()]/g, '').trim();
  return resto.replace(/\bTC\b/, 'Todo Competidor').replace('Interescuelas', '');
}

/** El escudo que lleva encima el afiche del equipo: el de la semana llega hecho y el de una serie en Europa sale de su nombre. */
function escudoPara({ escudo, tipo, serie }) {
  if (escudo) return escudo; if (tipo !== 'ligaEuropa') return '';
  const { id, nombre, identidad } = equipoDe(serie.equipo); return escudoDe(id, nombre, identidad);
}

/** El afiche de un torneo, de la semana o ya jugado. */
export function cartelDe(torneo) {
  const cartel = cartelDeTipo(torneo) ?? { ...COMUN, antes: '', titulo: torneo.nombre }; const escudo = escudoPara(torneo);
  const ajeno = torneo.deAlumno && cartel.clase === 'equipos'; // el del equipo de un alumno, visto por su entrenador
  const antes = torneo.serie ? '' : ajeno ? 'Jugó con' : cartel.antes ?? ''; const titulo = torneo.europa ? torneo.nombre : ajeno ? 'Su equipo' : cartel.titulo;
  return { clase: cartel.clase, imagen: imagenDe(cartel, torneo.clave ?? String(torneo.nombre.length), Boolean(escudo)), escudo, antes, titulo, bajada: bajadaDe(torneo, cartel), cuando: torneo.tipo === 'equipo' ? 'Esta semana' : torneo.dia ?? `Semana ${torneo.semana}` };
}
