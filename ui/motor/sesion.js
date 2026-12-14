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

// Las decisiones de la semana que se alternan con un toque (la misma forma que usa jugarSemanaEntrenador).
const DECISIONES_POR_ALUMNO = ['charlas', 'psicologo', 'videos', 'kinesiologia'];
const decisionesVacias = () => ({ charlas: [], psicologo: [], videos: [], kinesiologia: [], aceptarPedidos: [] });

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
 *   vista { pantalla: 'inicio'|'plantel'|'ficha', id? }   los datos que dibuja esa pantalla
 *   decidir { clave, id }                                  alterna una decisión de un alumno y devuelve la ficha
 *   aceptarTodos                                           acepta todos los pedidos (o, si ya estaban todos, los deja sin aceptar) y devuelve el plantel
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
    };
    if (!vistas[mensaje.pantalla]) throw new Error(`Pantalla desconocida: ${mensaje.pantalla}`);
    return { marco: marco(s), pantalla: mensaje.pantalla, datos: vistas[mensaje.pantalla]() };
  }
  throw new Error(`Mensaje desconocido: ${mensaje.tipo}`);
}
