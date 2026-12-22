// De lo que contesta la API a lo que muestran las vistas. Funciones puras: no tocan la pantalla.

import { NOMBRE_DEL_CLUB } from '../comun/escudo.js';

const NOMBRES_A_LA_VISTA = [['TMR Berazategui', NOMBRE_DEL_CLUB.tmr]];
/** El club del usuario se muestra con el nombre de la interfaz, también cuando es sede de un torneo. */
export const conAlias = (texto) => NOMBRES_A_LA_VISTA.reduce((t, [motor, vista]) => t.replaceAll(motor, vista), texto ?? '');

const AFICHES = {
  tmt: 'tmt', interescuelas: 'interescuelas', grandSlam: 'grand-slam',
  superSerie: 'super-serie', superSerieTC: 'super-serie', superSerieMenores: 'super-serie', superSerieMaxi: 'super-serie',
  liga: 'equipos', copa: 'equipos', ligaSerie: 'equipos', copaSerie: 'equipos', ligaEuropa: 'equipos', equipo: 'equipos',
  wtt: 'de-afuera', continental: 'de-afuera', selectivo: 'de-afuera', afuera: 'de-afuera',
};
/** La imagen de cada tipo de torneo. Los abiertos (Regional, Challenger, Grand Prix, República y Argentino) comparten la suya. */
export const aficheDe = (tipo) => `imagenes/${AFICHES[tipo] ?? 'abierto'}.webp`;

/** A qué altura de cada imagen está lo que hay que ver cuando se recorta (0 arriba, 100 abajo). */
const FOCO = { abierto: 88, interescuelas: 52, equipos: 62, 'de-afuera': 68, medallas: 82, 'super-serie': 34, 'grand-slam': 36 };
export const focoDe = (imagen) => FOCO[imagen.match(/([^/]+)\.webp$/)[1]] ?? 50;

const POR_CATEGORIA = new Set(['superSerieMenores', 'superSerieMaxi']);
const CLAVE_DEL_EQUIPO = 'equipo';

/** Los torneos de la semana, primero los anotados y al final los que no puede jugar. Dos sedes de un mismo torneo son una sola inscripción. */
export function torneosDeLaSemana({ torneos, doblesDeEquipo }) {
  const porClave = new Map();
  for (const t of torneos) {
    const ya = porClave.get(t.clave);
    if (ya) { if (t.detalle && !ya.detalle.includes(t.detalle)) ya.detalle += ` y ${t.detalle}`; continue; }
    const sinCategoria = POR_CATEGORIA.has(t.tipo) && !t.categorias.length;
    porClave.set(t.clave, { ...t, nombre: conAlias(t.nombre), motivo: sinCategoria ? 'Por tu edad no tenés categoría en este torneo.' : null });
  }
  const lista = [...porClave.values()];
  if (doblesDeEquipo.disponible) {
    lista.push({ clave: CLAVE_DEL_EQUIPO, tipo: 'equipo', nombre: 'Series con tu equipo', dia: doblesDeEquipo.series.map((s) => s.nombre).join(' y '), detalle: '', categorias: [], inscripto: false, equipo: doblesDeEquipo });
  }
  const orden = (t) => (t.inscripto ? 0 : t.motivo ? 2 : 1);
  return lista.sort((a, b) => orden(a) - orden(b));
}

/** Cuántas categorías se pueden elegir, o 0 si el torneo no pide ninguna. */
export const maximoDeCategorias = (t) => (t.categorias.length ? t.maximo ?? (t.tipo === 'tmt' ? 2 : t.categorias.length) : 0);
/** En el TMT, sin elegir división juega en la suya. */
export const pideCategoria = (t) => t.categorias.length > 0 && t.tipo !== 'tmt';

export const eleccionDe = (t) => ({ categorias: [...(t.eleccion?.categorias ?? t.eleccion?.divisiones ?? [])], dobles: Boolean(t.dobles?.elegido) });

const ESCALONES = { segura: 4, probable: 3, dificil: 2, casiImposible: 1 };
/** La categoría con la que tiene más chances de entrar a un torneo de afuera. */
export const mejorEntrada = ({ categorias }) => [...categorias].sort((a, b) => ESCALONES[b.entrada.clave] - ESCALONES[a.entrada.clave])[0]?.entrada ?? null;
export const escalonDe = (entrada) => ESCALONES[entrada.clave];

export const lugarDe = ({ lugar }) => [lugar.ciudad, lugar.pais].filter(Boolean).join(', ') || lugar.continente;

/** El color del resultado: oro, plata, bronce o ninguno. */
export function metalDe({ resultado, serie }) {
  if (serie) return serie.ganada ? 'gano' : '';
  return { Campeón: 'oro', Campeona: 'oro', Finalista: 'plata', Semifinal: 'bronce' }[resultado] ?? '';
}

export const idDe = (t) => `${t.anio}-${t.semana}-${t.tipo}-${t.nombre}-${t.categoria}`;
export const nombreDelJugado = (t) => (t.serie ? `${conAlias(t.serie.equipo)} contra ${conAlias(t.serie.rival)}` : conAlias(/^[a-z]/.test(t.nombre) ? `${t.tipoTexto}, ${t.nombre}` : t.nombre));
export function rivalesDe(p) {
  const rivales = p.rivales ? p.rivales.map((r) => r.nombre || 'Sin datos').join(' y ') : p.rival?.nombre ?? 'Rival';
  return p.companero?.nombre ? `${rivales} (con ${p.companero.nombre})` : rivales;
}
export const enPesos = (valor) => `$ ${Math.round(valor).toLocaleString('es-AR')}`;
export const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
