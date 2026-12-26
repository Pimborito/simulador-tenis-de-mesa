// El pedido al profe en la pantalla `plantilla` (v0.137.0; lo calcula engine/carrera/pedidoAlProfe.js): los ejercicios que se le pueden pedir con lo que trabaja cada uno, qué tan
// probable es que lo escuche y lo que ya le pidió.

import { PEDIDOS } from '../../data/carrera.js';
import { ejerciciosDelClub } from '../../engine/carrera/profe.js';
import { comoLoEscucharia, pedidoDeLaSemana } from '../../engine/carrera/pedidoAlProfe.js';
import { conLimites } from './jugador.js';
import { nombreDelEjercicio } from './comun.js';

/** @returns {{ ejerciciosParaPedir: Array, chanceDelPedido: { porcentaje, texto, porQue }|null, pedidoAlProfe: object|null }} */
export function vistaDelPedido(partida, decisiones) {
  const { usuario } = partida;
  const escucha = comoLoEscucharia(partida);
  const pedido = pedidoDeLaSemana(partida, decisiones);
  const opciones = escucha ? ejerciciosDelClub(usuario.edad).map((clave) => ({ clave, nombre: nombreDelEjercicio(clave), deSuEstilo: PEDIDOS.ejercicioPorEstilo[usuario.estilo] === clave, pedido: pedido?.ejercicio === clave })) : [];
  return {
    ejerciciosParaPedir: conLimites({ opciones }, usuario).opciones,
    chanceDelPedido: escucha && { porcentaje: Math.round(escucha.chance * 100), texto: escucha.texto, porQue: escucha.porQue },
    pedidoAlProfe: pedido && { ...pedido, nombre: nombreDelEjercicio(pedido.ejercicio) },
  };
}
