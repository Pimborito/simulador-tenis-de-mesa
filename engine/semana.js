// Semana: 7 días con franjas de mañana, tarde y noche (diseño aprobado el 10/12/2026).
// La plantilla semanal se arma una vez y se repite; simularSemana la ejecuta.
//
// Formato de una franja en la plantilla:
//   { tipo: 'club', intensidad: 'normal' }   (los ejercicios los elige el profe; ver engine/carrera/profe.js. Un centro
//     que arma la sesión por estilo, como Mirandela, los trae: { tipo: 'club', ejercicios: [...] })
//   { tipo: 'clase', profeId, ejercicios: [...] }   clase particular: elige el alumno (profeId null = su profe)
//   { tipo: 'fisico', ejercicios: ['fisicoFondo'], intensidad: 'normal' }
//   { tipo: 'porCuenta', ejercicios: ['canastoSaques'] }
//   { tipo: 'analisisVideo' }
//   { tipo: 'hobby', hobby: 'videojuegos' }
//   { tipo: 'escuela' | 'facultad' | 'trabajo' | 'estudiar' | 'descanso' | 'psicologo' | 'kinesiologia' | 'charlaProfe' | 'darClases' | 'libre' }

import { DIAS, FRANJAS, ACTIVIDADES } from '../data/actividades.js';
import { aplicarSesion, cierreSemanalAtributos } from './progresion.js';
import { aplicarActividad, aplicarHobby, cierreSemanalEstado } from './estado.js';
import { costoViaje } from '../data/geografia.js';
import { enSuAuto } from './economia/bienes.js';
import { sumarCansancio } from './carga.js';
import { ejerciciosDeLaSesion, ejerciciosDeLaClase, cambiarRelacion, relacionActual, claseDelMundo } from './carrera/profe.js';
import { CLASES_PARTICULARES, RELACION_PROFE } from '../data/carrera.js';
import { KINESIOLOGIA } from '../data/lesiones.js';
import { sesionDeKinesiologia } from './lesiones.js';
import { PREPARACION } from '../data/preparacion.js';
import { CAMPAMENTOS } from '../data/campamentos.js';
import { nivelGeneral } from './jugador.js';
import { calidadDelLocal, multiplicadorDeVideos } from './club/local.js';

const TIPOS_ENTRENAMIENTO = new Set(['club', 'fisico', 'porCuenta', 'clase', 'preparador', 'campamento']);

/**
 * Simula una semana completa.
 * @param {object} jugador
 * @param {object} plantilla { lunes: { manana, tarde, noche }, ... }
 * @param {object} contexto { azar, club, profe, nivelSparring, buscarProfe }
 *   profe: el de su club, que arma las sesiones; buscarProfe(id) => { profe, club } para las clases con otro profe
 * @returns {object} resumen de la semana: sesiones, omitidas (v0.67.0: las franjas de entrenamiento que no se hicieron, con su motivo:
 *   `lesion`, `sinProfe` o `edad`), cronologia (v0.69.0: solo del usuario, una fila por franja con lo que se hizo de verdad, el motivo si no
 *   fue lo que decía la plantilla y lo que consumió esa franja), ganancias, lecturaFuera (la lectura táctica que sumó con las series y el análisis de video), lesion, hobbies, sesionesHechas, sesionesDeClub, clases y
 *   consumos (lo que después cobra la economía: viajeUnidades y las franjas de cada actividad que cuesta o paga)
 */
export function simularSemana(jugador, plantilla, { azar, club = null, profe = null, nivelSparring = null, buscarProfe = null }) {
  const resumen = { sesiones: [], omitidas: [], cronologia: [], ganancias: {}, lecturaFuera: { series: 0, analisisVideo: 0 }, lesion: null, hobbies: {}, sesionesDeClub: 0, clases: 0, consumos: { viajeUnidades: 0, franjas: {} } };
  const viaje = club && jugador.zona ? enSuAuto(jugador, costoViaje(jugador.zona, club.zona)) : null;
  const usuario = !jugador.esNpc;
  let sesionesHechas = 0;
  /** Mirar tenis de mesa también suma lectura táctica: anota cuánto, aparte de las sesiones (v0.104.0). */
  const mirando = (que, hacer) => {
    const antes = jugador.atributos.lecturaTactica;
    hacer();
    resumen.lecturaFuera[que] += jugador.atributos.lecturaTactica - antes;
  };

  for (const dia of DIAS) {
    for (const franja of FRANJAS) {
      const actividad = plantilla[dia]?.[franja] ?? { tipo: 'libre' };
      const lesionado = Boolean(jugador.estado.lesion);
      // Lo que se hizo de verdad en la franja (v0.69.0): solo se anota para el usuario y no toca nada de lo que se simula.
      const antes = usuario ? fotoDeConsumos(resumen) : null;
      let hecho = actividad.tipo;
      let motivo = null;
      const anotarFranja = () => { if (usuario) resumen.cronologia.push(filaDeLaFranja({ dia, franja, hecho, hobby: actividad.hobby, motivo, antes, resumen })); };

      if (TIPOS_ENTRENAMIENTO.has(actividad.tipo)) {
        // Lesionado no se entrena: la franja pasa a descanso.
        if (lesionado) { aplicarActividad(jugador, 'descanso'); resumen.omitidas.push({ dia, franja, tipo: actividad.tipo, motivo: 'lesion' }); hecho = 'descanso'; motivo = 'lesion'; anotarFranja(); continue; }
        const sesion = armarSesion(jugador, actividad, { azar, club, profe, nivelSparring, viaje, buscarProfe, resumen, usuario });
        if (!sesion) { aplicarActividad(jugador, 'libre'); motivo = actividad.tipo === 'clase' ? 'sinProfe' : 'edad'; resumen.omitidas.push({ dia, franja, tipo: actividad.tipo, motivo }); hecho = 'libre'; anotarFranja(); continue; }
        aplicarActividad(jugador, actividad.tipo);
        const resultado = aplicarSesion(jugador, sesion, azar);
        sesionesHechas += 1;
        resumen.sesiones.push({ dia, franja, tipo: actividad.tipo, ejercicios: sesion.ejercicios, estadoDia: resultado.estadoDia.tipo, ganancias: resultado.ganancias, desde: resultado.desde, limites: resultado.limites });
        for (const [clave, g] of Object.entries(resultado.ganancias)) resumen.ganancias[clave] = (resumen.ganancias[clave] ?? 0) + g;
        if (resultado.lesion) resumen.lesion = resultado.lesion;
      } else if (actividad.tipo === 'hobby') {
        resumen.hobbies[actividad.hobby] = (resumen.hobbies[actividad.hobby] ?? 0) + 1;
        mirando('series', () => aplicarHobby(jugador, actividad.hobby, { vecesEnSemana: resumen.hobbies[actividad.hobby], franja }));
      } else if (actividad.tipo === 'kinesiologia') {
        if (jugador.edad < ACTIVIDADES.kinesiologia.edadMinima) { aplicarActividad(jugador, 'libre'); hecho = 'libre'; motivo = 'edad'; anotarFranja(); continue; }
        aplicarActividad(jugador, 'kinesiologia');
        resumen.consumos.franjas.kinesiologia = (resumen.consumos.franjas.kinesiologia ?? 0) + 1;
        if (resumen.consumos.franjas.kinesiologia <= KINESIOLOGIA.sesionesUtilesPorSemana && sesionDeKinesiologia(jugador)) resumen.kinesiologiaAcorto = (resumen.kinesiologiaAcorto ?? 0) + 1;
      } else if (actividad.tipo === 'nutricionista') {
        if (jugador.edad < PREPARACION.edadMinima) { aplicarActividad(jugador, 'libre'); hecho = 'libre'; motivo = 'edad'; anotarFranja(); continue; }
        aplicarActividad(jugador, 'nutricionista');
        resumen.consumos.franjas.nutricionista = (resumen.consumos.franjas.nutricionista ?? 0) + 1;
        jugador.estado.nutri = PREPARACION.nutricionista.semanasDeProteccion;
      } else if (actividad.tipo === 'analisisVideo') {
        aplicarActividad(jugador, 'analisisVideo');
        mirando('analisisVideo', () => aplicarAnalisisVideo(jugador, { conProfe: Boolean(profe), multiplicador: club ? multiplicadorDeVideos(club) : 1 }));
      } else {
        aplicarActividad(jugador, actividad.tipo);
        resumen.consumos.franjas[actividad.tipo] = (resumen.consumos.franjas[actividad.tipo] ?? 0) + 1;
        if (actividad.tipo === 'darClases' || actividad.tipo === 'manoEnElClub') {
          jugador.experienciaEntrenador = (jugador.experienciaEntrenador ?? 0) + 1;
        }
        if (actividad.tipo === 'charlaProfe' && usuario) cambiarRelacion(jugador, RELACION_PROFE.porCharla);
      }
      anotarFranja();
    }
  }

  if (usuario) relacionDeLaSemana(jugador, resumen);
  resumen.perdidas = cierreSemanalAtributos(jugador, sesionesHechas);
  cierreSemanalEstado(jugador);
  resumen.sesionesHechas = sesionesHechas;
  return resumen;
}

/** Los contadores de consumo antes de una franja, para saber después qué consumió ella sola. */
function fotoDeConsumos(resumen) {
  return { viajeUnidades: resumen.consumos.viajeUnidades, clases: resumen.clases, franjas: { ...resumen.consumos.franjas }, hobbies: { ...resumen.hobbies } };
}

/** Una fila de `resumen.cronologia`: lo realizado, el motivo si se reemplazó y lo que consumió la franja (solo lo que no es cero). */
function filaDeLaFranja({ dia, franja, hecho, hobby, motivo, antes, resumen }) {
  const consumo = {};
  const viajeUnidades = resumen.consumos.viajeUnidades - antes.viajeUnidades;
  if (viajeUnidades) consumo.viajeUnidades = viajeUnidades;
  if (resumen.clases - antes.clases) consumo.clases = resumen.clases - antes.clases;
  for (const [clave, veces] of Object.entries(resumen.consumos.franjas)) {
    if (veces !== (antes.franjas[clave] ?? 0)) (consumo.franjas ??= {})[clave] = veces - (antes.franjas[clave] ?? 0);
  }
  if (hecho === 'hobby' && resumen.hobbies[hobby] !== antes.hobbies[hobby]) consumo.hobby = hobby;
  return { dia, franja, tipo: hecho, ...(hecho === 'hobby' ? { hobby } : {}), motivo, consumo };
}

/**
 * La sesión de una franja de entrenamiento: en el club, los ejercicios los elige el profe (salvo que la plantilla los
 * traiga, como en Mirandela); en una clase particular, el alumno, con el profe solo para él (de su club o de otro, con
 * su viaje). null si la clase no se puede dar (el profe ya no está).
 */
function armarSesion(jugador, actividad, { azar, club, profe, nivelSparring, viaje, buscarProfe, resumen, usuario }) {
  const intensidad = actividad.intensidad ?? 'normal';
  if (actividad.tipo === 'club') {
    if (viaje) {
      sumarCansancio(jugador, viaje.cansancio);
      resumen.consumos.viajeUnidades += viaje.costo;
    }
    resumen.sesionesDeClub += 1;
    const ejercicios = actividad.ejercicios ?? ejerciciosDeLaSesion(profe, jugador, azar);
    const calidadPorCategoria = club ? calidadDelLocal(club) : null; // las mejoras del local (v0.72); los clubes del mundo no las tienen
    return { ejercicios, intensidad, profe, nivelSparring, ...(calidadPorCategoria && { calidadPorCategoria }) };
  }
  if (actividad.tipo === 'preparador') {
    if (jugador.edad < PREPARACION.edadMinima) return null;
    const { calidadExtra, sesionesUtilesPorSemana, ejerciciosPorDefecto } = PREPARACION.preparador;
    const hechas = (resumen.consumos.franjas.preparador = (resumen.consumos.franjas.preparador ?? 0) + 1);
    return { ejercicios: actividad.ejercicios ?? ejerciciosPorDefecto, intensidad, profe: null, nivelSparring: null, calidadExtra: hechas <= sesionesUtilesPorSemana ? calidadExtra : 1 };
  }
  if (actividad.tipo === 'campamento') {
    if (jugador.edad < CAMPAMENTOS.edadMinima) return null;
    const tipo = CAMPAMENTOS.tipos[actividad.campamento];
    resumen.campamento = actividad.campamento;
    resumen.consumos.franjas.campamento = (resumen.consumos.franjas.campamento ?? 0) + 1;
    sumarCansancio(jugador, CAMPAMENTOS.cansancioExtraPorSesion);
    const ejercicios = tipo.ejercicios ?? elegirEjercicios(jugador.estilo, jugador.edad, azar);
    return { ejercicios, intensidad, profe: null, nivelSparring: (nivelSparring ?? nivelGeneral(jugador)) + tipo.sparringExtra, calidadExtra: CAMPAMENTOS.calidadExtra };
  }
  if (actividad.tipo === 'clase') {
    const propio = !actividad.profeId || actividad.profeId === profe?.id;
    const deAfuera = propio ? null : buscarProfe?.(actividad.profeId);
    const profeClase = propio ? profe : deAfuera?.profe;
    if (!profeClase) return null;
    const clubClase = propio ? club : deAfuera.club;
    if (clubClase && jugador.zona) {
      const v = enSuAuto(jugador, costoViaje(jugador.zona, clubClase.zona));
      sumarCansancio(jugador, v.cansancio);
      resumen.consumos.viajeUnidades += v.costo;
    }
    resumen.clases += 1;
    if (usuario) cambiarRelacion(jugador, propio ? RELACION_PROFE.porClaseConElProfe : RELACION_PROFE.porClaseConOtroProfe);
    return { ejercicios: ejerciciosDeLaClase(actividad.ejercicios), intensidad, profe: profeClase, nivelSparring: profeClase.nivel, calidadExtra: CLASES_PARTICULARES.calidadExtra };
  }
  return { ejercicios: actividad.ejercicios, intensidad, profe: null, nivelSparring: null };
}

/**
 * La relación con el profe por cómo fue la semana: vuelve de a poco hacia la inicial; ir seguido al club suma; no ir
 * (sano y en el país) resta.
 */
function relacionDeLaSemana(jugador, resumen) {
  cambiarRelacion(jugador, (RELACION_PROFE.inicial - relacionActual(jugador)) * RELACION_PROFE.vueltaPorSemana);
  if (resumen.campamento) cambiarRelacion(jugador, CAMPAMENTOS.relacionConElProfe);
  else if (resumen.sesionesDeClub >= 2) cambiarRelacion(jugador, RELACION_PROFE.porSemanaConClub);
  else if (resumen.sesionesDeClub === 0 && !jugador.estado.lesion && !jugador.residencia) cambiarRelacion(jugador, RELACION_PROFE.porSemanaSinClub);
}

/** Análisis de video: lectura táctica. Rinde más con la edad y con el profe. */
export function aplicarAnalisisVideo(jugador, { conProfe, multiplicador = 1 }) {
  if (jugador.edad < ACTIVIDADES.analisisVideo.edadMinima) return 0;
  const a = jugador.atributos;
  const techo = jugador.techos.lecturaTactica;
  const factorEdad = Math.min(1.3, 0.6 + (jugador.edad - 14) * 0.05);
  const ganancia = 0.22 * factorEdad * (conProfe ? 1.4 : 1) * multiplicador * jugador.talento * Math.max(0, (techo - a.lecturaTactica) / 35);
  a.lecturaTactica = Math.min(techo, a.lecturaTactica + ganancia);
  return ganancia;
}

/**
 * Plantilla típica según la edad y la dedicación (cantidad de sesiones de club por semana).
 * La usan los jugadores del mundo y sirve de punto de partida para el jugador. Las sesiones del club no traen
 * ejercicios: los elige el profe. clase: una clase particular por semana con su profe, con ejercicios de su estilo.
 */
export function plantillaTipica({ edad, dedicacion = 3, estilo = 'allround', hobby = 'series', clase = false, turnos = null, azar }) {
  const obligacion = edad < 18 ? 'escuela' : edad < 23 ? 'facultad' : 'trabajo';
  const plantilla = {};
  const noches = nochesDeHobby(hobby);
  for (const dia of DIAS) {
    const finde = dia === 'sabado' || dia === 'domingo';
    plantilla[dia] = {
      manana: finde ? { tipo: 'descanso' } : { tipo: obligacion },
      tarde: { tipo: 'libre' },
      noche: { tipo: 'hobby', hobby: noches[dia] },
    };
  }
  // Con `turnos` (los del club del usuario, v0.75) entrena en ellos; sin ellos, en los días de siempre, de tarde.
  const franjasDeClub = turnos
    ? turnos.slice(0, dedicacion).map(({ dia, franja }) => [dia, franja])
    : ['lunes', 'miercoles', 'viernes', 'martes', 'jueves', 'sabado'].slice(0, dedicacion).map((dia) => [dia, 'tarde']);
  for (const [dia, franja] of franjasDeClub) {
    plantilla[dia][franja] = { tipo: 'club', intensidad: 'normal' };
  }
  if (clase) {
    const dia = ['sabado', 'domingo', 'jueves'].find((d) => plantilla[d].tarde.tipo === 'libre');
    if (dia) plantilla[dia].tarde = { tipo: 'clase', profeId: null, ejercicios: claseDelMundo({ estilo, edad }, azar) };
  }
  if (dedicacion >= 4 && edad >= 13 && plantilla.sabado.manana.tipo !== 'club') plantilla.sabado.manana = { tipo: 'fisico', ejercicios: [azar.elegir(['fisicoVelocidad', 'fisicoFondo'])] };
  if (edad >= 15 && dedicacion >= 4 && plantilla.domingo.tarde.tipo !== 'club') plantilla.domingo.tarde = { tipo: 'analisisVideo' };
  return plantilla;
}

// Las noches de la semana tipo: el hobby favorito tres noches (más, rinde cada vez menos y las redes en exceso
// estresan) y las demás repartidas entre otros; el sábado, amigos.
const NOCHES_DEL_FAVORITO = ['lunes', 'miercoles', 'viernes'];
const OTRAS_NOCHES = { martes: 'series', jueves: 'videojuegos', sabado: 'amigos', domingo: 'series' };

export function nochesDeHobby(favorito) {
  const alternativa = favorito === 'series' ? 'videojuegos' : 'series';
  return Object.fromEntries(DIAS.map((dia) => {
    if (NOCHES_DEL_FAVORITO.includes(dia)) return [dia, favorito];
    const otro = OTRAS_NOCHES[dia];
    return [dia, otro === favorito ? alternativa : otro];
  }));
}

/** Elección de ejercicios para una sesión según el estilo (la usan los centros que entrenan por estilo, como Mirandela). */
export function elegirEjercicios(estilo, edad, azar) {
  const comunes = ['multibolaDerecha', 'multibolaReves', 'saqueTerceraBola', 'recepcionVariada', 'toqueCortoFlip', 'peloteoIrregular', 'bloqueoContraAtaque', 'canastoSaques', 'trianguloDesplazamiento'];
  if (edad >= 12) comunes.push('partidoDesde8a8');
  if (estilo === 'defensor') comunes.push('corteDesdeLejos', 'corteDesdeLejos', 'corteDesdeLejos');
  return azar.mezclar(comunes).slice(0, 3);
}
