// W.O. (no presentarse) y abandonos, según la normativa de FeTeMBA y lo que contó el usuario (10/12/2026):
// - Es poco frecuente: hay fechas sin ninguno.
// - Causas: sobre todo lesión o enfermedad; después, no llegar a horario (tráfico); y algunos dan W.O. en el
//   último partido de zona cuando ya no pueden pasar (más en la Liga de Equipos que en las Súper Series).
// - El ausente pierde los puntos (salvo con certificado médico dentro de las 24 h) y el rival los gana como
//   un partido ganado 3-0 o 4-0 con sets 11-0. En la Carrera de Campeones, quien da W.O. suma 1 punto.
// - Abandono a mitad de partido: gana el otro; el set en juego se cierra a 11 para el que sigue y los que
//   faltan se completan 11-0.
// - La inscripción se paga igual; sin aviso, en algunos casos se cobra el doble (INSCRIPCION_CON_WO en data/economia.js).
// Las chances se calibran con pruebas/carreras.js (W.O. y abandonos por fecha).

export const MOTIVOS_WO = {
  lesion: { nombre: 'Lesión', certificable: true },
  enfermedad: { nombre: 'Enfermedad', certificable: true },
  tarde: { nombre: 'No llegó a horario', certificable: false },
  sinChances: { nombre: 'Último partido de zona sin chances', certificable: false },
  // Representando a la Selección (torneo continental, circuito o selectivo): justificado, no pierde puntos.
  seleccion: { nombre: 'Con la Selección', certificable: true, justificado: true },
  // En un torneo internacional por su cuenta (un WTT): avisó antes, justificado.
  torneoInternacional: { nombre: 'En un torneo internacional', certificable: true, justificado: true },
  // El usuario eligió ir a un torneo abierto en vez de jugar con su equipo (v0.95.0).
  otroTorneo: { nombre: 'En otro torneo', certificable: false },
  // Se fue a vivir a Europa con el semestre empezado (sigue en la lista de su equipo de la Liga): justificado.
  viveAfuera: { nombre: 'Vive afuera', certificable: true, justificado: true },
};

export const CHANCES_WO = {
  // Enfermedad: por jugador anotado y por fecha.
  enfermedad: 0.0006,
  // Llegar tarde: base más un extra por km de distancia al centro (la mayoría de las sedes están en CABA).
  // Solo se pierde el primer partido.
  tardeBase: 0.0004,
  tardePorKm: 0.00003,
  // Con lesión o enfermedad, la mayoría presenta certificado y no pierde puntos.
  certificado: 0.85,
  // De quienes se lesionan en la semana del torneo, cuántos ya estaban anotados (cerró la inscripción);
  // el resto directamente no se anota.
  lesionTrasInscripcion: 0.35,
  // Un lesionado de la semana del torneo juega igual según la gravedad (el resto da W.O.).
  juegaLesionado: { leve: 0.85, media: 0.4, grave: 0 },
  // W.O. en el último partido de zona sin chances: base por la dedicación (1 a 5): (6 - dedicación) / 3 × base.
  sinChancesBase: 0.015,
  // Liga de Equipos (v0.24, dato del usuario: pasa más seguido que en las Súper Series): un equipo que ya no puede
  // pasar la zona da W.O. en su última serie con esta chance (no el del jugador del usuario: lo decide él).
  equipoSinChances: 0.12,
};

export const ABANDONO = {
  // Chance de lesionarse en un punto, por jugador; sube con el cansancio, la propensión y los sets jugados.
  lesionPorPunto: 0.000003,
  // Chance de abandonar al lesionarse, según la gravedad (si sigue, juega con la penalidad por lesión).
  abandona: { leve: 0.3, media: 0.85, grave: 1 },
};
