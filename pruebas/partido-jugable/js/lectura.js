// La lectura táctica del jugador: cuánto le dice cada situación. Decide las pistas de cada golpe y cuánto tiempo hay para leer el saque. No cambia el partido, solo lo que se ve.

export const NIVELES = {
  floja: { nombre: 'Floja', valor: 35, texto: 'No te marca nada: mirás la pelota y decidís vos.' },
  normal: { nombre: 'Normal', valor: 55, texto: 'Tacha los golpes que le quedan mal a la pelota.' },
  buena: { nombre: 'Buena', valor: 72, texto: 'Tacha los que le quedan mal y les pone un tilde a los que le quedan bien.' },
  elite: { nombre: 'De los mejores', valor: 88, texto: 'Además pinta el hueco y pone un ojo en los golpes que Medina ya se espera.' },
};
const DESDE = { mal: 45, bien: 65, hueco: 80, previsible: 80 };

/** Qué pistas da una lectura: `{ mal, bien, hueco, previsible }`. */
export const pistasDe = (valor) => Object.fromEntries(Object.entries(DESDE).map(([pista, minimo]) => [pista, valor >= minimo]));

/** La lectura con la que se está jugando. Se puede cambiar en medio del partido, para comparar. */
export function crearLectura(clave) {
  let actual = clave; const claves = Object.keys(NIVELES);
  return {
    get clave() { return actual; },
    get valor() { return NIVELES[actual].valor; },
    get nombre() { return NIVELES[actual].nombre; },
    get pistas() { return pistasDe(NIVELES[actual].valor); },
    pasar() { actual = claves[(claves.indexOf(actual) + 1) % claves.length]; },
  };
}
