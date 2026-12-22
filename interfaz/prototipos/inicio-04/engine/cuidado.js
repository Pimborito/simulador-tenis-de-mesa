// Cómo se cuida un jugador del mundo en la semana (v0.24): con estrés, cansancio o volviendo de una lesión cambia la
// semana (entrenamientos suaves, alguno menos, charla con el profe, amigos, psicólogo), elige qué torneos jugar según
// su importancia y, si se quema, se toma un parate o deja. El jugador del usuario decide él (no pasa por acá). Los
// valores están en data/estres.js.

import { CUIDADO, CALENDARIO, IMPORTANCIA_TORNEO, QUEMARSE, FACULTAD } from '../data/estres.js';
import { DIAS, FRANJAS } from '../data/actividades.js';
import { riesgoDeQuemarse, contarEstresAlto } from './estado.js';
import { nivelGeneral } from './jugador.js';

const ENTRENAMIENTOS = new Set(['club', 'fisico', 'porCuenta', 'clase']);

/**
 * La semana que va a hacer un jugador del mundo: su plantilla habitual, cambiada según cómo está. También deja
 * anotado desde qué importancia juega torneos esta semana (ver juegaTorneo).
 * @returns {object} la plantilla de esta semana (la habitual, si no hay nada que cambiar; si no, una copia cambiada)
 */
export function semanaDelJugador(jugador, plantilla) {
  const e = jugador.estado;
  e.umbralTorneos = umbralDeLaSemana(jugador);
  // Lo de casi todas las semanas: nada que cambiar, se usa la habitual tal cual.
  if (!e.parate && !e.volviendo && e.cansancio < CUIDADO.cansancioAlto && e.estres < CUIDADO.estresAlto) return plantilla;

  const semana = Object.fromEntries(DIAS.map((dia) => [dia, { ...plantilla[dia] }]));
  const franjas = (filtro) => DIAS.flatMap((dia) => FRANJAS.map((franja) => ({ dia, franja, actividad: semana[dia][franja] }))).filter(({ actividad }) => actividad && filtro(actividad));
  const cambiar = (lista, nueva) => { for (const { dia, franja } of lista) semana[dia][franja] = nueva; };
  const suavizar = () => {
    for (const { dia, franja, actividad } of franjas((a) => ENTRENAMIENTOS.has(a.tipo))) semana[dia][franja] = { ...actividad, intensidad: 'suave' };
  };
  const sacarEntrenamientos = (cuantos) => cambiar(franjas((a) => ENTRENAMIENTOS.has(a.tipo)).slice(-cuantos), { tipo: 'descanso' });

  if (e.parate) {
    // Parate: casi no entrena y no juega torneos.
    const entrenamientos = franjas((a) => ENTRENAMIENTOS.has(a.tipo));
    cambiar(entrenamientos.slice(1), { tipo: 'descanso' });
    suavizar();
    return semana;
  }

  if (e.volviendo || e.cansancio >= CUIDADO.cansancioAlto) suavizar();
  if (e.cansancio >= CUIDADO.cansancioMuyAlto) sacarEntrenamientos(1);

  if (e.estres >= CUIDADO.estresAlto) {
    const [tarde] = franjas((a) => a.tipo === 'libre');
    const [noche] = franjas((a) => a.tipo === 'hobby');
    if (tarde) semana[tarde.dia][tarde.franja] = { tipo: 'charlaProfe' };
    if (noche) semana[noche.dia][noche.franja] = { tipo: 'hobby', hobby: 'amigos' };
  }
  if (e.estres >= CUIDADO.estresMuyAlto) {
    const { edadMinima, dedicacionMinima } = CUIDADO.psicologo;
    const noches = franjas((a) => a.tipo === 'hobby' && a.hobby !== 'amigos');
    if (jugador.edad >= edadMinima && (jugador.dedicacion ?? 3) >= dedicacionMinima && noches.length) cambiar(noches.slice(0, 1), { tipo: 'psicologo' });
    sacarEntrenamientos(1);
  }
  return semana;
}

/** Desde qué importancia de torneo juega esta semana (1: todo; 99: nada). */
function umbralDeLaSemana(jugador) {
  const e = jugador.estado;
  if (e.parate) return 99;
  const supera = ({ cansancio, estres }) => e.cansancio >= cansancio || e.estres >= estres;
  if (supera(CALENDARIO.saltea2)) return 3;
  if (supera(CALENDARIO.saltea1) || e.volviendo) return 2;
  return 1;
}

/** Si un jugador juega un torneo de este tipo esta semana (el del usuario y quien no pasó por semanaDelJugador, sí). */
export function juegaTorneo(jugador, tipo) {
  const umbral = jugador.estado.umbralTorneos ?? 1;
  return (IMPORTANCIA_TORNEO[tipo] ?? 2) >= umbral;
}

/**
 * Al terminar la semana (después de los torneos): cuenta el estrés alto, el parate avanza y, con muchas semanas de
 * estrés alto, puede quemarse (casi siempre un parate; a veces deja, más los chicos y los que juegan poco).
 * @returns {'parate'|'deja'|null} lo que pasó esta semana
 */
export function revisarQuemarse(jugador, azar) {
  const e = jugador.estado;
  contarEstresAlto(jugador);
  if (e.parate) {
    e.parate.semanasRestantes -= 1;
    if (e.parate.semanasRestantes <= 0) {
      e.parate = null;
      e.estres = Math.min(e.estres, QUEMARSE.estresAlVolver);
      jugador.semanasEstresAlto = 0;
    }
    return null;
  }
  if (!azar.chance(riesgoDeQuemarse(jugador))) return null;
  const h = jugador.historial;
  h.vecesQuemado = (h.vecesQuemado ?? 0) + 1;
  const c = QUEMARSE.chanceDeja;
  const deja = c.base + (jugador.edad < 20 ? c.menorDe20 : 0) + ((jugador.dedicacion ?? 3) <= 2 ? c.dedicacionBaja : 0);
  if (azar.chance(deja)) {
    jugador.retirado = true;
    h.motivoRetiro = 'quemado';
    return 'deja';
  }
  e.parate = { semanasRestantes: azar.entero(...QUEMARSE.parate) };
  jugador.semanasEstresAlto = 0;
  return 'parate';
}

/**
 * Al arrancar la facultad (dato del usuario): muchos chicos que no tienen el nivel para seguir creciendo van menos.
 * Se llama al cumplir años.
 */
export function revisarFacultad(jugador, azar) {
  if (jugador.edad !== FACULTAD.edad || nivelGeneral(jugador) > FACULTAD.nivelMaximo) return;
  if (azar.chance(FACULTAD.chanceBajaDedicacion)) jugador.dedicacion = Math.max(1, (jugador.dedicacion ?? 3) - 1);
}
