// Semana: 7 días con franjas de mañana, tarde y noche (diseño aprobado el 10/12/2026).
// La plantilla semanal se arma una vez y se repite; simularSemana la ejecuta.
//
// Formato de una franja en la plantilla:
//   { tipo: 'club', ejercicios: ['multibolaDerecha', ...], intensidad: 'normal' }
//   { tipo: 'fisico', ejercicios: ['fisicoFondo'], intensidad: 'normal' }
//   { tipo: 'porCuenta', ejercicios: ['canastoSaques'] }
//   { tipo: 'analisisVideo' }
//   { tipo: 'hobby', hobby: 'videojuegos' }
//   { tipo: 'escuela' | 'facultad' | 'trabajo' | 'estudiar' | 'descanso' | 'psicologo' | 'charlaProfe' | 'libre' }

import { DIAS, FRANJAS, ACTIVIDADES } from '../data/actividades.js';
import { aplicarSesion, cierreSemanalAtributos } from './progresion.js';
import { aplicarActividad, aplicarHobby, cierreSemanalEstado } from './estado.js';
import { costoViaje } from '../data/geografia.js';
import { sumarCansancio } from './carga.js';

const TIPOS_ENTRENAMIENTO = new Set(['club', 'fisico', 'porCuenta']);

/**
 * Simula una semana completa.
 * @param {object} jugador
 * @param {object} plantilla { lunes: { manana, tarde, noche }, ... }
 * @param {object} contexto { azar, club, profe, nivelSparring }
 * @returns {object} resumen de la semana
 */
export function simularSemana(jugador, plantilla, { azar, club = null, profe = null, nivelSparring = null }) {
  const resumen = { sesiones: [], ganancias: {}, lesion: null, gasto: 0, hobbies: {} };
  const viaje = club && jugador.zona ? costoViaje(jugador.zona, club.zona) : null;
  let sesionesHechas = 0;

  for (const dia of DIAS) {
    for (const franja of FRANJAS) {
      const actividad = plantilla[dia]?.[franja] ?? { tipo: 'libre' };
      const lesionado = Boolean(jugador.estado.lesion);

      if (TIPOS_ENTRENAMIENTO.has(actividad.tipo)) {
        // Lesionado no se entrena: la franja pasa a descanso.
        if (lesionado) { aplicarActividad(jugador, 'descanso'); continue; }
        aplicarActividad(jugador, actividad.tipo);
        if (actividad.tipo === 'club' && viaje) {
          sumarCansancio(jugador, viaje.cansancio);
          resumen.gasto += viaje.costo;
        }
        const resultado = aplicarSesion(jugador, {
          ejercicios: actividad.ejercicios,
          intensidad: actividad.intensidad ?? 'normal',
          profe: actividad.tipo === 'club' ? profe : null,
          nivelSparring: actividad.tipo === 'club' ? nivelSparring : null,
        }, azar);
        sesionesHechas += 1;
        resumen.sesiones.push({ dia, franja, tipo: actividad.tipo, estadoDia: resultado.estadoDia.tipo, ganancias: resultado.ganancias });
        for (const [clave, g] of Object.entries(resultado.ganancias)) resumen.ganancias[clave] = (resumen.ganancias[clave] ?? 0) + g;
        if (resultado.lesion) resumen.lesion = resultado.lesion;
      } else if (actividad.tipo === 'hobby') {
        resumen.hobbies[actividad.hobby] = (resumen.hobbies[actividad.hobby] ?? 0) + 1;
        aplicarHobby(jugador, actividad.hobby, { vecesEnSemana: resumen.hobbies[actividad.hobby], franja });
      } else if (actividad.tipo === 'analisisVideo') {
        aplicarActividad(jugador, 'analisisVideo');
        aplicarAnalisisVideo(jugador, { conProfe: Boolean(profe) });
      } else {
        aplicarActividad(jugador, actividad.tipo);
        if (ACTIVIDADES[actividad.tipo].costo) resumen.gasto += ACTIVIDADES[actividad.tipo].costo * 10;
      }
    }
  }

  cierreSemanalAtributos(jugador, sesionesHechas);
  cierreSemanalEstado(jugador);
  resumen.sesionesHechas = sesionesHechas;
  return resumen;
}

/** Análisis de video: lectura táctica. Rinde más con la edad y con el profe. */
export function aplicarAnalisisVideo(jugador, { conProfe }) {
  if (jugador.edad < ACTIVIDADES.analisisVideo.edadMinima) return 0;
  const a = jugador.atributos;
  const techo = jugador.techos.lecturaTactica;
  const factorEdad = Math.min(1.3, 0.6 + (jugador.edad - 14) * 0.05);
  const ganancia = 0.22 * factorEdad * (conProfe ? 1.4 : 1) * jugador.talento * Math.max(0, (techo - a.lecturaTactica) / 35);
  a.lecturaTactica = Math.min(techo, a.lecturaTactica + ganancia);
  return ganancia;
}

/**
 * Plantilla típica según la edad y la dedicación (cantidad de sesiones de club por semana).
 * La usan los jugadores del mundo y sirve de punto de partida para el jugador.
 */
export function plantillaTipica({ edad, dedicacion = 3, estilo = 'allround', hobby = 'series', azar }) {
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
  const diasClub = ['lunes', 'miercoles', 'viernes', 'martes', 'jueves', 'sabado'].slice(0, dedicacion);
  for (const dia of diasClub) {
    plantilla[dia].tarde = { tipo: 'club', ejercicios: elegirEjercicios(estilo, edad, azar), intensidad: 'normal' };
  }
  if (dedicacion >= 4 && edad >= 13) plantilla.sabado.manana = { tipo: 'fisico', ejercicios: [azar.elegir(['fisicoVelocidad', 'fisicoFondo'])] };
  if (edad >= 15 && dedicacion >= 4) plantilla.domingo.tarde = { tipo: 'analisisVideo' };
  return plantilla;
}

// Las noches de la semana tipo: el hobby favorito tres noches (más, rinde cada vez menos y las redes en exceso
// estresan) y las demás repartidas entre otros; el sábado, amigos.
const NOCHES_DEL_FAVORITO = ['lunes', 'miercoles', 'viernes'];
const OTRAS_NOCHES = { martes: 'series', jueves: 'videojuegos', sabado: 'amigos', domingo: 'series' };

function nochesDeHobby(favorito) {
  const alternativa = favorito === 'series' ? 'videojuegos' : 'series';
  return Object.fromEntries(DIAS.map((dia) => {
    if (NOCHES_DEL_FAVORITO.includes(dia)) return [dia, favorito];
    const otro = OTRAS_NOCHES[dia];
    return [dia, otro === favorito ? alternativa : otro];
  }));
}

/** Elección de ejercicios para una sesión según el estilo (la usa la planificación automática). */
export function elegirEjercicios(estilo, edad, azar) {
  const comunes = ['multibolaDerecha', 'multibolaReves', 'saqueTerceraBola', 'recepcionVariada', 'toqueCortoFlip', 'peloteoIrregular', 'bloqueoContraAtaque', 'canastoSaques', 'trianguloDesplazamiento'];
  if (edad >= 12) comunes.push('partidoDesde8a8');
  if (estilo === 'defensor') comunes.push('corteDesdeLejos', 'corteDesdeLejos', 'corteDesdeLejos');
  return azar.mezclar(comunes).slice(0, 3);
}
