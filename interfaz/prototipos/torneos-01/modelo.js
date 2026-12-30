// Lo que se está mirando en la laptop y lo que dice la API. No sabe cómo se ve.

import { escudoDe } from '../comun/escudo.js';
import { clubDeHoy } from '../comun/europa/equipos.js';
import { e as equipos, empezarEquipos } from './equipos/modelo.js';
import { eleccionDe, jugadoALaVista, medallaDe, torneosDeLaSemana } from './datos.js';
import { enviar, ver, verCon } from './servicio.js';

const TORNEOS_POR_PAGINA = 20;
const TODOS_LOS_QUE_DA_LA_API = 200;
const CANDIDATOS_DE_ENTRADA = 5;

/** `tablas`: cuál se mira en los rankings que tienen varias; sin elegir, la suya. Lo que dice la API queda al lado, con el nombre de cada ranking. */
const rankingDeEntrada = () => ({ cual: 'federacion', sexo: null, division: null, categoria: 'mayores', tablas: { carrera: null, nacional: null, tmt: null } });

export const s = {
  pestana: 'semana', enDetalle: false, elegido: {}, // qué se mira en cada sección
  borrador: null, // la ficha de inscripción que se está completando
  recien: false, // el sello cae solo la primera vez que se dibuja
  candidatosALaVista: CANDIDATOS_DE_ENTRADA, filtroDeTipo: '', cuantosJugados: TORNEOS_POR_PAGINA,
  ranking: rankingDeEntrada(), clubes: null, falta: null, confirmaFalta: false,
  equipos, antesDelSitio: 'semana', // el sitio de la Liga y la Copa, y desde qué sección se entró
  alumnos: [], exAlumnos: [], alumno: null, nombreDelClub: '', idsDeAlumnos: null, // solo del entrenador (entrenador/modelo.js)
  viene: null, europa: null, torneos: [], saldo: 0, saldoTexto: '', fecha: '', escudo: '', jugador: '', afuera: null, plan: null, pareja: null, jugados: null, tiposJugados: [], conMedalla: [], resumenDeSiempre: null, // lo que dice la API
};
/** La laptop recién abierta, en su primera sección. */
export function empezar(primera) { empezarEquipos(); Object.assign(s, { pestana: primera, antesDelSitio: primera, alumnos: [], exAlumnos: [], alumno: null, idsDeAlumnos: null, europa: null, enDetalle: false, elegido: {}, borrador: null, recien: false, candidatosALaVista: CANDIDATOS_DE_ENTRADA, filtroDeTipo: '', cuantosJugados: TORNEOS_POR_PAGINA, confirmaFalta: false, ranking: rankingDeEntrada() }); }

/** El ranking que se está mirando, con hasta 100 puestos. Sin elegir, el de la división y la rama del jugador. */
export async function leerRanking() {
  const { sexo, division, categoria, tablas } = s.ranking;
  const [mundo, carrera, nacional, tmt] = await Promise.all([verCon('mundo', { cuantos: 100, categoria, sexo, division }), verCon('carreraDeCampeones', { tabla: tablas.carrera }), verCon('rankingNacional', { tabla: tablas.nacional }), verCon('rankingTmt', { division: tablas.tmt })]);
  Object.assign(s.ranking, { mundo, carrera, nacional, tmt, sexo: mundo.rankingDeLaFederacion.sexo, division: mundo.rankingDeLaFederacion.division, tablas: { carrera: carrera.tabla.clave, nacional: nacional.tabla.clave, tmt: tmt.tabla.clave } });
}
/** La misma categoría en la otra rama; la que no tiene par (Honor, Mayores damas) va a la primera. */
export function cambiarDeRama(rama) {
  const { cual, tablas } = s.ranking; const suyas = s.ranking[cual].tablas.filter((t) => t.rama.clave === rama); const sinRama = (clave) => clave.replace(/-[mf]$/, '');
  tablas[cual] = (suyas.find((t) => sinRama(t.clave) === sinRama(tablas[cual])) ?? suyas[0]).clave;
}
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
