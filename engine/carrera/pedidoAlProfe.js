// Lo que ve el jugador de su pedido al profe antes de jugar la semana (v0.137.0): qué le puede pedir, qué le pidió y qué tan probable es que lo escuche, con la misma cuenta que
// después usa la semana (engine/carrera/profe.js; números y textos en PEDIDOS de data/carrera.js). Son funciones puras: no gastan azar ni cambian nada.
//
// El pedido queda en `usuario.pedidoAlProfe` y sigue en pie todas las semanas hasta que pida otro o deje de pedir. El de esta semana, sin jugar, está en `decisiones.pedido`.

import { PEDIDOS } from '../../data/carrera.js';
import { EJERCICIOS } from '../../data/ejercicios.js';
import { contextoDeEntrenamientoDelUsuario } from '../internacional/mirandela.js';
import { llenar } from '../textos.js';
import { profeDelConsejo } from './consejos.js';
import { chanceDePedido, ejerciciosDelClub, factoresDelPedido, puestoEnElClub } from './profe.js';

const T = PEDIDOS.textos;

/** El puesto del usuario entre los que entrenan con él: los de su club o, en Mirandela, los que están en el centro. */
export function puestoDelUsuario({ mundo, usuario }) {
  const enMirandela = contextoDeEntrenamientoDelUsuario(mundo, usuario);
  return puestoEnElClub(usuario, enMirandela?.presentes ?? mundo.jugadores.filter((j) => j.clubId === usuario.clubId && !j.retirado));
}

/** Por qué no le puede pedir ese ejercicio, o null. */
export function motivoDeNoPedir(partida, ejercicio) {
  if (!EJERCICIOS[ejercicio]) return `Ejercicio desconocido: "${ejercicio}"`;
  if (!profeDelConsejo(partida)) return T.motivos.sinProfe;
  if (ejerciciosDelClub(partida.usuario.edad).includes(ejercicio)) return null;
  return llenar(ejerciciosDelClub(Infinity).includes(ejercicio) ? T.motivos.edad : T.motivos.delClub, { ejercicio: EJERCICIOS[ejercicio].nombre });
}

/**
 * Qué tan probable es que el profe le haga caso esta semana, pida lo que pida.
 * @returns {{ chance: number, texto: string, porQue: string|null }|null} `porQue`: lo que más le juega en contra. null si no tiene profe
 */
export function comoLoEscucharia(partida) {
  const { usuario } = partida;
  const profe = profeDelConsejo(partida);
  if (!profe) return null;
  const puesto = puestoDelUsuario(partida);
  const chance = chanceDePedido(usuario, profe, puesto);
  const { edad, ...resto } = factoresDelPedido(usuario, profe, puesto);
  // La edad pesa más que todo hasta que lo escuchan al menos la mitad de las veces que a un adulto.
  const [enContra, cuanto] = edad < Math.max(...PEDIDOS.porEdad.map(([, c]) => c)) / 2 ? ['edad', 0] : Object.entries(resto).sort((a, b) => a[1] - b[1])[0];
  return { chance, texto: T.chance.find(([desde]) => chance >= desde)[1], porQue: cuanto < 1 ? T.porQue[enContra] : null };
}

/**
 * El pedido de esta semana: el que hizo ahora o el que sigue en pie.
 * @returns {{ ejercicio: string, nuevo: boolean, rechazosSeguidos: number, laSemanaPasada: string|null, aviso: string|null }|null} `nuevo`: todavía no se lo contestó
 */
export function pedidoDeLaSemana({ usuario }, decisiones = {}) {
  const enPie = usuario.pedidoAlProfe ?? null;
  const ejercicio = decisiones.pedido === undefined ? enPie?.ejercicio : decisiones.pedido;
  if (!ejercicio) return null;
  if (ejercicio !== enPie?.ejercicio) return { ejercicio, nuevo: true, rechazosSeguidos: 0, laSemanaPasada: null, aviso: null };
  const { aceptado, rechazosSeguidos = 0 } = enPie;
  return {
    ejercicio, nuevo: false, rechazosSeguidos, laSemanaPasada: T.laSemanaPasada[aceptado ? 'si' : 'no'],
    aviso: rechazosSeguidos >= PEDIDOS.semanasAntesDeMolestar ? llenar(T.insiste, { veces: rechazosSeguidos }) : null,
  };
}

/** Le pide un ejercicio al profe esta semana (`null` deja de pedir). El que ya está en pie sigue como venía, con los rechazos que lleva. */
export function pedirleAlProfe(partida, decisiones, ejercicio) {
  const motivo = ejercicio === null ? null : motivoDeNoPedir(partida, ejercicio);
  if (motivo) return { ok: false, motivo };
  if (ejercicio === (partida.usuario.pedidoAlProfe?.ejercicio ?? null)) delete decisiones.pedido;
  else decisiones.pedido = ejercicio;
  return { ok: true };
}
