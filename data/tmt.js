// Circuito TMT: circuito "amateur" (hoy de FeTeMBA) con ranking propio por rating, torneos en clubes casi
// todos los fines de semana y un ambiente de compañerismo. Es la puerta de entrada a la competencia.
// Datos reales: reglamento para Torneos Regulares (punto 7), escala de divisiones, tabla de variación de
// rating y tabla de equivalencias TMT → FeTeMBA del 27/10/2026 (en el registro, pestaña Mundo real).
// Lo marcado "inventado" no tiene dato real (decisiones del 10/12/2026). Se editan sin tocar la lógica.

// Divisiones de 1ra a 8va con cortes fijos de rating (se sube o baja con solo cruzar el corte).
export const DIVISIONES_TMT = ['primera', 'segunda', 'tercera', 'cuarta', 'quinta', 'sexta', 'septima', 'octava'];
export const NOMBRES_DIVISION_TMT = {
  primera: '1ra', segunda: '2da', tercera: '3ra', cuarta: '4ta', quinta: '5ta', sexta: '6ta', septima: '7ma', octava: '8va',
};
// Rating mínimo de cada división (8va no tiene piso).
export const CORTES_TMT = { primera: 2100, segunda: 1800, tercera: 1600, cuarta: 1400, quinta: 1200, sexta: 1080, septima: 980, octava: 0 };

// Variación de rating por partido según la diferencia entre los dos (lo que gana uno lo pierde el otro).
// esperado: si gana el de más rating; sorpresa: si gana el de menos.
export const TABLA_RATING_TMT = [
  { hasta: 24, esperado: 10, sorpresa: 10 },
  { hasta: 49, esperado: 9, sorpresa: 12 },
  { hasta: 99, esperado: 8, sorpresa: 14 },
  { hasta: 149, esperado: 7, sorpresa: 16 },
  { hasta: 199, esperado: 6, sorpresa: 18 },
  { hasta: 299, esperado: 5, sorpresa: 20 },
  { hasta: 399, esperado: 4, sorpresa: 22 },
  { hasta: 499, esperado: 3, sorpresa: 24 },
  { hasta: 749, esperado: 2, sorpresa: 26 },
  { hasta: Infinity, esperado: 1, sorpresa: 28 },
];

// Equivalencias para jugadores nuevos en FeTeMBA (al 27/10/2026): [rating TMT desde, puntaje inicial FeTeMBA].
export const EQUIVALENCIAS_FETEMBA = [
  [0, 400], [980, 450], [1030, 500], [1080, 600], [1100, 700], [1200, 800], [1300, 850], [1400, 900], [1500, 950],
  [1600, 1000], [1700, 1100], [1800, 1200], [1900, 1350], [2000, 1500], [2100, 1650], [2200, 1850], [2300, 2000],
  [2400, 2300], [2500, 2500],
];

// Rating que le corresponde a cada nivel de juego, para la estimación del juez (rating inicial). Sale de
// cruzar la tabla de equivalencias con el nivel de los jugadores de cada puntaje de FeTeMBA en el mundo
// del juego (medido el 10/12/2026, pruebas de 3 años): así quien pasa a FeTeMBA entra donde le toca.
export const NIVEL_A_RATING_TMT = [
  [5, 500], [15, 700], [24, 900], [30, 1030], [37, 1150], [41, 1300], [45, 1500], [49, 1750], [53, 1900],
  [57, 2050], [62, 2150], [66, 2300], [75, 2450], [85, 2600],
];

// Rating inicial: lo define TMT después del primer torneo según el nivel de juego, con la estimación del juez.
// El juez también le asigna una división para ese primer torneo, que no tiene que coincidir con el rating.
// Errores del juez (desvío del rating, inventado).
export const JUEZ_TMT = { desvioDivisionPrimerTorneo: 150, desvioRatingInicial: 80 };

// Formato (reglamento, punto 7): zonas de 3 (con resto de 4), pasan 3; al mejor de 3 hasta semifinales y
// la final al mejor de 5. Algunos clubes juegan la división más alta al mejor de 5 desde 8vos.
export const FORMATO_TMT = {
  pasanDeZona: 3,
  mejorDe: 3,
  mejorDeFinal: 5,
  chanceDivisionAltaAlMejorDe5: 0.3, // inventado
  puntosPorGanado: 2,
  puntosPorPerdido: 1,
  puntosPorWO: 0, // inventado: quien da W.O. no suma el punto del perdido
  // Mínimo de inscriptos para jugar una división (inventado): si no llega, sus inscriptos pasan a la de
  // arriba (siempre se puede jugar una división superior); si la que no llega es la más alta, se le suman
  // los de la de abajo.
  minimoPorDivision: 4,
  // Donde se anotó el usuario la división no cambia: se completa con jugadores del lugar, como alguno de los más parecidos en rating (inventado).
  parecidosDelLugar: 12,
};

// Escala del circuito: en 2026 hubo unos 13 torneos por semana con unos 35 inscripciones cada uno. Nuestro
// mundo es más o menos un cuarto del real, así que hay menos torneos, de tamaño real.
export const ORGANIZACION_TMT = { torneosPorSemana: [2, 4] };

// Perfiles de quién juega el TMT (datos del usuario; las partes y frecuencias son inventadas y se calibran
// con pruebas/carreras.js para llegar a unas 35 inscripciones por torneo, sobre todo de 8va a 5ta):
// - arranque: lo usa para empezar y lo deja al pasar a FeTeMBA.
// - ritmo: juega FeTeMBA y el TMT entre fecha y fecha (no el fin de semana que juega FeTeMBA).
// - soloTmt: juega por el ambiente y no va a FeTeMBA.
// frecuencia: chance de jugar un fin de semana; superior: chance de anotarse también en la división de arriba.
export const PERFILES_TMT = {
  arranque: { nombre: 'De arranque', frecuencia: 0.5, superior: 0.2 },
  ritmo: { nombre: 'De ritmo', frecuencia: 0.3, superior: 0.25 },
  soloTmt: { nombre: 'Solo TMT', frecuencia: 0.45, superior: 0.15 },
};

// Los más chicos van menos seguido (dependen de que los lleven): factor sobre la frecuencia (inventado).
export const FRECUENCIA_CHICOS_TMT = { hastaEdad: 12, factor: 0.55 };

// Reparto de perfiles (inventado).
export const REPARTO_PERFILES_TMT = {
  chicoQueEmpieza: { arranque: 0.5, ritmo: 0.15 }, // el resto entra directo a FeTeMBA y no juega TMT
  adultoQueEmpieza: { arranque: 0.5, soloTmt: 0.5 },
  // Mundo inicial: chicos que todavía no pasaron, adultos que solo juegan TMT y federados que también lo juegan.
  inicialChicos: { arranque: 0.1 }, // de 10 a 17 años
  inicialAdultos: { soloTmt: 0.15 }, // 25 años o más
  // Quien pasa de arranque a FeTeMBA a veces sigue jugando TMT para no perder ritmo.
  sigueComoRitmo: 0.5,
};

// Federados que también juegan TMT (perfil ritmo), según su nivel: [nivel, parte]. Lo juegan sobre todo los
// de las divisiones de abajo (en la realidad, lo más jugado del TMT es de 8va a 5ta).
export const RITMO_POR_NIVEL = [[30, 0.55], [45, 0.4], [55, 0.15], [65, 0.05]];

// Pase de arranque a FeTeMBA: chance por año según el rating (los chicos, más rápido: los empujan a Menores).
export const PASE_A_FETEMBA = { porRating: [[900, 0.25], [1100, 0.5], [1300, 0.8], [1500, 0.95]], extraChicos: 1.5, edadChicos: 18 };

// Ambiente de compañerismo: al terminar un torneo TMT, menos estrés y algo más de ánimo que en FeTeMBA
// (idea aprobada el 10/12/2026; los valores se equilibran para que no convenga jugar solo TMT).
export const AMBIENTE_TMT = { estres: -3, animo: 2 };
