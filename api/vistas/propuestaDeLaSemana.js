// La semana que propone el propio ojo del entrenador principal (v0.84), para mirarla antes de usarla: la calcula engine/entrenador/propuestaDeLaSemana.js
// y acá se escribe para la pantalla.

import { propuestaDeLaSemana } from '../../engine/entrenador/propuestaDeLaSemana.js';
import { accionParaHacerlo } from './accionesDeAlumnos.js';
import { pesosEnPantalla } from './comun.js';

const dinero = (monto) => ({ valor: Math.round(monto), texto: pesosEnPantalla(monto) });

/**
 * Pantalla `propuestaDeLaSemana` (entrenador): lo que haría esta semana, qué tan seguro está de cada cosa y lo que quedó afuera. Pedirla no cambia nada:
 * para usarla entera está el mensaje `usarPropuesta` y cada cosa trae el que la hace sola.
 */
export function vistaDeLaPropuesta(partida, decisiones = {}) {
  const propuesta = propuestaDeLaSemana(partida, decisiones);
  if (!propuesta) {
    const motivo = partida.entrenador.rol === 'ayudante' ? 'De ayudante te aconseja el principal del club.' : 'Todavía no trabajás en un club.';
    return { disponible: false, motivo, ojo: null, tiempo: null, descanso: null, gasto: null, cosas: [], quedoAfuera: [], enUso: false };
  }
  const { ojo, tiempo, descanso, gasto } = propuesta;
  const publica = ({ tema, alumnoId, titulo, texto, seguridad, certeza, acciones, costo, que, motivo }) => ({
    tema, alumnoId, titulo, texto, seguridad, certeza: { clave: certeza.clave, nombre: certeza.nombre, texto: certeza.texto },
    acciones, costo: costo ? dinero(costo) : null, ...(motivo ? { motivo } : {}), ...accionParaHacerlo(partida, decisiones, que),
  });
  const cosas = propuesta.cosas.map(publica);
  return {
    disponible: true, motivo: null,
    ojo: { seguridad: Math.round(ojo.seguridad * 100) / 100, certeza: ojo.certeza, texto: ojo.texto },
    tiempo, descanso, gasto: dinero(gasto), cosas, quedoAfuera: propuesta.quedoAfuera.map(publica),
    enUso: cosas.length > 0 && cosas.every((c) => c.hecho),
  };
}
