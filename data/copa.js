// Copa de Clubes del juego (decisiones del 10/12/2026 en el registro del proyecto): organización de la Copa
// de Clubes 2026 de FeTeMBA, adaptada a los 21 clubes del mundo, con el sistema de juego de la Superliga
// 2022/2023 (data/series.js). Es lo que dice el rumor de la vuelta al formato viejo. Las fechas están en
// data/calendario.js; la zona de cada club, en data/clubes.js (zonaCopa).

// Zonas geográficas de la Etapa 1 (en la realidad son 4; en el juego, 3 de 7 clubes).
export const ZONAS_COPA = {
  norte: 'Zona Norte',
  sur: 'Zona Sur',
  oeste: 'Zona Oeste',
};

// Llaves del final del torneo: la Etapa 2 arma una zona por llave (A con los 1ros y 2dos de cada zona
// geográfica, B con los 3ros y 4tos, C con los 5tos y 6tos) y cada llave tiene su play-off y su podio.
export const LLAVES_COPA = ['A', 'B', 'C'];

export const FORMATO_COPA = {
  porLlaveDesdeCadaZona: 2, // de cada zona geográfica, 2 equipos a cada zona de la Etapa 2
  directoASemis: 2, // 1ro y 2do de cada zona de la Etapa 2 van directo al play-off de su llave
  // Reclasificación: el 3ro y el 4to de una zona contra el 2do y el 1ro de la de abajo, de local el de
  // arriba. El ganador entra al play-off de arriba como 3ro o 4to; el perdedor, al de abajo como 1ro o 2do.
  // El 3ro y el 4to de la Zona C entran a su play-off sin reclasificar. El 5to y el 6to quedan afuera.
  cruces: [[3, 2], [4, 1]],
  playoff: 4, // semifinales 1ro-4to y 2do-3ro, final y 3er puesto en las tres llaves
};

// Inscripción de cada año: los 17 clubes que jugaron la Copa 2026 se anotan siempre; los otros 4, a veces.
export const INSCRIPCION_COPA = { habitual: 1, ocasional: 0.4, ninguna: 0 };

// El capitán anota hasta 6 jugadores para cada serie (los mejores que pueden ir; si el club es formador,
// a veces deja un lugar para un chico con futuro). Si no llegan 3, el club da W.O.
export const CONVOCATORIA_COPA = { anotados: 6 };

// Reemplazos (A', B', C'): el capitán saca al titular si está lesionado, o muy cansado y el suplente no es
// mucho peor (rinde a lo sumo tantos niveles menos).
export const REEMPLAZO = { cansancioMaximo: 70, nivelesDeDiferencia: 3 };

// Fogueo (idea del usuario: en la Superliga los clubes hacían jugar a los chicos con futuro cuando la serie
// ya estaba definida). Chico con futuro: hasta 19 años con talento o techo altos. Cada club tiene un perfil
// formador (de 0 a 1, al azar al crear el mundo): la chance de anotar al chico y de ponerlo en un single
// que ya no define nada. El chico aprende más que en un partido común.
export const FOGUEO = {
  edadMaxima: 19,
  talentoMinimo: 1.05,
  techoMedioMinimo: 65,
  perfilFormador: [0.15, 0.9],
  factorExperiencia: 2,
};
