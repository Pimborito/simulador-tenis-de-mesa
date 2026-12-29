// Lesiones (v0.24): zona, gravedad, semanas afuera, vuelta gradual, recaídas y retiro forzado. Los valores están en
// data/lesiones.js. Una lesión es { zona, gravedad, semanasRestantes, recaida }; la vuelta, { zona, semanasRestantes }
// en estado.volviendo.

import { CARRERAS } from '../data/estudioYTrabajo.js';
import { efectoDelTitulo } from './carrera/estudioYTrabajo.js';
import { ZONAS_LESION, GRAVEDADES_LESION, LESIONES, KINESIOLOGIA } from '../data/lesiones.js';
import { CLAVES_ATRIBUTOS, ESTILOS } from '../data/atributos.js';
import { limitar } from './util.js';
import { PREPARACION } from '../data/preparacion.js';
import { EQUIPO_PROPIO } from '../data/equipoPropio.js';

/**
 * Una lesión nueva. Las zonas que ya se lesionó pesan más; si está volviendo de una lesión, lo más probable es que
 * recaiga en la misma zona, y la recaída suele ser algo más grave.
 */
export function generarLesion(jugador, azar) {
  const previas = jugador.historial?.lesionesPorZona ?? {};
  const volviendo = jugador.estado.volviendo;
  const recaida = Boolean(volviendo) && azar.chance(0.6);
  const zona = recaida
    ? volviendo.zona
    : azar.elegirPonderado(Object.fromEntries(Object.entries(ZONAS_LESION).map(([id, z]) => [id, z.peso + (previas[id] ?? 0) * LESIONES.pesoExtraPorLesionPrevia])));
  const chances = recaida ? LESIONES.recaida : Object.fromEntries(Object.entries(GRAVEDADES_LESION).map(([g, d]) => [g, d.chance]));
  const gravedad = azar.elegirPonderado(chances);
  return { zona, gravedad, semanasRestantes: azar.entero(...GRAVEDADES_LESION[gravedad].semanas), recaida };
}

/**
 * Aplica una lesión: historial, ánimo y estrés. Con una lesión grave, un jugador del mundo puede tener que dejar
 * (retiro forzado); al del usuario solo se le marca (terminaCarrera), porque lo decide la etapa de carrera.
 */
export function aplicarLesion(jugador, lesion, azar) {
  jugador.estado.lesion = lesion;
  jugador.estado.volviendo = null;
  const h = jugador.historial;
  h.lesiones += 1;
  h.lesionesPorZona = h.lesionesPorZona ?? {};
  h.lesionesPorZona[lesion.zona] = (h.lesionesPorZona[lesion.zona] ?? 0) + 1;
  jugador.estado.animo = limitar(jugador.estado.animo + LESIONES.animo[lesion.gravedad]);
  jugador.estado.estres = limitar(jugador.estado.estres + LESIONES.estres[lesion.gravedad]);
  if (lesion.gravedad !== 'grave') return;
  const gravesAntes = h.lesionesGraves ?? 0;
  h.lesionesGraves = gravesAntes + 1;
  if (azar && azar.chance(chanceRetiroForzado(jugador, gravesAntes))) {
    if (jugador.edad < LESIONES.retiroForzado.edadMinima) {
      lesion.semanasRestantes = Math.round(lesion.semanasRestantes * LESIONES.retiroForzado.vueltaDelChico);
      return;
    }
    lesion.terminaCarrera = true;
    if (jugador.esNpc !== false) {
      jugador.retirado = true;
      h.motivoRetiro = 'lesion';
    }
  }
}

function chanceRetiroForzado(jugador, gravesAntes) {
  const r = LESIONES.retiroForzado;
  return Math.min(r.maximo, r.base + Math.max(0, jugador.edad - r.desdeEdad) * r.porAnio + gravesAntes * r.porGraveAnterior);
}

/** Una semana más: la lesión avanza y, al terminar, empieza la vuelta gradual. */
export function avanzarLesion(jugador) {
  const e = jugador.estado;
  if (e.kine > 0) e.kine -= 1;
  if (e.nutri > 0) e.nutri -= 1;
  if (e.preparado > 0) e.preparado -= 1;
  if (e.conProfeKinesiologo > 0) e.conProfeKinesiologo -= 1;
  if (e.planificado && --e.planificado.semanas <= 0) delete e.planificado;
  acortarLaLesion(e, efectoDelTitulo(jugador.formacion, 'recuperacion', 0));
  if (e.lesion) {
    e.lesion.semanasRestantes -= 1;
    if (e.lesion.semanasRestantes <= 0) {
      const volviendo = GRAVEDADES_LESION[e.lesion.gravedad]?.volviendo ?? 1;
      e.volviendo = { zona: e.lesion.zona ?? 'otra', semanasRestantes: volviendo };
      e.lesion = null;
    }
    return;
  }
  if (e.volviendo) {
    e.volviendo.semanasRestantes -= 1;
    if (e.volviendo.semanasRestantes <= 0) e.volviendo = null;
  }
}

/**
 * Multiplicador del riesgo de lesión por cómo está: volviendo de una lesión sube, y la kinesiología (estado.kine, semanas de
 * protección que le quedan) lo baja, tanto volviendo como sano.
 */
export function riesgoPorEstado(jugador) {
  const protegido = jugador.estado.kine > 0;
  const cuidado = (jugador.estado.nutri > 0 ? PREPARACION.nutricionista.riesgoLesion : 1) // v0.54: el nutricionista también baja el riesgo
    * (jugador.estado.preparado > 0 ? EQUIPO_PROPIO.preparador.riesgoLesion : 1) // v0.99: y el preparador físico de su entrenador
    * (1 - (jugador.estado.planificado?.efecto ?? 0)) // v0.163: cómo le planifica su entrenador
    * (jugador.estado.conProfeKinesiologo > 0 ? CARRERAS.kinesiologia.efectos.riesgoDeSusAlumnos : 1) * efectoDelTitulo(jugador.formacion, 'riesgoDeLesion'); // v0.117: y su entrenador, si es kinesiólogo, o él mismo
  if (jugador.estado.volviendo) return (protegido ? KINESIOLOGIA.riesgoVolviendo : LESIONES.riesgoVolviendo) * cuidado;
  return (protegido ? KINESIOLOGIA.riesgoSana : 1) * cuidado;
}

/**
 * Una sesión de kinesiología (v0.39): protege unas semanas y, con una lesión o volviendo de una, suma progreso: al llegar a 1
 * acorta una semana, hasta un máximo y sin dejar menos de una semana. El progreso y lo acortado se guardan en la lesión (o en
 * la vuelta) y se pierden cuando termina. `progreso` y `proteccion` los suma la sala de kinesiología del club (v0.72): por cuánto
 * se multiplica el progreso de la sesión y cuántas semanas más protege.
 * @returns {boolean} si esta sesión acortó una semana
 */
export function sesionDeKinesiologia(jugador, { progreso = 1, proteccion = 0 } = {}) {
  jugador.estado.kine = KINESIOLOGIA.semanasDeProteccion + proteccion;
  return acortarLaLesion(jugador.estado, KINESIOLOGIA.progresoPorSesion * progreso);
}

/** Suma progreso a la lesión o a la vuelta, si tiene. @returns {boolean} si con esto se acortó una semana */
function acortarLaLesion(e, progreso) {
  const actual = e.lesion ?? e.volviendo;
  if (!actual || !progreso) return false;
  const maximo = e.lesion ? KINESIOLOGIA.maximoAcortado[actual.gravedad] ?? 0 : KINESIOLOGIA.maximoAcortadoVuelta;
  actual.progresoKine = (actual.progresoKine ?? 0) + progreso;
  if (actual.progresoKine < 1) return false;
  actual.progresoKine -= 1;
  if ((actual.acortadas ?? 0) >= maximo || actual.semanasRestantes <= 1) return false;
  actual.semanasRestantes -= 1;
  actual.acortadas = (actual.acortadas ?? 0) + 1;
  return true;
}

/**
 * Cuánto baja cada atributo por la lesión o la vuelta: { atributo: niveles }, más la penalidad general en 'general'.
 * Sin lesión ni vuelta, null.
 */
export function penalidadesDeLesion(jugador) {
  const { lesion, volviendo } = jugador.estado;
  const actual = lesion ?? volviendo;
  if (!actual) return null;
  const parte = lesion ? 1 : LESIONES.penalidadVolviendo;
  const zona = ZONAS_LESION[actual.zona] ?? ZONAS_LESION.otra;
  const penalidades = { general: LESIONES.penalidadGeneral * parte };
  for (const [clave, niveles] of Object.entries(zona.atributos)) penalidades[clave] = niveles * parte;
  return penalidades;
}

/** La penalidad de la lesión llevada al nivel general (para quien mira el nivel, como el capitán). */
export function penalidadDeLesionEnNivel(jugador) {
  const p = penalidadesDeLesion(jugador);
  if (!p) return 0;
  const pesos = ESTILOS[jugador.estilo]?.pesos ?? ESTILOS.allround.pesos;
  let suma = 0;
  let total = 0;
  for (const clave of CLAVES_ATRIBUTOS) {
    suma += (p[clave] ?? 0) * pesos[clave];
    total += pesos[clave];
  }
  return p.general + suma / total;
}

export function nombreDeZona(zona) {
  return ZONAS_LESION[zona]?.nombre ?? ZONAS_LESION.otra.nombre;
}
