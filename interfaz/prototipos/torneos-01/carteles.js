// Qué afiche lleva cada torneo: su imagen, su letra (la clase, en estilos/afiches.css) y cómo se reparte el nombre. Funciones puras.

/** `nombre` reconoce a los que la API da con otro tipo, como los ya jugados, que llegan todos como "abierto". */
const CARTELES = [
  { clase: 'tmt', tipos: ['tmt'], nombre: /^Torneo TMT/, antes: 'Torneo', titulo: 'TMT', variantes: 3 },
  { clase: 'super-serie', tipos: ['superSerie', 'superSerieTC', 'superSerieMenores', 'superSerieMaxi'], nombre: /^Súper Serie/, titulo: 'Súper Serie' },
  { clase: 'grand-slam', tipos: ['grandSlam'], nombre: /^Grand Slam/, titulo: 'Grand Slam' },
  { clase: 'grand-prix', tipos: ['grandPrix'], nombre: /Grand Prix/, titulo: 'Grand Prix' },
  { clase: 'challenger', tipos: ['challenger'], nombre: /Challenger/, titulo: 'Challenger' },
  { clase: 'regional', tipos: ['regionalAbierto'], nombre: /Regional/, titulo: 'Regional', despues: 'Abierto' },
  { clase: 'republica', tipos: ['abiertoRepublica'], nombre: /República/, antes: 'Abierto de la', titulo: 'República' },
  { clase: 'republica', tipos: ['campeonatoArgentino', 'argentino'], nombre: /Argentino/, antes: 'Campeonato', titulo: 'Argentino' },
  { clase: 'interescuelas', tipos: ['interescuelas'], nombre: /Interescuelas/, titulo: 'Inter\u00adescuelas' },
  { clase: 'equipos', tipos: ['equipo', 'liga', 'copa', 'ligaSerie', 'copaSerie', 'ligaEuropa'], nombre: /^(Liga|Copa)/, antes: 'Jugás con', titulo: 'Tu equipo' },
];
const COMUN = CARTELES.find((c) => c.clase === 'republica');
const TIPOS_DE_AFUERA = ['wtt', 'continental', 'selectivo', 'afuera'];

const cartelDeTipo = ({ tipo, nombre = '' }) => CARTELES.find((c) => c.tipos.includes(tipo)) ?? CARTELES.find((c) => c.nombre.test(nombre));

/** Los TMT de una misma semana salen con colores distintos: sus claves son números seguidos. */
function imagenDe({ clase, variantes }, clave = '') {
  if (!variantes) return `imagenes/afiche-${clase}.webp`;
  return `imagenes/afiche-${clase}-${Number(clave.replace(/\D/g, '')) % variantes + 1}.webp`;
}

/** La imagen sola, para cuando el torneo es un renglón. */
export function imagenDelTorneo(torneo) {
  if (TIPOS_DE_AFUERA.includes(torneo.tipo)) return 'imagenes/de-afuera.webp';
  return imagenDe(cartelDeTipo(torneo) ?? COMUN, torneo.clave);
}

/** Lo que el nombre dice además del título: la sede de un TMT, o para quiénes es. */
function bajadaDe({ tipo, nombre, dia }, cartel) {
  if (tipo === 'tmt') return nombre.replace(/^Torneo TMT en /, '');
  if (tipo === 'equipo') return dia;
  if (cartel.despues) return cartel.despues;
  const resto = nombre.replace(cartel.antes ?? '', '').replace(cartel.titulo, '').replace('(FATM)', '').replace(/[()]/g, '').trim();
  return resto === cartel.titulo ? '' : resto.replace(/\bTC\b/, 'Todo Competidor').replace('Interescuelas', '');
}

/** El afiche entero de un torneo de la semana. */
export function cartelDe(torneo) {
  const cartel = cartelDeTipo(torneo) ?? { ...COMUN, antes: '', titulo: torneo.nombre };
  return { clase: cartel.clase, imagen: imagenDe(cartel, torneo.clave), antes: cartel.antes ?? '', titulo: cartel.titulo, bajada: bajadaDe(torneo, cartel), cuando: torneo.equipo ? 'Esta semana' : torneo.dia };
}
