// Los 9 atributos del entrenador (v0.162.0; números en data/atributosDeEntrenador.js). Cada uno es el nivel base (lo que jugó, su lectura,
// los cursos y la práctica: ver NIVEL_DE_ENTRENADOR) más lo suyo, en `entrenador.atributos[clave] = { inicio, ganado }`: `inicio` es cómo
// se reparte al empezar (suma cero) y `ganado`, lo que aprendió haciendo. Su nivel como profe es el promedio. No gasta azar.

import { NIVEL_DE_ENTRENADOR } from '../../data/entrenador.js';
import { ATRIBUTOS } from '../../data/atributos.js';
import { ATRIBUTOS_DE_ENTRENADOR, ARRANQUE_DE_ATRIBUTOS as A, APRENDIZAJE as P, EFECTOS_DE_ATRIBUTOS as E, CAPACITACION_CON_TEMA } from '../../data/atributosDeEntrenador.js';
import { aporteDeLaFormacion } from './cursos.js';
import { titulosDe } from '../carrera/estudioYTrabajo.js';
import { limitar } from '../util.js';

const CLAVES = Object.keys(ATRIBUTOS_DE_ENTRENADOR);

/** La parte que comparten los 9. */
export function nivelBase(entrenador) {
  const n = NIVEL_DE_ENTRENADOR;
  const aporte = aporteDeLaFormacion(entrenador.formacion);
  const nivel = n.base + entrenador.nivelComoJugador * n.porNivelComoJugador + (entrenador.lecturaTactica + aporte.lecturaTactica) * n.porLecturaTactica
    + aporte.nivelDeProfe + Math.min(n.maximoPorPractica, entrenador.practica * n.porPractica);
  return limitar(nivel, n.minimo, n.maximo);
}

/** Cómo se reparten al empezar, según su vida de jugador (o el pasado, si arrancó de ayudante). */
export function arrancarAtributos(usuario, entrenador) {
  const media = (claves) => claves.reduce((s, k) => s + usuario.atributos[k], 0) / claves.length;
  const deCategoria = (categoria) => media(Object.keys(ATRIBUTOS).filter((k) => ATRIBUTOS[k].categoria === categoria));
  const { cabeza, consistencia, lecturaTactica } = usuario.atributos;
  const partidos = usuario.historial?.partidosJugados ?? 0;
  const crudo = {
    tecnica: deCategoria('tecnico'),
    fisico: deCategoria('fisico'),
    cabeza: cabeza + (entrenador.conoceLaCabeza ?? 0) * A.cabezaPorPresion,
    lectura: lecturaTactica,
    banco: media(['cabeza', 'lecturaTactica']) + Math.min(A.bancoMaximoPorPartidos, partidos * A.bancoPorPartidos),
    planificacion: consistencia,
    trato: usuario.relacionProfe ?? 50,
    ojo: media(['lecturaTactica', 'consistencia']),
    gestion: media(['cabeza', 'consistencia']) + (titulosDe(entrenador.formacion).includes('administracion') ? A.gestionPorTitulo : 0),
  };
  for (const [clave, suma] of Object.entries(A.porPasado[entrenador.pasado?.clave] ?? {})) crudo[clave] += suma;
  const promedio = CLAVES.reduce((s, k) => s + crudo[k], 0) / CLAVES.length;
  const sesgos = CLAVES.map((k) => (crudo[k] - promedio) * A.peso);
  // Se achica todo junto (sigue sumando cero) para no apartarse de más ni salirse de la escala.
  const base = nivelBase(entrenador);
  const achique = Math.min(1,
    Math.min(A.apartaHasta, P.maximo - base) / Math.max(...sesgos, 0.001),
    Math.min(A.apartaHasta, base - P.minimo) / Math.max(-Math.min(...sesgos), 0.001));
  return Object.fromEntries(CLAVES.map((k, i) => [k, { inicio: sesgos[i] * achique, ganado: 0 }]));
}

/** Cuánto tiene hoy en un atributo. */
export function atributoDelEntrenador(entrenador, clave) {
  const { inicio = 0, ganado = 0 } = entrenador.atributos?.[clave] ?? {};
  return limitar(nivelBase(entrenador) + inicio + ganado, P.minimo, P.maximo);
}

/** El nivel general: el promedio de los 9, con los topes del nivel de un profe. */
export function nivelSegunAtributos(entrenador) {
  const promedio = CLAVES.reduce((s, k) => s + atributoDelEntrenador(entrenador, k), 0) / CLAVES.length;
  return Math.round(limitar(promedio, NIVEL_DE_ENTRENADOR.minimo, NIVEL_DE_ENTRENADOR.maximo));
}

/** Cuánto ayuda (o perjudica) un atributo de los que multiplican: de -maximo a +maximo, 0 en el centro. */
export function efectoDelAtributo(entrenador, clave) {
  return limitar((atributoDelEntrenador(entrenador, clave) - E.centro) / E.tramo, -1, 1) * E.maximo;
}

/** Lo que enseña en cada categoría de atributo de sus alumnos. */
export function nivelPorCategoria(entrenador) {
  return Object.fromEntries(Object.entries(E.categorias).map(([categoria, clave]) => [categoria, Math.round(atributoDelEntrenador(entrenador, clave))]));
}

/** Un cambio de relación según su Trato: lo bueno suma más y lo malo resta menos cuanto mejor es. */
export function conSuTrato(entrenador, delta) {
  const efecto = efectoDelAtributo(entrenador, 'trato');
  return delta * (delta > 0 ? 1 + efecto : 1 - efecto);
}

/** Sube un atributo `veces` veces: cuanto más alto está, menos. */
export function aprender(entrenador, clave, veces = 1) {
  const suyo = entrenador.atributos?.[clave];
  if (!suyo || veces <= 0) return;
  const carrera = Math.max(1, ...titulosDe(entrenador.formacion).map((t) => P.porCarrera[t]?.[clave] ?? 1));
  const falta = Math.max(0, P.maximo - atributoDelEntrenador(entrenador, clave)) / P.tramo;
  suyo.ganado += P.porVez * veces * carrera * falta;
}

/**
 * Lo que aprendió en la semana.
 * @param {object} hecho { alumnos, plan, efectivas, presencias, coucheos, seleccion, siguioAlPrincipal, pedidosAceptados, relacionConElPrincipal,
 *   club, escuelita, centro, tmt, preparador, analista, capacitacion (el tema) }
 */
export function aprenderDeLaSemana(entrenador, hecho) {
  const veces = Object.fromEntries(CLAVES.map((k) => [k, {}]));
  const sumar = (clave, fuente, n = 1) => { veces[clave][fuente] = Math.min(P.topePorSemana, (veces[clave][fuente] ?? 0) + n); };
  const alumnos = new Map(hecho.alumnos.map((a) => [a.id, a]));

  const ejercicios = [...(hecho.plan?.grupo ?? []), ...Object.values(hecho.plan?.porAlumno ?? {}).flat()];
  if (ejercicios.length && alumnos.size) { sumar('tecnica', 'sesiones'); sumar('planificacion', 'sesiones'); }
  if (ejercicios.some((e) => P.ejerciciosFisicos.includes(e))) sumar('fisico', 'sesiones');

  for (const { tipo, alumnoId, estado } of hecho.efectivas) {
    if (estado !== 'hecha') continue;
    const estresado = alumnos.get(alumnoId)?.alertaEstres ? P.alumnoEstresado : 1;
    if (tipo === 'charla') { sumar('cabeza', tipo, estresado); sumar('trato', tipo); }
    if (tipo === 'psicologo') sumar('cabeza', tipo, estresado);
    if (tipo === 'kinesiologia') sumar('fisico', tipo);
    if (tipo === 'video') sumar('lectura', tipo);
    if (tipo === 'scouting') sumar('ojo', tipo);
  }

  if (hecho.presencias) {
    sumar('banco', 'torneos', hecho.presencias);
    if ([...alumnos.values()].some((a) => a.planDelEntrenador && (a.planDelEntrenador.inicial !== 'auto' || a.planDelEntrenador.siPierde !== 'auto'))) sumar('lectura', 'planes');
  }
  sumar('banco', 'enVivo', hecho.coucheos);
  const { convocatorias, alineaciones, mirados } = hecho.seleccion;
  sumar('banco', 'seleccion', convocatorias.length + alineaciones.length);
  sumar('ojo', 'seleccion', mirados.length);
  if (hecho.siguioAlPrincipal) sumar('planificacion', 'principal');
  if (hecho.pedidosAceptados) sumar('trato', 'pedidos');
  if (hecho.relacionConElPrincipal >= P.relacionBuenaConElPrincipal) sumar('trato', 'principal', P.pesos.principal);
  if ([...alumnos.values()].some((a) => (a.alumnoDe?.semanas ?? 0) >= P.semanasConElMismo)) sumar('trato', 'alumnosDeAnios', P.pesos.alumnosDeAnios);
  if (hecho.club) sumar('gestion', 'club', P.pesos.club);
  if (hecho.escuelita) { sumar('gestion', 'escuelita', P.pesos.escuelita); sumar('ojo', 'escuelita', P.pesos.escuelita); }
  if (hecho.centro) sumar('ojo', 'centro', P.pesos.centro);
  if (hecho.preparador) sumar('fisico', 'equipo', P.pesos.equipo);
  if (hecho.analista) sumar('lectura', 'equipo', P.pesos.equipo);

  for (const clave of CLAVES) aprender(entrenador, clave, Object.values(veces[clave]).reduce((s, n) => s + n, 0));
  if (hecho.tmt) aprender(entrenador, 'gestion', P.pesos.tmt);
  if (hecho.capacitacion) aprender(entrenador, hecho.capacitacion, CAPACITACION_CON_TEMA.veces);
}
