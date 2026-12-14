// La sesión de juego (v0.46): la partida con lo que se decide en la semana y los mensajes que entiende. No sabe nada de
// pantallas ni de Workers: el trabajador la corre en segundo plano y las pruebas la usan directo en Node.
// Cada respuesta es un dato simple (se copia entre el trabajador y la pantalla), nunca la partida misma.

import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { iniciarComoAyudante } from '../../engine/entrenador/etapa.js';
import { jugarSemanaEntrenador } from '../../engine/entrenador/semanaDelEntrenador.js';
import { vistaDelMarco } from '../vistas/marco.js';
import { vistaDeInicio } from '../vistas/inicio.js';
import { vistaDelPlantel } from '../vistas/plantel.js';
import { vistaDeLaFicha } from '../vistas/ficha.js';
import { vistaDeTorneos } from '../vistas/torneos.js';
import { vistaDePresencia } from '../vistas/presencia.js';
import { opcionesDePlan, planDelAlumno } from '../vistas/comun.js';
import { alumnosDelEntrenador } from '../../engine/entrenador/profeDelUsuario.js';

// Las decisiones de la semana que se alternan con un toque (la misma forma que usa jugarSemanaEntrenador).
const DECISIONES_POR_ALUMNO = ['charlas', 'psicologo', 'videos', 'kinesiologia'];
// `presencia`: las claves de las competencias a las que va. Siempre se manda explícita: sin elegir, no va a ninguna (el motor, sin
// decisión, lo deja en todas gratis, pero acá cada ida cuesta una acción y el viaje).
const decisionesVacias = () => ({ charlas: [], psicologo: [], videos: [], kinesiologia: [], aceptarPedidos: [], presencia: [], planes: {}, planGeneral: null });

/** Una partida de muestra ya en la etapa entrenador, de ayudante (para probar las pantallas sin jugar años). */
export function partidaDeMuestra(semilla = 5, semanasMas = 0) {
  const partida = crearPartida({ semilla, arranque: 'deGrande', edad: 24, estilo: 'defensor' });
  retirarse(partida);
  iniciarComoAyudante(partida, partida.ofertasPendientes.entrenador[0].clubId);
  jugarSemanaEntrenador(partida, {}); // la primera semana deja a los alumnos asignados y con sus pedidos
  for (let i = 0; i < semanasMas; i++) jugarSemanaEntrenador(partida, {}); // para ver una semana más adelante del año (?avanzar=N)
  return partida;
}

export function crearSesion(partida) {
  return { partida, decisiones: decisionesVacias(), ticker: null }; // ticker: null hasta jugar la primera semana
}

const CUANDO_DEL_PLAN = ['inicial', 'siPierde'];

/**
 * Elige el plan del time-out de un alumno (id) o de todos (id null → planGeneral). Cambia una de las dos partes ("al
 * empezar" o "si pierde") y la otra queda como estaba. Elegir para todos deja sin efecto lo elegido por alumno esta semana.
 */
function elegirPlan(s, id, cuando, plan) {
  if (!CUANDO_DEL_PLAN.includes(cuando)) throw new Error(`Parte del plan desconocida: ${cuando}`);
  if (!opcionesDePlan().some((o) => o.clave === plan)) throw new Error(`Plan desconocido: ${plan}`);
  if (id === null || id === undefined) {
    s.decisiones.planGeneral = { inicial: 'auto', siPierde: 'auto', ...s.decisiones.planGeneral, [cuando]: plan };
    s.decisiones.planes = {};
    return;
  }
  const alumno = alumnosDelEntrenador(s.partida.mundo, s.partida.entrenador).find((a) => a.id === id);
  if (!alumno) throw new Error(`No es alumno tuyo: ${id}`);
  const { inicial, siPierde } = planDelAlumno(alumno, s.decisiones);
  s.decisiones.planes[id] = { inicial, siPierde, [cuando]: plan };
}

/** Va o deja de ir a una competencia; solo va si se puede (que combine con las otras, que queden acciones y que alcance la plata). */
function alternarPresencia(s, clave) {
  const lista = s.decisiones.presencia;
  const i = lista.indexOf(clave);
  if (i >= 0) { lista.splice(i, 1); return; }
  const c = vistaDePresencia(s.partida, s.decisiones).competencias.find((x) => x.clave === clave);
  if (c && !c.vas && !c.motivoDeNo) lista.push(clave);
}

const marco = (s) => vistaDelMarco(s.partida, s.decisiones, s.ticker);

/**
 * Alterna una decisión de un alumno (una charla, el psicólogo...): la deshace si ya está y la hace solo si se puede (que
 * queden acciones y que el alumno tenga la edad). Aceptar un pedido no gasta acciones. Lo que se puede lo dice la ficha.
 */
function alternar(s, clave, id) {
  const lista = s.decisiones[clave];
  const i = lista.indexOf(id);
  if (i >= 0) { lista.splice(i, 1); return; }
  if (clave === 'aceptarPedidos') { lista.push(id); return; }
  const hacer = vistaDeLaFicha(s.partida, id, s.decisiones)?.haceres.find((h) => h.clave === clave);
  if (hacer?.disponible) lista.push(id);
}

/**
 * Atiende un mensaje de la pantalla: { tipo, ...datos } y devuelve { marco, ...respuesta }.
 *   vista { pantalla: 'inicio'|'plantel'|'ficha'|'torneos'|'presencia', id? }   los datos que dibuja esa pantalla
 *   decidir { clave, id }                                  alterna una decisión de un alumno y devuelve la ficha
 *   plan { id|null, cuando, plan }                         elige el plan del time-out de un alumno (o de todos si id es null)
 *   aceptarTodos                                           acepta todos los pedidos (o, si ya estaban todos, los deja sin aceptar) y devuelve el plantel
 *   presencia { clave }                                    va o deja de ir a una competencia de la semana y devuelve "A dónde vas"
 *   continuar                                              juega la semana con lo decidido
 */
export function atender(s, mensaje) {
  if (mensaje.tipo === 'aceptarTodos') {
    const { alumnos, todosAceptados } = vistaDelPlantel(s.partida, s.decisiones);
    const conPedido = alumnos.filter((a) => a.avisos.some((x) => x.tipo === 'pedido') || s.decisiones.aceptarPedidos.includes(a.id)).map((a) => a.id);
    s.decisiones.aceptarPedidos = todosAceptados ? s.decisiones.aceptarPedidos.filter((id) => !conPedido.includes(id)) : [...new Set([...s.decisiones.aceptarPedidos, ...conPedido])];
    return atender(s, { tipo: 'vista', pantalla: 'plantel' });
  }
  if (mensaje.tipo === 'decidir') {
    if (![...DECISIONES_POR_ALUMNO, 'aceptarPedidos'].includes(mensaje.clave)) throw new Error(`Decisión desconocida: ${mensaje.clave}`);
    alternar(s, mensaje.clave, mensaje.id);
    return atender(s, { tipo: 'vista', pantalla: 'ficha', id: mensaje.id });
  }
  if (mensaje.tipo === 'plan') {
    elegirPlan(s, mensaje.id ?? null, mensaje.cuando, mensaje.plan);
    return atender(s, mensaje.id ? { tipo: 'vista', pantalla: 'ficha', id: mensaje.id } : { tipo: 'vista', pantalla: 'plantel' });
  }
  if (mensaje.tipo === 'presencia') {
    alternarPresencia(s, mensaje.clave);
    return atender(s, { tipo: 'vista', pantalla: 'presencia' });
  }
  if (mensaje.tipo === 'continuar') {
    const resultado = jugarSemanaEntrenador(s.partida, s.decisiones);
    s.ticker = resultado.mundo.eventos.map((e) => e.detalle);
    s.decisiones = decisionesVacias();
    return atender(s, { tipo: 'vista', pantalla: 'inicio' });
  }
  if (mensaje.tipo === 'vista') {
    const { partida, decisiones } = s;
    const vistas = {
      inicio: () => vistaDeInicio(partida, decisiones),
      plantel: () => vistaDelPlantel(partida, decisiones),
      ficha: () => vistaDeLaFicha(partida, mensaje.id, decisiones),
      torneos: () => vistaDeTorneos(partida, decisiones),
      presencia: () => vistaDePresencia(partida, decisiones),
    };
    if (!vistas[mensaje.pantalla]) throw new Error(`Pantalla desconocida: ${mensaje.pantalla}`);
    return { marco: marco(s), pantalla: mensaje.pantalla, datos: vistas[mensaje.pantalla]() };
  }
  throw new Error(`Mensaje desconocido: ${mensaje.tipo}`);
}
