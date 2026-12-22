// "A dónde vas" (v0.48): a qué competencias de sus alumnos va el entrenador esta semana, con lo que cuesta cada una y por qué no se
// puede ir a alguna (otra provincia que una a la que ya va, sin acciones o sin plata para el viaje).

import { PRESENCIA } from '../../data/entrenador.js';
import { seCombinan } from '../../engine/entrenador/presencia.js';
import { competenciasDeLaSemana } from './competencias.js';
import { accionesDeLaSemana, pesosEnPantalla } from './comun.js';

export function vistaDePresencia(partida, decisiones = {}) {
  const todas = competenciasDeLaSemana(partida, decisiones);
  const acciones = accionesDeLaSemana(partida, decisiones);
  const gasto = todas.filter((c) => c.vas).reduce((suma, c) => suma + c.costoViaje, 0);
  const saldo = partida.economia.saldo;
  const motivoDeNo = (c) => {
    const lejos = todas.find((otra) => otra.vas && !seCombinan(c, otra));
    if (lejos) return `Queda en otra provincia que ${lejos.nombre}`;
    if (acciones.quedan < PRESENCIA.acciones) return 'Sin acciones esta semana';
    if (c.costoViaje > saldo - gasto) return 'No te alcanza para el viaje';
    return null;
  };
  return {
    semana: partida.mundo.semana, acciones, viajes: pesosEnPantalla(gasto), saldo: pesosEnPantalla(saldo),
    enVivoPorEvento: PRESENCIA.enVivoPorEvento,
    competencias: todas.map((c) => ({
      ...c, costo: `${PRESENCIA.acciones} acción · ${pesosEnPantalla(c.costoViaje)}`,
      motivoDeNo: c.vas ? null : motivoDeNo(c),
    })),
  };
}
