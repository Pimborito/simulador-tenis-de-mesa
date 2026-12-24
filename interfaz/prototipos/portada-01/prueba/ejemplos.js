// Solo para mirar las tres mesas sin tener que llegar: `juego-01/?prueba=comedor|club|torneo|vacia` muestra vidas inventadas, que no se abren ni se borran. No va en el juego.
import { selector } from './selector.js';

const VIDAS = [
  { lugar: 1, club: { id: 'river', nombre: 'Atlético Ribera' }, nombre: 'Maximiliano Echeverría', etapa: 'entrenador', edad: 58, anio: 2069, semana: 41 },
  { lugar: 2, club: { id: 'nikkei', nombre: 'Nexo Tenis de Mesa' }, nombre: 'Nico Ferreyra', etapa: 'jugador', edad: 16, anio: 2031, semana: 12, ultima: true },
  { lugar: 3, club: { id: 'astros', nombre: 'Horizonte' }, nombre: 'Sol Benítez', sexo: 'f', etapa: 'jugador', edad: 24, anio: 2042, semana: 3 },
];

export function ejemplo(cual) { return { mesa: cual === 'vacia' ? 'comedor' : cual, enLaMesa: cual === 'vacia' ? [null, null, null] : VIDAS, prueba: () => selector(cual) }; }
