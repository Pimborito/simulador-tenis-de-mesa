// El plan táctico del usuario para los partidos que no decide en vivo (v0.90.0): qué se le cuenta de cada uno. Lo que hace cada plan está en PLANES_TACTICOS
// (data/golpes.js) y lo usa engine/carrera/planTactico.js.

export const TEXTOS_DE_PLANES = {
  equilibrado: 'Tu juego de siempre, sin forzar nada.',
  agresivo: 'Más golpes fuertes y puntos más cortos. Pide un buen ataque: si no lo tenés, cuesta.',
  seguro: 'Menos riesgo y puntos más largos: esperás el error del rival.',
  atacarReves: 'Buscás el revés del rival. Va mejor si es su lado flojo.',
  atacarDerecha: 'Buscás la derecha del rival. Va mejor si es su lado flojo.',
};

/** Dejar que el profe elija el plan de cada partido, mirando al rival. */
export const PLAN_DEL_PROFE = { clave: 'profe', nombre: 'Que decida el profe', texto: 'Tu profe elige el plan de cada partido según el rival. A veces se equivoca.' };
