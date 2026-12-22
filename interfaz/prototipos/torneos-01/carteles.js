// Qué afiche lleva cada torneo: su imagen, su letra (la clase, en estilos/afiches.css) y cómo se reparte el nombre. Funciones puras.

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
function imagenDe({ clase: clases, variantes }, clave = '') {
  const [clase] = clases.split(' ');
  if (!variantes) return `imagenes/afiche-${clase}.webp`;
  return `imagenes/afiche-${clase}-${Number(clave.replace(/\D/g, '')) % variantes + 1}.webp`;
}

/** El nombre de un torneo jugado trae pegados la fecha, la sede y la categoría, que se muestran aparte. */
export const nombreSolo = (nombre) => nombre.replace(/ - .*$/, '').replace(/, (Sub-|Mayores|Todo Competidor).*$/, '').replace(/ \d+\/\d+\/\d{4}/, '').replace(/ \d{4}\b/, '').replace(/ \((sede [^)]*|FATM)\)/, '');

/** Para quién fue un torneo jugado: lo que el nombre trae pegado al final, que está mejor escrito que la categoría suelta. */
export const categoriaDe = ({ nombre, categoria }) => nombre.match(/ - (.*)$/)?.[1] ?? nombre.match(/, ((?:Sub-|Mayores|Todo Competidor).*)$/)?.[1] ?? categoria;

/** Lo que el nombre dice además del título: la sede de un TMT, o para quiénes es. */
function bajadaDe({ tipo, nombre, dia, serie }, cartel) {
  if (serie) return `contra ${serie.rival}`;
  if (tipo === 'equipo') return dia;
  const solo = nombreSolo(nombre);
  if (tipo === 'tmt') return solo.replace(/^Torneo TMT en /, '');
  const resto = solo.replace(cartel.antes ?? '', '').replace(cartel.titulo, '').replace(/[()]/g, '').trim();
  return resto.replace(/\bTC\b/, 'Todo Competidor').replace('Interescuelas', '');
}

/** El afiche de un torneo, de la semana o ya jugado. */
export function cartelDe(torneo) {
  const cartel = cartelDeTipo(torneo) ?? { ...COMUN, antes: '', titulo: nombreSolo(torneo.nombre) };
  return { clase: cartel.clase, imagen: imagenDe(cartel, torneo.clave ?? nombreSolo(torneo.nombre).length.toString()), antes: torneo.serie ? '' : cartel.antes ?? '', titulo: cartel.titulo, bajada: bajadaDe(torneo, cartel), cuando: torneo.tipo === 'equipo' ? 'Esta semana' : torneo.dia ?? `Semana ${torneo.semana}` };
}
