// Población del mundo: edades, parte de damas y diferencias físicas a nivel élite.
// Datos de la Carrera de Campeones 2026-2027 y del usuario (10/12/2026). Se editan sin tocar la lógica.

// Edades del mundo inicial (peso de cada edad; a cada una se le suma 0 o 1 año). Forma aproximada de la
// Carrera de Campeones real: muchos menores y muchos Maxi, hasta los 70 y pico.
export const EDADES_INICIALES = { 9: 2, 11: 3, 13: 4, 15: 4, 17: 4, 20: 3, 25: 2, 30: 2, 35: 2, 42: 2, 48: 2, 53: 1.5, 58: 1.5, 63: 1, 68: 0.7 };

// Parte de los que entran cada año que son adultos que empiezan tarde (muchos terminan jugando Maxi).
export const CHANCE_ENTRA_ADULTO = 0.12;
export const EDADES_ADULTO_QUE_EMPIEZA = [25, 55];

// Parte de damas según la edad: [edad hasta (inclusive), parte]. En la Carrera de Campeones real hay
// unas 41 damas contra 173 caballeros en Menores (~20 %) y 27 contra 242 en Maxi (~10 %); entre 19 y 39
// no hay dato y se toma un valor intermedio.
export const PARTE_DAMAS_POR_EDAD = [[18, 0.2], [39, 0.13], [Infinity, 0.1]];

// Cada vez juegan más damas (dato del usuario): entre los chicos que empiezan, la parte de damas sube
// con los años de juego hasta un tope. El ritmo es una suposición, a revisar.
export const CRECIMIENTO_DAMAS = { porAnio: 0.007, tope: 0.3 };

// Diferencia de techo de las damas a nivel élite, por potencia (golpes de ataque) y movilidad (piernas).
// Solo baja el techo: de chicas juegan parejo y la diferencia aparece cuando se acercan a él.
// Calibrado para que en el ranking haya pocas damas arriba, como en la realidad (unas 2 en Honor,
// 2 o 3 en 1ra y 4 en 2da, dato del usuario).
export const DIFERENCIA_TECHO_DAMAS = { piernas: -10, derecha: -6, reves: -6 };

/** Chance de que un jugador nuevo sea dama, según su edad y los años de juego transcurridos. */
export function parteDamas(edad, aniosDeJuego = 0) {
  const base = PARTE_DAMAS_POR_EDAD.find(([hasta]) => edad <= hasta)[1];
  if (edad > PARTE_DAMAS_POR_EDAD[0][0]) return base;
  return Math.min(CRECIMIENTO_DAMAS.tope, base + aniosDeJuego * CRECIMIENTO_DAMAS.porAnio);
}

// Nivel de arranque de los chicos del mundo inicial (v0.24): a qué parte de lo que su madurez les permite llegaron
// ya (por edad; el resto, al azar con desvio). Así arrancan como los que crecieron en el juego, con sus prodigios y
// fenómenos, en vez de varios niveles abajo. Desde edadHasta vale el nivel por edad de siempre (el de los adultos).
export const DESARROLLO_INICIAL = { porEdad: [[9, 0.5], [11, 0.58], [13, 0.68], [17, 0.78], [22, 0.84]], desvio: 0.05, edadHasta: 23 };

// Techo medio (potencial) de un jugador común: normal con esta media y desvio, entre minimo y maximo. El máximo
// (v0.24) deja al mejor argentino que no es fenómeno por el nivel 92 a 94, el del puesto 70 a 90 del mundo (Mundo
// real); más arriba solo llega un fenómeno (data/madurez.js).
export const TECHO_MEDIO = { media: 62, desvio: 13, minimo: 30, maximo: 92 };
