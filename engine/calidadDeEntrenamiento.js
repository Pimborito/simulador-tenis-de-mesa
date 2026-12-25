// La calidad con que entrena el usuario (v0.119.0; valores en data/calidadDeEntrenamiento.js): el promedio de sus sesiones con profe o con sparring, donde las
// últimas pesan más. Comparada con lo normal a su edad, mueve un poco su techo: el buen profe, el sparring que exige, las clases y un buen local rinden a la
// larga y no solo esa semana. Lo que ya ganó no lo pierde.
//   jugador.calidadDeEntrenamiento (opcional): solo la del usuario mientras juega. Los jugadores del mundo no la llevan, y sin ella todo da igual que antes.

import { CALIDAD_DE_ENTRENAMIENTO as C } from '../data/calidadDeEntrenamiento.js';
import { interpolar } from './util.js';

const normalASuEdad = ({ edad }) => interpolar(C.normal, edad);

/** Suma una sesión a su promedio. Empieza en lo normal a su edad. */
export function anotarCalidad(jugador, calidad) {
  if (jugador.esNpc !== false) return;
  const hasta = jugador.calidadDeEntrenamiento ?? normalASuEdad(jugador);
  jugador.calidadDeEntrenamiento = hasta + (calidad - hasta) * C.porSesion;
}

/** Por cuánto multiplica su techo la forma en que viene entrenando (1 = lo normal). */
export function factorDeEntrenamiento(jugador) {
  if (jugador.calidadDeEntrenamiento === undefined) return 1;
  return interpolar(C.techo, jugador.calidadDeEntrenamiento - normalASuEdad(jugador));
}

/** Cómo viene entrenando, para contárselo: { clave, texto }. */
export function comoVieneEntrenando(jugador) {
  const factor = factorDeEntrenamiento(jugador);
  const { clave, texto } = C.estados.find((e) => factor < e.hasta);
  return { clave, texto };
}
