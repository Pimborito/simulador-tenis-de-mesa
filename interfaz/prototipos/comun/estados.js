// Cómo se dice cada estado del jugador (energía, ánimo...) según su valor. Lo usan las pantallas que lo muestran con palabras.

/** Cada estado con sus escalones, del mejor al peor: desde qué valor vale, qué se dice y de qué color. */
export const ESTADOS = [
  { clave: 'energia', nombre: 'Energía', escalones: [[80, 'A tope', 'bien'], [55, 'Bien', 'bien'], [30, 'Justo', 'medio'], [0, 'Sin nafta', 'mal']] },
  { clave: 'animo', nombre: 'Ánimo', escalones: [[75, 'Con todo', 'bien'], [50, 'Bien', 'bien'], [25, 'Medio bajón', 'medio'], [0, 'Por el piso', 'mal']] },
  { clave: 'estres', nombre: 'Estrés', escalones: [[75, 'Al límite', 'mal'], [50, 'Mucha carga', 'medio'], [25, 'Normal', 'bien'], [0, 'Tranqui', 'bien']] },
  { clave: 'cansancio', nombre: 'Cansancio', escalones: [[75, 'Piernas de plomo', 'mal'], [50, 'Piernas pesadas', 'medio'], [25, 'Normal', 'bien'], [0, 'Piernas frescas', 'bien']] },
  { clave: 'ritmo', nombre: 'Ritmo', escalones: [[75, 'En ritmo', 'bien'], [40, 'Falta rodaje', 'medio'], [0, 'Falta competir', 'mal']] },
];

/** El primer escalón que alcanza el valor. */
export const escalon = (escalones, valor) => escalones.find(([desde]) => valor >= desde);
