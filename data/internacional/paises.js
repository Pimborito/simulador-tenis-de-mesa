// Países del mundo exterior (v0.20, decisión del 10/12/2026 y del 11/12/2026; registro del proyecto: Decisiones).
//
// Dos maneras de llevar a los jugadores de afuera:
// - Selecciones de América (SELECCIONES_AMERICA): jugadores completos, como los padrones de las otras afiliadas.
//   Son los rivales de la Selección en los torneos continentales, que se juegan punto por punto.
// - Resto del mundo (PAISES_RESTO): una lista liviana de nombre, país, edad y nivel, que solo juega torneos
//   resumidos y suma al ranking mundial.
//
// Los niveles salen de datos reales agregados, sin nombres (Mundo real, 10/12/2026): el mejor argentino anda por el
// puesto 70 a 90 del mundo y el segundo por el 150; Brasil tiene una figura top 5 (le ganó 7-0 en el historial al
// mejor argentino) y cuando no viene el nivel con los demás se empareja; el mejor de Estados Unidos anda por el
// 24, el de Chile por el 85 y el de Puerto Rico por el 140; un colombiano es número 1 del mundo Sub-17.
// Lo demás es aproximado. Los niveles siguen la escala extendida (ESCALA en data/atributos.js).

// Nivel según el puesto del ranking mundial mayor, por rama: [puesto, nivel]. Ordena a todo el mundo (resto del
// mundo y selecciones de América) y sirve para crear y renovar la lista liviana.
export const CURVA_NIVEL_MUNDIAL = {
  m: [[1, 108], [5, 105.5], [10, 104], [25, 100], [50, 96], [80, 92.5], [150, 88.5], [300, 84.5], [500, 81], [1000, 76], [1500, 72]],
  f: [[1, 106], [5, 103], [10, 101], [25, 97.5], [50, 93.5], [80, 90.5], [150, 87], [300, 83], [500, 79], [1000, 74], [1500, 70]],
};

// Cuántos jugadores tiene la lista liviana por rama: mayores (puestos de la curva) y juveniles por edad (12 a 18).
// Los chicos salen con techo de cualquier puesto hasta puestoMaximoChicos (más seguido de los de abajo): muchos no
// llegan y dejan a los 19.
export const RESTO_DEL_MUNDO = {
  mayoresPorRama: 800, // v0.40: antes 300; con 800 los planteles de las ligas de Europa salen casi todos de esta lista (ver engine/internacional/ligasEuropa.js)
  juvenilesPorEdad: 34,
  edadesJuveniles: [12, 18],
  puestoMaximoChicos: 1500,
};

// Continentes y su lugar en el circuito: los de América juegan más en América y menos afuera (viajes caros).
export const CONTINENTES = {
  america: { nombre: 'América' },
  europa: { nombre: 'Europa' },
  asia: { nombre: 'Asia' },
  africa: { nombre: 'África' },
  oceania: { nombre: 'Oceanía' },
};

// Resto del mundo: peso de cada país entre los mejores 20 de cada rama (elite) y en el resto (general); damas, si
// difiere. actividad: cuánto viaja al circuito (1 = lo normal de un país fuerte). lengua: de data/internacional/nombres.js.
export const PAISES_RESTO = {
  china: { nombre: 'China', continente: 'asia', lengua: 'chino', elite: 12, general: 4, eliteDamas: 16, actividad: 1 },
  japon: { nombre: 'Japón', continente: 'asia', lengua: 'japones', elite: 7, general: 4, eliteDamas: 9, actividad: 1 },
  corea: { nombre: 'Corea del Sur', continente: 'asia', lengua: 'coreano', elite: 4, general: 3, actividad: 1 },
  taipei: { nombre: 'China Taipéi', continente: 'asia', lengua: 'chino', elite: 3, general: 2.5, actividad: 0.9 },
  hongKong: { nombre: 'Hong Kong', continente: 'asia', lengua: 'chino', elite: 1.5, general: 1.5, eliteDamas: 2.5, actividad: 0.9 },
  singapur: { nombre: 'Singapur', continente: 'asia', lengua: 'chino', elite: 0.4, general: 1, eliteDamas: 1, actividad: 0.8 },
  india: { nombre: 'India', continente: 'asia', lengua: 'indio', elite: 1, general: 2, actividad: 0.8 },
  iran: { nombre: 'Irán', continente: 'asia', lengua: 'persa', elite: 0.3, general: 1, eliteDamas: 0, actividad: 0.6 },
  kazajistan: { nombre: 'Kazajistán', continente: 'asia', lengua: 'eslavo', elite: 0.3, general: 0.8, actividad: 0.6 },
  tailandia: { nombre: 'Tailandia', continente: 'asia', lengua: 'tai', elite: 0, general: 0.8, eliteDamas: 0.3, actividad: 0.6 },
  alemania: { nombre: 'Alemania', continente: 'europa', lengua: 'aleman', elite: 5, general: 4, eliteDamas: 3, actividad: 1 },
  francia: { nombre: 'Francia', continente: 'europa', lengua: 'frances', elite: 5, general: 4, eliteDamas: 1.5, actividad: 1 },
  suecia: { nombre: 'Suecia', continente: 'europa', lengua: 'nordico', elite: 4, general: 2.5, eliteDamas: 0.5, actividad: 1 },
  portugal: { nombre: 'Portugal', continente: 'europa', lengua: 'portugues', elite: 1.5, general: 1.5, eliteDamas: 0.5, actividad: 0.9 },
  eslovenia: { nombre: 'Eslovenia', continente: 'europa', lengua: 'eslavo', elite: 1.5, general: 1.2, actividad: 0.9 },
  dinamarca: { nombre: 'Dinamarca', continente: 'europa', lengua: 'nordico', elite: 1, general: 1, eliteDamas: 0.2, actividad: 0.9 },
  inglaterra: { nombre: 'Inglaterra', continente: 'europa', lengua: 'ingles', elite: 1, general: 2, actividad: 0.8 },
  croacia: { nombre: 'Croacia', continente: 'europa', lengua: 'eslavo', elite: 1, general: 1.2, actividad: 0.8 },
  rumania: { nombre: 'Rumania', continente: 'europa', lengua: 'rumano', elite: 1, general: 1.8, eliteDamas: 2.5, actividad: 0.9 },
  austria: { nombre: 'Austria', continente: 'europa', lengua: 'aleman', elite: 0.8, general: 1.5, actividad: 0.9 },
  polonia: { nombre: 'Polonia', continente: 'europa', lengua: 'eslavo', elite: 0.8, general: 2, actividad: 0.8 },
  eslovaquia: { nombre: 'Eslovaquia', continente: 'europa', lengua: 'eslavo', elite: 0.5, general: 1, actividad: 0.8 },
  checa: { nombre: 'República Checa', continente: 'europa', lengua: 'eslavo', elite: 0.5, general: 1.5, actividad: 0.8 },
  hungria: { nombre: 'Hungría', continente: 'europa', lengua: 'hungaro', elite: 0.5, general: 1.5, eliteDamas: 0.8, actividad: 0.8 },
  belgica: { nombre: 'Bélgica', continente: 'europa', lengua: 'frances', elite: 0.5, general: 1, actividad: 0.8 },
  italia: { nombre: 'Italia', continente: 'europa', lengua: 'italiano', elite: 0.3, general: 1, actividad: 0.7 },
  espana: { nombre: 'España', continente: 'europa', lengua: 'hispano', elite: 0.3, general: 1.2, actividad: 0.8 },
  ucrania: { nombre: 'Ucrania', continente: 'europa', lengua: 'eslavo', elite: 0.5, general: 1.3, actividad: 0.7 },
  egipto: { nombre: 'Egipto', continente: 'africa', lengua: 'arabe', elite: 1, general: 1.5, eliteDamas: 0.8, actividad: 0.7 },
  nigeria: { nombre: 'Nigeria', continente: 'africa', lengua: 'nigeriano', elite: 0.6, general: 1.2, eliteDamas: 0.2, actividad: 0.6 },
  argelia: { nombre: 'Argelia', continente: 'africa', lengua: 'arabe', elite: 0, general: 0.6, actividad: 0.5 },
  australia: { nombre: 'Australia', continente: 'oceania', lengua: 'ingles', elite: 0.3, general: 1, eliteDamas: 0.5, actividad: 0.6 },
  nuevaZelanda: { nombre: 'Nueva Zelanda', continente: 'oceania', lengua: 'ingles', elite: 0, general: 0.4, actividad: 0.5 },
};

// Selecciones de América (jugadores completos). Por rama:
// - adultos: cuántos tiene el plantel mayor; mejor: nivel del mejor (sin contar la figura); caida: cuánto baja el
//   nivel de un puesto al siguiente dentro del plantel.
// - chicosPorEdad: cuántos chicos de cada edad (EDADES_CHICOS_SELECCION) sigue la federación: los que juegan los
//   Sudamericanos y Panamericanos de menores y juveniles; techoJuvenil: techo medio de los mejores chicos.
// figuras: jugadores puntuales por encima de su país (edad y nivel al empezar la partida). chanceFigura: chance de
// que un chico nuevo tenga techo de figura.
// actividad: cuánto viaja su gente al circuito (1 = lo normal de un país fuerte de Europa o Asia).
// Argentina no está acá: sus jugadores son los del mundo del juego y los padrones de las otras afiliadas.
export const SELECCIONES_AMERICA = {
  brasil: {
    nombre: 'Brasil', region: 'sudamerica', lengua: 'portugues', actividad: 1, chanceFigura: 0.01,
    m: { adultos: 8, mejor: 95, caida: 1.6, chicosPorEdad: 3, techoJuvenil: 96 },
    f: { adultos: 8, mejor: 91, caida: 1.6, chicosPorEdad: 3, techoJuvenil: 92 },
    figuras: [{ sexo: 'm', edad: 25, nivel: 105.5 }],
  },
  estadosUnidos: {
    nombre: 'Estados Unidos', region: 'norteamerica', lengua: 'ingles', actividad: 0.9, chanceFigura: 0.008,
    m: { adultos: 8, mejor: 99.5, caida: 2.2, chicosPorEdad: 2, techoJuvenil: 95 },
    f: { adultos: 8, mejor: 96, caida: 2, chicosPorEdad: 2, techoJuvenil: 94 },
  },
  canada: {
    nombre: 'Canadá', region: 'norteamerica', lengua: 'ingles', actividad: 0.75, chanceFigura: 0.003,
    m: { adultos: 8, mejor: 93, caida: 1.8, chicosPorEdad: 2, techoJuvenil: 91 },
    f: { adultos: 8, mejor: 90, caida: 1.8, chicosPorEdad: 2, techoJuvenil: 89 },
  },
  chile: {
    nombre: 'Chile', region: 'sudamerica', lengua: 'hispano', actividad: 0.75, chanceFigura: 0.003,
    m: { adultos: 8, mejor: 92.5, caida: 2, chicosPorEdad: 2, techoJuvenil: 90 },
    f: { adultos: 8, mejor: 88, caida: 2, chicosPorEdad: 2, techoJuvenil: 88 },
  },
  puertoRico: {
    nombre: 'Puerto Rico', region: 'centroamerica', lengua: 'hispano', actividad: 0.75, chanceFigura: 0.004,
    m: { adultos: 6, mejor: 89, caida: 2.4, chicosPorEdad: 1, techoJuvenil: 88 },
    f: { adultos: 6, mejor: 93, caida: 3, chicosPorEdad: 1, techoJuvenil: 90 },
  },
  mexico: {
    nombre: 'México', region: 'norteamerica', lengua: 'hispano', actividad: 0.7, chanceFigura: 0.003,
    m: { adultos: 8, mejor: 91, caida: 1.8, chicosPorEdad: 2, techoJuvenil: 89 },
    f: { adultos: 8, mejor: 89, caida: 1.8, chicosPorEdad: 2, techoJuvenil: 88 },
  },
  colombia: {
    nombre: 'Colombia', region: 'sudamerica', lengua: 'hispano', actividad: 0.7, chanceFigura: 0.004,
    m: { adultos: 6, mejor: 89, caida: 2, chicosPorEdad: 2, techoJuvenil: 89 },
    f: { adultos: 6, mejor: 86, caida: 2, chicosPorEdad: 2, techoJuvenil: 86 },
    // El número 1 del mundo Sub-17: un chico precoz con techo de élite.
    figuras: [{ sexo: 'm', edad: 16, nivel: 95, techo: 106 }],
  },
  bolivia: {
    nombre: 'Bolivia', region: 'sudamerica', lengua: 'hispano', actividad: 0.3, chanceFigura: 0.001,
    m: { adultos: 5, mejor: 81, caida: 2.6, chicosPorEdad: 1, techoJuvenil: 80 },
    f: { adultos: 5, mejor: 77, caida: 2.6, chicosPorEdad: 1, techoJuvenil: 78 },
  },
  paraguay: {
    nombre: 'Paraguay', region: 'sudamerica', lengua: 'hispano', actividad: 0.6, chanceFigura: 0.002,
    m: { adultos: 6, mejor: 89, caida: 2.2, chicosPorEdad: 2, techoJuvenil: 87 },
    f: { adultos: 6, mejor: 85, caida: 2.2, chicosPorEdad: 2, techoJuvenil: 85 },
  },
  peru: {
    nombre: 'Perú', region: 'sudamerica', lengua: 'hispano', actividad: 0.6, chanceFigura: 0.002,
    m: { adultos: 6, mejor: 87, caida: 2, chicosPorEdad: 2, techoJuvenil: 86 },
    f: { adultos: 6, mejor: 87, caida: 2, chicosPorEdad: 2, techoJuvenil: 86 },
  },
  cuba: {
    nombre: 'Cuba', region: 'centroamerica', lengua: 'hispano', actividad: 0.4, chanceFigura: 0.002,
    m: { adultos: 6, mejor: 90, caida: 2.4, chicosPorEdad: 1, techoJuvenil: 87 },
    f: { adultos: 6, mejor: 87, caida: 2.4, chicosPorEdad: 1, techoJuvenil: 85 },
  },
  republicaDominicana: {
    nombre: 'República Dominicana', region: 'centroamerica', lengua: 'hispano', actividad: 0.55, chanceFigura: 0.002,
    m: { adultos: 6, mejor: 88, caida: 2.2, chicosPorEdad: 1, techoJuvenil: 86 },
    f: { adultos: 6, mejor: 85, caida: 2.2, chicosPorEdad: 1, techoJuvenil: 84 },
  },
  venezuela: {
    nombre: 'Venezuela', region: 'sudamerica', lengua: 'hispano', actividad: 0.45, chanceFigura: 0.001,
    m: { adultos: 5, mejor: 86, caida: 2.4, chicosPorEdad: 1, techoJuvenil: 84 },
    f: { adultos: 5, mejor: 84, caida: 2.4, chicosPorEdad: 1, techoJuvenil: 83 },
  },
  ecuador: {
    nombre: 'Ecuador', region: 'sudamerica', lengua: 'hispano', actividad: 0.45, chanceFigura: 0.001,
    m: { adultos: 5, mejor: 85, caida: 2.4, chicosPorEdad: 1, techoJuvenil: 84 },
    f: { adultos: 5, mejor: 83, caida: 2.4, chicosPorEdad: 1, techoJuvenil: 82 },
  },
  guatemala: {
    nombre: 'Guatemala', region: 'centroamerica', lengua: 'hispano', actividad: 0.45, chanceFigura: 0.001,
    m: { adultos: 5, mejor: 85, caida: 2.4, chicosPorEdad: 1, techoJuvenil: 83 },
    f: { adultos: 5, mejor: 82, caida: 2.4, chicosPorEdad: 1, techoJuvenil: 81 },
  },
  uruguay: {
    nombre: 'Uruguay', region: 'sudamerica', lengua: 'hispano', actividad: 0.45, chanceFigura: 0.001,
    m: { adultos: 5, mejor: 83, caida: 2.6, chicosPorEdad: 1, techoJuvenil: 82 },
    f: { adultos: 5, mejor: 80, caida: 2.6, chicosPorEdad: 1, techoJuvenil: 80 },
  },
};

// Argentina afuera: viajan al circuito los integrantes de la Selección (engine/internacional/seleccion.js), con esta
// actividad. Sus jugadores son los del mundo del juego y los padrones de las otras afiliadas.
export const ARGENTINA = { nombre: 'Argentina', region: 'sudamerica', actividad: 1 };

/** El nombre escrito de cualquier país del juego ('japon' → 'Japón'), o null si no existe. */
export const nombreDelPais = (clave) => (clave === 'argentina' ? ARGENTINA : SELECCIONES_AMERICA[clave] ?? PAISES_RESTO[clave])?.nombre ?? null;

// Edades de los chicos que siguen las federaciones de América (de los Sub-11 a los Sub-19).
export const EDADES_CHICOS_SELECCION = [9, 18];
// Los chicos de las selecciones crecen por la curva CRECIMIENTO_POR_EDAD hasta los 25 (no por la progresión de los
// padrones: con su dedicación de profesionales crecían demasiado rápido y a los 12 años Bolivia igualaba a los
// mejores argentinos). Su precocidad: con 0.2 van unos meses adelantados a la curva (11/12/2026: así, a los 12 años
// Brasil anda por 49, Chile por 45, Bolivia por 40 y los mejores argentinos por 45 a 48).
export const CHICOS_SELECCION = { precocidad: 0.2, crecenHasta: 25 };

// Edades de los planteles de las selecciones al empezar la partida (adultos), con su peso.
export const EDADES_PLANTEL_MAYOR = { 19: 2, 20: 3, 21: 3, 22: 3, 23: 3, 24: 3, 25: 3, 26: 3, 27: 3, 28: 2, 29: 2, 30: 2, 31: 1.5, 32: 1, 33: 1, 34: 0.5 };

// Crecimiento hasta el techo según la edad (parte del techo que se alcanza), para la lista liviana y los chicos de
// las selecciones. Sigue la curva de los mejores chicos del mundo del juego (11/12/2026: a los 12 años andan por 45,
// a los 14 por 63 y a los 17 por 75, con techo de 90), así los chicos de afuera se comparan bien con los argentinos.
// Un chico precoz lo alcanza hasta 3 años antes.
export const CRECIMIENTO_POR_EDAD = [
  [9, 0.27], [10, 0.34], [11, 0.41], [12, 0.5], [13, 0.59], [14, 0.66], [15, 0.72], [16, 0.77], [17, 0.82], [18, 0.87],
  [19, 0.9], [20, 0.94], [22, 0.98], [25, 1],
];

// Declive y retiro de los de afuera (lista liviana y selecciones): desde declive pierden nivel por año; desde
// retiroDesde la chance de retiro crece por año hasta retiroSeguro.
export const CARRERA_DE_AFUERA = {
  declive: { desde: 30, porAnio: 0.6, desdeFuerte: 34, porAnioFuerte: 1.2 },
  retiroDesde: 29, chancePorAnio: 0.06, retiroSeguro: 40,
  // Chicos que dejan al terminar la etapa juvenil si no llegan al nivel del circuito.
  abandonoJuvenil: { edad: 19, chance: 0.35 },
  // Cuánto se acerca cada año el nivel al que le corresponde por edad y techo, y su ruido.
  acercamiento: 0.7, ruido: 1,
};
