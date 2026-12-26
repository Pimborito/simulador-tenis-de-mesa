// El techo que se corre (v0.129.0): entrenar con gente mucho mejor hace que un jugador pueda llegar más lejos de lo que podía. Lo dan el centro de alto rendimiento de un club
// (engine/club/entrenarEnAltoRendimiento.js) y el equipo personal del jugador (engine/carrera/equipoPersonal.js), cada uno hasta su tope.
//   jugador.techoGanado (opcional): cuánto se le corrió ya. Le queda para siempre y, si después entrena con alguien que da más, sigue desde ahí.

/** Si ya ganó todo lo que le pueden dar con ese tope. */
export const yaGanoElTecho = (jugador, tope) => (jugador.techoGanado ?? 0) >= tope - 1e-9;

/** Le corre el techo lo de una semana, hasta el tope. */
export function correrElTecho(jugador, { tope, semanas }) {
  if (yaGanoElTecho(jugador, tope)) return;
  const antes = jugador.techoGanado ?? 0;
  jugador.techoGanado = Math.min(tope, antes + tope / semanas);
  const factor = (1 + jugador.techoGanado) / (1 + antes);
  for (const clave of Object.keys(jugador.techos)) jugador.techos[clave] = Math.max(jugador.techos[clave], Math.min(100, jugador.techos[clave] * factor));
}
