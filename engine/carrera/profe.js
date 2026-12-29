// El profe del club (v0.25): cada jugador tiene un profe fijo en su club, que arma siempre la sesión según el estilo
// que forma y su especialidad. El alumno le puede pedir un ejercicio y el profe lo suma o no según la edad, la relación,
// el puesto en el grupo y su carácter. También da clases particulares, donde el alumno elige. Valores en data/carrera.js.

import { SESION_DEL_PROFE, PEDIDOS, RELACION_PROFE, CLASES_PARTICULARES } from '../../data/carrera.js';
import { EJERCICIOS } from '../../data/ejercicios.js';
import { nivelGeneral } from '../jugador.js';
import { interpolar, limitar } from '../util.js';

// Desde esta edad entra el partido desde 8-8 en las sesiones (antes no tiene sentido).
const EDAD_PARTIDO_DESDE_8A8 = 12;

/**
 * El profe de un jugador en su club: el que tiene asignado o, si no tiene (o su profe se fue), el que menos alumnos
 * tiene del club. Lo deja anotado en jugador.profeId.
 * @param {Map<string, number>} [alumnosPorProfe] para repartir parejo; se actualiza
 */
export function profeDelJugador(club, jugador, alumnosPorProfe = null) {
  if (!club?.profes?.length) return null;
  const actual = club.profes.find((p) => p.id === jugador.profeId);
  if (actual) return actual;
  const cuantos = (p) => alumnosPorProfe?.get(p.id) ?? 0;
  // El ayudante del usuario (soloAsignados) solo tiene los alumnos que le asignan.
  const candidatos = club.profes.filter((p) => !p.soloAsignados);
  const elegido = [...(candidatos.length ? candidatos : club.profes)].sort((a, b) => cuantos(a) - cuantos(b))[0];
  jugador.profeId = elegido.id;
  alumnosPorProfe?.set(elegido.id, cuantos(elegido) + 1);
  return elegido;
}

/** Los ejercicios que da el profe del club a esa edad: los que pone él y los que se le pueden pedir. */
export const ejerciciosDelClub = (edad) => SESION_DEL_PROFE.base.filter((id) => edad >= (EJERCICIOS[id].edadMinima ?? 0) && !(id === 'partidoDesde8a8' && edad < EDAD_PARTIDO_DESDE_8A8));

/** Peso de cada ejercicio para un profe y un alumno (ver SESION_DEL_PROFE). */
export function pesosDeLaSesion(profe, jugador) {
  const s = SESION_DEL_PROFE;
  const pesos = {};
  for (const id of ejerciciosDelClub(jugador.edad)) {
    pesos[id] = (s.porEstilo[profe?.estiloQueForma ?? 'allround'][id] ?? 1)
      * (profe ? s.porEspecialidad[profe.especialidad]?.[id] ?? 1 : 1)
      + (s.propioDelAlumno[jugador.estilo]?.[id] ?? 0);
  }
  return pesos;
}

/**
 * Los ejercicios de una sesión del club: los elige el profe. Si esta semana aceptó un pedido, uno de ellos pasa a ser
 * el pedido.
 */
export function ejerciciosDeLaSesion(profe, jugador, azar) {
  const elegidos = [];
  // Si el profe es el usuario y armó el plan de este alumno (o del grupo), esos son los ejercicios.
  const plan = profe?.usuario ? profe.plan?.porAlumno?.[jugador.id] ?? profe.plan?.grupo : null;
  if (plan?.length) {
    for (const id of plan) if (elegidos.length < SESION_DEL_PROFE.ejercicios && SESION_DEL_PROFE.base.includes(id) && jugador.edad >= (EJERCICIOS[id].edadMinima ?? 0)) elegidos.push(id);
  }
  const pesos = pesosDeLaSesion(profe, jugador);
  for (const id of elegidos) delete pesos[id];
  while (elegidos.length < SESION_DEL_PROFE.ejercicios && Object.keys(pesos).length) {
    const id = azar.elegirPonderado(pesos);
    elegidos.push(id);
    delete pesos[id];
  }
  const pedido = jugador.pedidoAlProfe;
  if (pedido?.aceptado && !elegidos.includes(pedido.ejercicio)) {
    elegidos.splice(elegidos.length - PEDIDOS.ejerciciosQueOcupa, PEDIDOS.ejerciciosQueOcupa, pedido.ejercicio);
  }
  return elegidos;
}

/** Puesto del jugador dentro del grupo de su club por nivel: 0 el más flojo, 1 el mejor. */
export function puestoEnElClub(jugador, delClub) {
  const otros = delClub.filter((j) => j !== jugador && !j.retirado);
  if (!otros.length) return 1;
  const nivel = nivelGeneral(jugador);
  return otros.filter((j) => nivelGeneral(j) < nivel).length / otros.length;
}

/** De qué depende que el profe acepte un pedido: la chance según la edad y por cuánto la multiplica cada otra cosa (ver PEDIDOS). */
export function factoresDelPedido(jugador, profe, puesto) {
  return {
    edad: interpolar(PEDIDOS.porEdad, jugador.edad), relacion: interpolar(PEDIDOS.porRelacion, relacionActual(jugador)),
    puesto: interpolar(PEDIDOS.porPuestoEnElClub, puesto), caracter: PEDIDOS.porCaracter[profe.caracter] ?? 1,
  };
}

/** Chance de que el profe acepte un pedido esta semana (ver PEDIDOS). */
export function chanceDePedido(jugador, profe, puesto) {
  if (!profe) return 0;
  const { edad, relacion, puesto: lugar, caracter } = factoresDelPedido(jugador, profe, puesto);
  return Math.min(PEDIDOS.maximo, edad * relacion * lugar * caracter);
}

/**
 * Decide el pedido de la semana: lo acepta o no. Lleva la cuenta de las semanas seguidas de rechazo (insistir baja
 * la relación, ver PEDIDOS.semanasAntesDeMolestar).
 * @returns {{ ejercicio, aceptado, chance }|null}
 */
export function resolverPedido(jugador, profe, puesto, azar) {
  const pedido = jugador.pedidoAlProfe;
  if (!pedido) return null;
  // Si el profe es el usuario, decide él (profe.pedidosAceptados: ids de los alumnos a los que se lo acepta).
  if (profe?.usuario) {
    pedido.aceptado = Boolean(profe.pedidosAceptados?.includes(jugador.id));
    pedido.rechazosSeguidos = pedido.aceptado ? 0 : (pedido.rechazosSeguidos ?? 0) + 1;
    return { ejercicio: pedido.ejercicio, aceptado: pedido.aceptado, chance: null };
  }
  const chance = chanceDePedido(jugador, profe, puesto);
  pedido.aceptado = azar.chance(chance);
  pedido.rechazosSeguidos = pedido.aceptado ? 0 : (pedido.rechazosSeguidos ?? 0) + 1;
  if (!jugador.esNpc && pedido.rechazosSeguidos > PEDIDOS.semanasAntesDeMolestar) cambiarRelacion(jugador, RELACION_PROFE.porInsistir);
  return { ejercicio: pedido.ejercicio, aceptado: pedido.aceptado, chance };
}

/** Los del mundo piden el ejercicio de su estilo cuando el profe forma otro. */
export function pedidoDelMundo(jugador, profe) {
  if (!profe || profe.estiloQueForma === jugador.estilo) return null;
  const ejercicio = PEDIDOS.ejercicioPorEstilo[jugador.estilo];
  if (jugador.pedidoAlProfe?.ejercicio === ejercicio) return jugador.pedidoAlProfe;
  return { ejercicio, aceptado: false, rechazosSeguidos: 0 };
}

/** Pedido del usuario (o null para dejar de pedir). Solo ejercicios del club. */
export function pedirAlProfe(jugador, ejercicio) {
  if (ejercicio && !SESION_DEL_PROFE.base.includes(ejercicio)) throw new Error(`No es un ejercicio del club: ${ejercicio}`);
  jugador.pedidoAlProfe = ejercicio ? { ejercicio, aceptado: false, rechazosSeguidos: 0 } : null;
}

// Con qué profe es la relación de hoy: el usuario que vive en Europa la tiene con el cuerpo técnico del centro (v0.82, `relacionConElCentro`,
// opcional) y la de su club queda como la dejó. Los del mundo tienen siempre la de su club.
const claveDeRelacion = (jugador) => (jugador.residencia && !jugador.esNpc ? 'relacionConElCentro' : 'relacionProfe');

/** El profe de un jugador en su club, sin asignarle ninguno: el que tiene o el que le tocaría. Null si el club no tiene. */
export function profeEnSuClub(club, jugador) {
  if (!club?.profes?.length) return null;
  return club.profes.find((p) => p.id === jugador.profeId) ?? club.profes.find((p) => !p.soloAsignados) ?? club.profes[0];
}

/** La relación con el profe con el que entrena hoy (0 a 100). */
export const relacionActual = (jugador) => jugador[claveDeRelacion(jugador)] ?? RELACION_PROFE.inicial;

export function cambiarRelacion(jugador, delta) {
  jugador[claveDeRelacion(jugador)] = limitar(relacionActual(jugador) + delta);
}

/** Relación con el profe de un jugador del mundo al empezar. */
export function relacionInicialDelMundo(azar) {
  const { media, desvio } = RELACION_PROFE.inicialMundo;
  return Math.round(limitar(azar.normal(media, desvio), 10, 95));
}

/**
 * Ejercicios de una clase particular: los que elige el alumno (hasta CLASES_PARTICULARES.maximoEjercicios), sin los
 * que no son del club ni los físicos.
 */
export function ejerciciosDeLaClase(elegidos) {
  const validos = (elegidos ?? []).filter((id) => EJERCICIOS[id]);
  if (!validos.length) throw new Error('Una clase particular necesita al menos un ejercicio');
  return validos.slice(0, CLASES_PARTICULARES.maximoEjercicios);
}

/** Ejercicios de la clase que toma un jugador del mundo: los de su estilo (ver PEDIDOS.ejercicioPorEstilo). */
export function claseDelMundo(jugador, azar) {
  const propio = PEDIDOS.ejercicioPorEstilo[jugador.estilo];
  const otros = ejerciciosDelClub(jugador.edad).filter((id) => id !== propio);
  return [propio, azar.elegir(otros)];
}
