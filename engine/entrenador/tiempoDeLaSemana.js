// En qué se le va el tiempo al entrenador con lo que tiene decidido (v0.98.1): la misma cuenta que después gasta la semana (semanaDelEntrenador.js, con las
// decisiones del club en engine/club/decisiones.js y las de la Selección en seleccionTecnica.js), antes de jugarla. Es una función pura.
// Supone que la plata alcanza: lo que se saltea por falta de plata no gasta tiempo.

import { motivoDeNoPasantia, temasDeLaPasantia } from './pasantia.js';
import { ACCIONES, PRESENCIA } from '../../data/entrenador.js';
import { ENTRENADOR } from '../../data/economia.js';
import { ACTIVIDADES } from '../../data/actividades.js';
import { BECAS } from '../../data/becas.js';
import { REDES } from '../../data/redes.js';
import { accionesDeEstudioYTrabajo } from '../carrera/estudioYTrabajo.js';
import { eventosDeLaSemana } from '../mundo.js';
import { torneosDeAfueraDeLaSemana } from '../internacional/mundoExterior.js';
import { accionesDelEntrenador } from './equipoPropio.js';
import { motivoDeNoVacaciones } from './nivelDeVida.js';
import { alumnosDelEntrenador } from './profeDelUsuario.js';
import { competenciasElegidas, seCombinan } from './presencia.js';
import { candidatosDeLaSemana } from './scouting.js';
import { puedeAnotarseAlModulo } from './cursos.js';
import { clavesDelTecnico } from './seleccionTecnica.js';

/** Las decisiones de gestión del club: una acción cada elemento de la lista, o una por el cambio. Con administrador no gastan. */
const GESTION_POR_CADA_UNA = ['contratar', 'despedir', 'venderMejoras', 'renovarMejoras', 'mejorar'];
const GESTION_DE_UNA_VEZ = ['turnos', 'venderMesas', 'mesas', 'mesasDeTorneo', 'renovarMesas'];

/** `n` cosas que gastan `costo` acciones cada una. */
const veces = (n, costo) => Array(n).fill(costo);

function delClub(propio, d) {
  if (!propio || !d || d.salir) return [];
  const publicar = d.publicar ?? 0;
  if (d.administrador ?? propio.administrador) return veces(publicar, 1);
  const cambiaLaCuota = d.cuotaFactor !== undefined && Math.abs(d.cuotaFactor - propio.cuotaFactor) > 1e-9;
  return veces(publicar + (cambiaLaCuota ? 1 : 0) + GESTION_DE_UNA_VEZ.filter((clave) => d[clave]).length + GESTION_POR_CADA_UNA.reduce((s, clave) => s + (d[clave]?.length ?? 0), 0), 1);
}

function deLaSeleccion({ mundo, entrenador }, d) {
  if (!entrenador.tecnico || !d || d.dejar) return [];
  const claves = clavesDelTecnico(entrenador.tecnico);
  const deSuCategoria = (listas) => Object.keys(listas ?? {}).filter((clave) => claves.includes(clave)).length;
  const viajes = Object.keys(d.anotar ?? {});
  const deEstaSemana = viajes.length ? torneosDeAfueraDeLaSemana(mundo.anio, mundo.semana).filter((t) => viajes.includes(t.id)).length : 0;
  return [...veces(deSuCategoria(d.convocatoria) + deSuCategoria(d.alineacion) + deEstaSemana, ACCIONES.convocar.costo), ...veces(d.mirar?.length ?? 0, ACCIONES.mirarSeleccionable.costo)];
}

/** Las competencias a las que va: de dos en provincias distintas, solo la primera. */
function competencias(mundo, decision) {
  if (!decision?.length) return 0;
  return competenciasElegidas(mundo, decision).reduce((van, o) => (van.some((otra) => !seCombinan(o, otra)) ? van : [...van, o]), []).length;
}

/** Si esta semana hay un curso o una capacitación de los que pidió y lo puede hacer. */
function vaAlCurso({ mundo, entrenador, usuario }, d) {
  if (!d.curso && !d.capacitacion) return false;
  const evento = eventosDeLaSemana(mundo).find((e) => (d.curso && e.tipo === 'cursoEntrenadores') || (d.capacitacion && e.tipo === 'capacitacion'));
  return Boolean(evento) && (evento.tipo === 'capacitacion' || puedeAnotarseAlModulo(entrenador.formacion, evento, { edad: usuario.edad, practica: entrenador.practica }).ok);
}

/**
 * @returns {{ total: number, usadas: number, quedan: number, noEntran: number, detalle: Array<{ clave: string, acciones: number }> }} noEntran: las acciones que
 *   pidió de más y el motor va a saltear; detalle: en qué se van las que pidió, en el orden en que las gasta la semana (solo lo que gasta algo)
 */
export function tiempoDeLaSemana(partida, d = {}) {
  const { mundo, entrenador } = partida;
  const total = accionesDelEntrenador(partida);
  const alumnos = alumnosDelEntrenador(mundo, entrenador);
  const cuantos = (ids, edadMinima = 0) => (ids?.length ? alumnos.filter((a) => ids.includes(a.id) && a.edad >= edadMinima).length : 0);
  const afuera = Boolean(entrenador.pasantia) || Boolean(d.pasantia && !motivoDeNoPasantia(partida) && temasDeLaPasantia(d.pasantia).length);
  const conCurso = !d.vacaciones && !afuera && vaAlCurso(partida, d);

  let usadas = 0;
  const detalle = [];
  const gastar = (clave, costos) => {
    const acciones = costos.reduce((a, b) => a + b, 0);
    if (acciones) detalle.push({ clave, acciones });
    for (const costo of costos) if (usadas + costo <= total) usadas += costo;
  };
  if (d.vacaciones && !motivoDeNoVacaciones(partida)) gastar('vacaciones', [total]);
  if (!usadas && afuera) gastar('pasantia', [total]);
  if (!usadas) for (const [clave, acciones] of Object.entries(accionesDeEstudioYTrabajo(partida.usuario, partida.entrenador.rol))) gastar(clave, acciones ? [acciones] : []);
  gastar('club', delClub(partida.club, d.club));
  gastar('seleccion', deLaSeleccion(partida, d.tecnico));
  if (conCurso) gastar('curso', [total - usadas]); // se lleva todo lo que queda
  gastar('presencia', veces(alumnos.length ? competencias(mundo, d.presencia) : 0, PRESENCIA.acciones));
  gastar('charlas', veces(cuantos(d.charlas), ACCIONES.charla.costo));
  gastar('psicologo', veces(cuantos(d.psicologo), ACCIONES.psicologo.costo));
  gastar('kinesiologia', veces(cuantos(d.kinesiologia, ACTIVIDADES.kinesiologia.edadMinima), ACCIONES.kinesiologia.costo));
  gastar('publicar', veces(Math.min(d.publicar ?? 0, REDES.publicar.maximoPorSemana), ACCIONES.publicar.costo));
  gastar('videos', veces(cuantos(d.videos, ACTIVIDADES.analisisVideo.edadMinima), ACCIONES.video.costo));
  gastar('scouting', veces(d.scouting?.length ? candidatosDeLaSemana(mundo, entrenador).filter((j) => d.scouting.includes(j.id)).length : 0, ACCIONES.scouting.costo));
  gastar('giras', veces(d.giras?.length ?? 0, BECAS.acciones.gira));
  gastar('beca', veces(d.beca ? 1 : 0, BECAS.acciones.beca));
  gastar('reventa', veces(d.reventa ? 1 : 0, ENTRENADOR.reventa.acciones));
  gastar('organizarTmt', veces(d.organizarTmt && !conCurso ? 1 : 0, ENTRENADOR.tmtPropio.acciones));
  return { total, usadas, quedan: total - usadas, noEntran: detalle.reduce((s, x) => s + x.acciones, 0) - usadas, detalle };
}
