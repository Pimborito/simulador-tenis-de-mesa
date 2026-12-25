// Los torneos que vienen y la plata para ir (v0.125.0; ver engine/carrera/torneosQueVienen.js): hasta dónde se mira, cuándo avisa el profe y cómo se cuenta.

export const TORNEOS_QUE_VIENEN = {
  semanas: 8, // cuántas se miran, desde la que viene
  avisaElProfe: 4, // desde cuántas semanas antes dice que hay que guardar para un torneo importante
  redondeo: 1000, // lo que puede gastar por semana se redondea para abajo a esto
  /** Cómo llega con la plata: las claves de `comoLlega`. */
  textos: {
    alcanza: 'Así como venís, te alcanza.',
    guardando: 'Así como venís no llegás: para ir, {tope}.',
    noLlega: 'Aunque guardes todo no te alcanza: llegarías con {tendria}.',
  },
  /** Lo que puede gastar por semana, dentro de una frase. */
  tope: { nada: 'no gastes en clases ni salidas', hasta: 'no gastes más de {monto} por semana en clases y salidas' },
};
