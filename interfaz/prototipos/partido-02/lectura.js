// La lectura táctica del jugador: cuánto le dice cada situación. Decide las pistas de cada golpe. No cambia el partido, solo lo que se ve.

const DESDE = { mal: 45, bien: 65, hueco: 80, previsible: 80 };

/** Qué pistas da una lectura: `{ mal, bien, hueco, previsible }`. */
export const pistasDe = (valor) => Object.fromEntries(Object.entries(DESDE).map(([pista, minimo]) => [pista, valor >= minimo]));
