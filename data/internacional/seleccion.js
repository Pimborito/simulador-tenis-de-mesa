// Selección Argentina: categorías, selectivos y cuerpo técnico nacional. Reglamento FATM de Selectivos 2026 para
// eventos 2027 y decisiones del 11/12/2026 (registro del proyecto: Decisiones y Mundo real). Se edita sin tocar la
// lógica (engine/internacional/seleccion.js).

// Categorías de la Selección, con la edad máxima en el año de los eventos (todos cumplen años en enero): un Sub-15
// del año tiene 14 o menos. rankingNacional: la categoría del Ranking Nacional que convoca al selectivo;
// listaMundial: la lista del ranking mundial que siembra los torneos de afuera (null: no hay ranking mundial).
// fecha: el selectivo (mes-día), que arma la Selección del año siguiente. El de Mayores no tiene fecha confirmada
// (supuesta: noviembre, después del Panamericano).
export const CATEGORIAS_SELECCION = {
  sub11: { nombre: 'Sub-11', edadMaxima: 10, rankingNacional: 'sub11', listaMundial: null, fecha: '12-05' },
  sub13: { nombre: 'Sub-13', edadMaxima: 12, rankingNacional: 'sub13', listaMundial: null, fecha: '12-05' },
  sub15: { nombre: 'Sub-15', edadMaxima: 14, rankingNacional: 'sub15', listaMundial: 'sub15', fecha: '12-05' },
  sub19: { nombre: 'Sub-19', edadMaxima: 18, rankingNacional: 'sub19', listaMundial: 'sub19', fecha: '08-15' },
  mayores: { nombre: 'Mayores', edadMaxima: null, rankingNacional: 'tc', listaMundial: 'mayores', fecha: '11-21' },
};

// Selectivos (reglamento, secciones 2 a 5):
// - plazas: lugares en la Selección de cada categoría y rama (Sub-19 y Mayores, a confirmar por la FATM: 4 como las
//   demás). Los pases directos (oro o plata individual en el Sudamericano o el Panamericano del año, si siguen en la
//   categoría) ocupan plaza.
// - convocados: 8 al selectivo, sin contar los pases directos: los primeros del Ranking Nacional (porRanking) y los
//   que elige el cuerpo técnico (el resto). La lista se cierra unas semanas antes (30 a 40 días), con
//   el ranking de ese momento; los que después no pueden ir dejan su lugar a las reservas.
// - Hasta 3 selectivos por eliminación simple: el que gana clasifica y no juega los siguientes. Con menos plazas se
//   juegan menos (una plaza siempre queda para los puntos, salvo que haya una sola). Los puntos de cada selectivo
//   (finalista, semifinalista, cuartos) definen la última plaza y los suplentes.
// - Siembra: el primero por Rating FATM; los siguientes por los puntos acumulados (y el Ranking Nacional).
// - Desempate en puntos: entre dos, el partido entre ellos y después el ranking; entre tres o más, el ranking.
export const SELECTIVOS = {
  plazas: { sub11: 4, sub13: 4, sub15: 4, sub19: 4, mayores: 4 },
  convocados: 8,
  porRanking: 5,
  maximoSelectivos: 3,
  puntosPorRonda: { 2: 18, 3: 13, 4: 9 }, // nivel en la llave (2 final, 3 semifinal, 4 cuartos) → puntos
  suplentes: 2,
  semanasDeAnticipacion: 5, // con el ranking de esa semana se cierra la lista (v0.109.0)
  reservas: 8, // los que siguen en la lista, por si alguno no puede ir
  mejorDe: 5,
};

// Cuerpo técnico nacional (una IA): mira el nivel que ve, el potencial de los jóvenes y el Rating FATM, con algo de
// criterio propio (ruido, en niveles).
export const CUERPO_TECNICO = {
  pesoPotencial: 0.35, // por cada nivel de techo por encima del nivel actual, en los menores de 19
  pesoRating: 0.3, // parte del valor que sale del Rating FATM (pasado a niveles) en lugar del nivel
  ruido: 2.5,
};
