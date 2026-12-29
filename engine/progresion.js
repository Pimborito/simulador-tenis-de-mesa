// Progresión: cómo suben y bajan los atributos.
// Mejora = base × talento × cercanía al techo alcanzable × edad × calidad del entrenamiento × estado del día.
// El techo alcanzable crece con la madurez (data/madurez.js): de chico solo se llega a una parte del techo.
// Los precoces maduran antes y aprenden más rápido la técnica y la táctica.
// (diseño aprobado el 10/12/2026, registro del proyecto: Diseño del juego > Motor > Progresión).

import { ATRIBUTOS, CLAVES_ATRIBUTOS } from '../data/atributos.js';
import { EJERCICIOS, INTENSIDADES } from '../data/ejercicios.js';
import { ESPECIALIDADES_PROFE, CARACTERES_PROFE } from '../data/clubes.js';
import { estadoDelDia, nivelGeneral, techoAlcanzable } from './jugador.js';
import { aceleracionPorPrecocidad, parteDeMadurez } from '../data/madurez.js';
import { LIMITES } from '../data/limites.js';
import { anotarCalidad } from './calidadDeEntrenamiento.js';
import { sumarCarga, riesgoPorPico } from './carga.js';
import { generarLesion, aplicarLesion, avanzarLesion, riesgoPorEstado } from './lesiones.js';
import { limitar, interpolar } from './util.js';

const MEJORA_BASE = 0.26;

// Facilidad para aprender según la edad, por categoría de atributo.
const CURVAS_EDAD = {
  tecnico: [[6, 0.7], [10, 0.95], [13, 1.15], [16, 1.3], [20, 1.2], [24, 0.95], [30, 0.65], [45, 0.4], [70, 0.25]],
  fisico: [[6, 0.6], [12, 0.9], [16, 1.2], [26, 1.2], [30, 0.9], [40, 0.5], [70, 0.2]],
  mental: [[6, 0.6], [12, 0.8], [18, 1.0], [25, 1.2], [60, 1.2], [80, 0.9]],
};

export function factorEdad(categoria, edad) {
  return interpolar(CURVAS_EDAD[categoria], edad);
}

/** El mismo profe, sin enseñar nada por debajo de `piso` (el equipo personal o el centro de alto rendimiento). */
export function conNivelMinimo(profe, piso) {
  const subir = (nivel) => Math.max(nivel, piso);
  const porCategoria = profe.nivelPorCategoria && Object.fromEntries(Object.entries(profe.nivelPorCategoria).map(([c, n]) => [c, subir(n)]));
  return { ...profe, nivel: subir(profe.nivel), ...(porCategoria ? { nivelPorCategoria: porCategoria } : {}) };
}

/** Calidad que aporta el profe para un atributo concreto. */
function calidadProfe(profe, clave) {
  if (!profe) return 0.8; // entrenar sin profe
  const nivel = profe.nivelPorCategoria?.[ATRIBUTOS[clave].categoria] ?? profe.nivel; // el profe del usuario enseña distinto cada cosa (v0.163)
  let calidad = 0.7 + (nivel / 100) * 0.6;
  const esp = ESPECIALIDADES_PROFE[profe.especialidad];
  const coincide = esp.categoria ? ATRIBUTOS[clave].categoria === esp.categoria : esp.atributos.includes(clave);
  if (coincide) calidad *= 1.15;
  return calidad * CARACTERES_PROFE[profe.caracter].mejora;
}

/** El sparring de mejor nivel rinde más; uno muy inferior rinde menos. */
function factorSparring(jugador, nivelSparring) {
  if (nivelSparring == null) return 1;
  return 1 + limitar((nivelSparring - nivelGeneral(jugador)) / 100, -0.25, 0.2);
}

/** Cuánto margen queda hasta el techo: cerca del techo cuesta mucho más subir. */
export function factorTecho(actual, techo) {
  const margen = Math.max(0, techo - actual);
  return Math.min(1.4, Math.pow(margen / 35, 0.85));
}

/**
 * En qué estado está un atributo frente a su límite (v0.76), sin revelar el techo: `conMargen`, `gananciaMinima` (hay margen, pero una sesión
 * típica sube menos de lo que se ve en pantalla), `limiteTemporal` (llegó a lo que su madurez deja hoy y va a poder subir más con los años) o
 * `limiteDefinitivo` (llegó al techo con la madurez completa). Es una función pura del jugador: no gasta azar.
 * La sesión típica es de un ejercicio de peso `peso`, con intensidad normal, día normal, sin profe ni mejoras del local.
 */
export function estadoDeLimite(jugador, clave, peso = 1) {
  const actual = jugador.atributos[clave];
  const techo = techoAlcanzable(jugador, clave);
  if (techo - actual <= LIMITES.margenDelLimite) {
    return parteDeMadurez(clave, jugador.edad, jugador.precocidad ?? 0) < 1 - 1e-9 ? 'limiteTemporal' : 'limiteDefinitivo';
  }
  const tipica = MEJORA_BASE * 3 * peso * jugador.talento * aceleracionPorPrecocidad(clave, jugador.precocidad) *
    factorTecho(actual, techo) * factorEdad(ATRIBUTOS[clave].categoria, jugador.edad) * INTENSIDADES.normal.mejora;
  return tipica < LIMITES.gananciaMinima ? 'gananciaMinima' : 'conMargen';
}

/**
 * Aplica una sesión de entrenamiento.
 * @param {object} jugador
 * @param {object} sesion { ejercicios: [id], intensidad: 'suave'|'normal'|'fuerte', profe, nivelSparring, calidadExtra, calidadPorCategoria }
 *   calidadExtra: multiplica la calidad del profe (en una clase particular está solo con el alumno)
 *   calidadPorCategoria: { tecnico, fisico, mental } lo que suman las mejoras del local del club (v0.72), si las hay
 * @param {object} azar
 * @returns {{ estadoDia, ganancias: object, desde: object, limites: object, cansancio: number, lesion: object|null }} `desde`: cuánto tenía en cada atributo que entrena; `limites`: el estado de cada atributo que entrena, antes de la sesión (`estadoDeLimite`)
 */
export function aplicarSesion(jugador, sesion, azar) {
  const intensidad = INTENSIDADES[sesion.intensidad ?? 'normal'];
  const dia = estadoDelDia(jugador, azar);
  const ganancias = {};
  const desde = {};
  const limites = {};
  let carga = 0;
  let lesion = null;
  const n = sesion.ejercicios.length;
  const calidades = []; // la calidad de cada ejercicio en cada atributo, sin contar cómo es el jugador ni su día

  for (const id of sesion.ejercicios) {
    const ej = EJERCICIOS[id];
    const sparring = ej.conCompanero ? factorSparring(jugador, sesion.nivelSparring) : 1;

    for (const [clave, peso] of Object.entries(ej.atributos)) {
      const actual = jugador.atributos[clave];
      const techo = techoAlcanzable(jugador, clave);
      desde[clave] ??= actual;
      limites[clave] ??= estadoDeLimite(jugador, clave, peso);
      const calidad = calidadProfe(sesion.profe, clave) * (sesion.calidadExtra ?? 1) * (sesion.calidadPorCategoria?.[ATRIBUTOS[clave].categoria] ?? 1) * sparring;
      calidades.push(calidad);
      const ganancia =
        (MEJORA_BASE / n) * 3 * peso *
        jugador.talento *
        aceleracionPorPrecocidad(clave, jugador.precocidad) *
        factorTecho(actual, techo) *
        factorEdad(ATRIBUTOS[clave].categoria, jugador.edad) *
        calidad *
        intensidad.mejora *
        dia.multiplicador;
      const nuevo = Math.max(actual, Math.min(techo, actual + ganancia));
      ganancias[clave] = (ganancias[clave] ?? 0) + (nuevo - actual);
      jugador.atributos[clave] = nuevo;
    }

    carga += (ej.carga * intensidad.carga * 1.3) / n;

    // Riesgo de lesión: carga, intensidad, cansancio acumulado, pico de carga de la semana (sobrecarga), vuelta de
    // una lesión, propensión y edad.
    const pLesion =
      0.0005 * (ej.carga / 5) * intensidad.lesion *
      (1 + jugador.estado.cansancio / 80) *
      riesgoPorPico(jugador) * riesgoPorEstado(jugador) *
      jugador.propensionLesion *
      (jugador.edad > 30 ? 1.3 : 1) / n * 3;
    if (!lesion && azar.chance(pLesion)) lesion = generarLesion(jugador, azar);
  }

  if (sesion.profe || sesion.nivelSparring != null) anotarCalidad(jugador, calidades.reduce((a, b) => a + b, 0) / calidades.length);
  const cansancio = sumarCarga(jugador, carga);
  if (lesion) aplicarLesion(jugador, lesion, azar);
  return { estadoDia: dia, ganancias, desde, limites, cansancio, lesion };
}

/**
 * Cambios de fin de semana que no dependen del entrenamiento:
 * desentrenamiento si se entrenó poco y declive físico con la edad.
 * @param {number} sesionesSemana cantidad de sesiones hechas en la semana
 * @returns {{ pocasSesiones: object, edad: object }} lo que perdió cada atributo por cada motivo (solo los que bajaron)
 */
export function cierreSemanalAtributos(jugador, sesionesSemana) {
  const falta = Math.max(0, 2 - sesionesSemana); // con menos de 2 sesiones se pierde algo
  const perdidas = { pocasSesiones: {}, edad: {} };
  for (const clave of CLAVES_ATRIBUTOS) {
    const categoria = ATRIBUTOS[clave].categoria;
    const porPocas = categoria === 'mental' ? 0 : falta * 0.06;
    let porEdad = 0;
    if (categoria === 'fisico' && jugador.edad > 29) porEdad = (jugador.edad - 29) * 0.012;
    if (categoria === 'tecnico' && jugador.edad > 38) porEdad = (jugador.edad - 38) * 0.006;
    const perdida = porPocas + porEdad;
    if (perdida === 0) continue;
    const actual = jugador.atributos[clave];
    jugador.atributos[clave] = Math.max(1, actual - perdida);
    const parte = (actual - jugador.atributos[clave]) / perdida; // menos de 1 si llegó al mínimo
    if (porPocas) perdidas.pocasSesiones[clave] = porPocas * parte;
    if (porEdad) perdidas.edad[clave] = porEdad * parte;
  }
  // Las lesiones avanzan (y, al terminar, la vuelta gradual).
  avanzarLesion(jugador);
  return perdidas;
}

/**
 * Experiencia de un partido: los ajustados mejoran la cabeza; todos suman lectura táctica y ritmo.
 * @param {boolean} ajustado si se definió en el último set o con sets muy parejos
 */
export function aplicarExperienciaPartido(jugador, { ajustado, importante, factorExtra = 1 }) {
  const f = (importante ? 1.5 : 1) * jugador.talento * factorExtra;
  const sube = (clave, cantidad) => {
    const techo = techoAlcanzable(jugador, clave);
    const actual = jugador.atributos[clave];
    jugador.atributos[clave] = Math.max(actual, Math.min(techo, actual + cantidad * factorTecho(actual, techo) * factorEdad('mental', jugador.edad)));
  };
  sube('lecturaTactica', 0.05 * f);
  if (ajustado) sube('cabeza', 0.12 * f);
  jugador.experiencia += (importante ? 2 : 1) * factorExtra;
  jugador.estado.ritmo = limitar(jugador.estado.ritmo + 6);
}
