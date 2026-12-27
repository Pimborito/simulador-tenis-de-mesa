// Lo que se está mirando en la laptop y lo que dice la API. No sabe cómo se ve.

import { escudoDe } from '../comun/escudo.js';
import { clubDeHoy } from '../comun/europa/equipos.js';
import { eleccionDe, jugadoALaVista, medallaDe, torneosDeLaSemana } from './datos.js';
import { enviar, ver } from './servicio.js';

const TORNEOS_POR_PAGINA = 20;
const TODOS_LOS_QUE_DA_LA_API = 200;
const CANDIDATOS_DE_ENTRADA = 5;

export const s = {
  pestana: 'semana', enDetalle: false, elegido: {}, // qué se mira en cada sección
  borrador: null, // la ficha de inscripción que se está completando
  recien: false, // el sello cae solo la primera vez que se dibuja
  candidatosALaVista: CANDIDATOS_DE_ENTRADA, filtroDeTipo: '', cuantosJugados: TORNEOS_POR_PAGINA,
  ranking: { cual: 'federacion', sexo: null, division: null, categoria: 'mayores', deCarrera: null, mundo: null, carrera: null, suyo: null }, clubes: null, falta: null, confirmaFalta: false,
  viene: null, europa: null, torneos: [], saldo: 0, saldoTexto: '', fecha: '', escudo: '', jugador: '', afuera: null, plan: null, pareja: null, jugados: null, tiposJugados: [], conMedalla: [], resumenDeSiempre: null, // lo que dice la API
};
/** La laptop recién abierta. */
export function empezar() { Object.assign(s, { pestana: 'semana', enDetalle: false, elegido: {}, borrador: null, recien: false, candidatosALaVista: CANDIDATOS_DE_ENTRADA, filtroDeTipo: '', cuantosJugados: TORNEOS_POR_PAGINA, confirmaFalta: false, ranking: { cual: 'federacion', sexo: null, division: null, categoria: 'mayores', deCarrera: null } }); }

/** El ranking que se está mirando, con hasta 100 puestos. Sin elegir, el de la división y la rama del jugador. */
export async function leerRanking() {
  const { sexo, division, categoria } = s.ranking;
  const { deCarrera } = s.ranking;
  const [{ datos: mundo }, { datos: carrera }, { datos: { nacional, tmt } }] = await Promise.all([enviar('ver', { pantalla: 'mundo', cuantos: 100, categoria, ...(sexo && { sexo }), ...(division && { division }) }), enviar('ver', { pantalla: 'carreraDeCampeones', ...(deCarrera && { tabla: deCarrera }) }), enviar('ver', { pantalla: 'ranking' })]);
  Object.assign(s.ranking, { mundo, carrera, suyo: { nacional, tmt }, deCarrera: carrera.tabla.clave, sexo: mundo.rankingDeLaFederacion.sexo, division: mundo.rankingDeLaFederacion.division });
}
/** La misma categoría de la Carrera en la otra rama; la que no tiene par (Honor, Mayores damas) va a la primera. */
export function cambiarDeRama(rama) { const { carrera: { tablas }, deCarrera } = s.ranking; const suyas = tablas.filter((t) => t.rama.clave === rama); s.ranking.deCarrera = (suyas.find((t) => t.clave.split('-')[0] === deCarrera.split('-')[0]) ?? suyas[0]).clave; }
export async function leerClubes() { const { clubes, campeones } = await ver('mundo'); s.clubes = { activos: clubes.activos, campeones }; }

export async function leerTodo() {
  const [inscripciones, seleccion, viene, afuera, plan, pareja, inicio, { datos: todos }] = await Promise.all([ver('inscripciones'), ver('seleccion'), ver('torneosQueVienen'), ver('torneosDeAfuera'), ver('planTactico'), ver('parejaDeDobles'), ver('inicioJugador'), enviar('ver', { pantalla: 'torneosJugados', porPagina: TODOS_LOS_QUE_DA_LA_API }), leerJugados()]);
  const club = clubDeHoy(inicio); const escudo = club ? escudoDe(club.id, club.nombre, club.identidad) : '';
  Object.assign(s, {
    torneos: torneosDeLaSemana({ ...inscripciones, afuera, europa: inicio.europa, escudo }, seleccion, inicio.persona.sexo), europa: inicio.europa, falta: inscripciones.fechaDelEquipo, viene, afuera, plan, pareja, conMedalla: todos.torneos.filter(medallaDe).map(jugadoALaVista), resumenDeSiempre: todos.resumen,
    saldo: Number(inicio.saldo.replace(/[^\d-]/g, '')), saldoTexto: inicio.saldo, fecha: inicio.fecha, jugador: inicio.persona.completo, escudo,
  });
  copiarEleccion();
}
/** Las planillas de la carpeta. Con `tipo` cambia de solapa (`''`: todas). */
export async function leerJugados(tipo) {
  if (tipo !== undefined) Object.assign(s, { filtroDeTipo: tipo, cuantosJugados: TORNEOS_POR_PAGINA });
  const { datos } = await enviar('ver', { pantalla: 'torneosJugados', porPagina: s.cuantosJugados, ...(s.filtroDeTipo && { tipoDeTorneo: s.filtroDeTipo }) });
  s.jugados = { ...datos, torneos: datos.torneos.map(jugadoALaVista) }; if (!s.filtroDeTipo) s.tiposJugados = datos.resumen.porTipo.map((x) => x.tipo);
}
export function masJugados() { s.cuantosJugados += TORNEOS_POR_PAGINA; return leerJugados(); }

export const torneoElegido = () => s.torneos.find((t) => t.clave === s.elegido.semana) ?? s.torneos[0];
export function copiarEleccion() { const t = torneoElegido(); s.borrador = t && !t.equipo ? eleccionDe(t) : null; }
/** Si lo marcado en la ficha de un torneo ya anotado es distinto de lo guardado. */
export function hayCambios() {
  const t = torneoElegido(); if (!s.borrador || !t.inscripto) return false; const antes = eleccionDe(t);
  return antes.dobles !== s.borrador.dobles || antes.categorias.length !== s.borrador.categorias.length || antes.categorias.some((c) => !s.borrador.categorias.includes(c));
}
