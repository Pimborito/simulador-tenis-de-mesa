// Lesiones (v0.24, aprobado por el usuario el 11/12/2026). Las más comunes en el tenis de mesa, según el usuario:
// muñeca, codo, hombro, tobillo y aductor. Cada zona baja los atributos que usa mientras dura la lesión y, en menor
// medida, mientras el jugador vuelve. Quien se lesionó una zona queda con esa zona más débil: más chance de que la
// próxima lesión sea ahí (recaída). Se calibra con pruebas/revisiones/estres-lesiones.js.

// peso: qué tan seguido se lesiona cada zona; atributos: qué baja (en niveles, con la lesión entera).
export const ZONAS_LESION = {
  muneca: { nombre: 'Muñeca', conArticulo: 'la muñeca', peso: 22, atributos: { reves: 14, saque: 10, juegoCorto: 10 } },
  codo: { nombre: 'Codo', conArticulo: 'el codo', peso: 20, atributos: { derecha: 14, reves: 12 } },
  hombro: { nombre: 'Hombro', conArticulo: 'el hombro', peso: 20, atributos: { derecha: 15, saque: 12 } },
  tobillo: { nombre: 'Tobillo', conArticulo: 'el tobillo', peso: 16, atributos: { piernas: 18 } },
  aductor: { nombre: 'Aductor', conArticulo: 'el aductor', peso: 16, atributos: { piernas: 15, resistencia: 12 } },
  otra: { nombre: 'Otra', conArticulo: 'otra parte del cuerpo', peso: 6, atributos: { piernas: 6, derecha: 6, reves: 6 } },
};

// Gravedad: chance, semanas afuera y semanas volviendo (con algo menos de nivel y riesgo de recaída).
export const GRAVEDADES_LESION = {
  leve: { chance: 70, semanas: [1, 2], volviendo: 1 },
  media: { chance: 25, semanas: [3, 6], volviendo: 2 },
  grave: { chance: 5, semanas: [12, 30], volviendo: 5 },
};

// Kinesiología (v0.39): una sesión es una franja de la semana (o una derivación del entrenador a un alumno). Con una lesión, cada
// sesión suma progreso y al llegar a 1 acorta una semana (hasta un máximo por gravedad y sin pasar de 1 semana); volviendo de
// una lesión pasa lo mismo con la vuelta; sana, protege (riesgo de lesión más bajo) esa semana y la siguiente. El precio de la
// sesión está en data/economia.js (PRECIOS.kinesiologia) y el kinesiólogo del club en data/club.js (GASTOS).
export const KINESIOLOGIA = {
  edadMinima: 12,
  progresoPorSesion: 0.5, // una lesión se acorta una semana cada 2 sesiones
  maximoAcortado: { leve: 1, media: 2, grave: 6 }, // semanas que se pueden acortar a una lesión, según su gravedad
  maximoAcortadoVuelta: 2, // y a la vuelta gradual (que siempre dura al menos una semana)
  semanasDeProteccion: 2, // cuánto dura la protección después de una sesión (la semana de la sesión y la siguiente)
  riesgoSana: 0.75, // multiplica el riesgo de lesión mientras está protegido
  riesgoVolviendo: 1.3, // lo mismo volviendo de una lesión (sin kinesiología es LESIONES.riesgoVolviendo)
  sesionesUtilesPorSemana: 3, // las que pasan de acá se pagan pero no suman
};

export const LESIONES = {
  // Parte de la penalidad por zona que queda mientras vuelve.
  penalidadVolviendo: 0.4,
  // Penalidad general (en niveles) además de la de la zona: con una lesión se juega peor en todo.
  penalidadGeneral: 3,
  // Mientras vuelve, el riesgo de lesión se multiplica por esto.
  riesgoVolviendo: 1.8,
  // Cada lesión en una zona suma esto a su peso para la próxima (zona debilitada).
  pesoExtraPorLesionPrevia: 25,
  // Una recaída (otra vez la misma zona) es algo más grave: corre la chance hacia media y grave.
  recaida: { leve: 55, media: 35, grave: 10 },
  // Retiro forzado (solo jugadores del mundo; el del usuario queda para la etapa de carrera): al tener una lesión
  // grave, chance base más por año arriba de la edad y por cada lesión grave anterior.
  // A un chico (antes de `edadMinima`) no le termina la carrera: la vuelta le lleva `vueltaDelChico` veces más (v0.118.0).
  retiroForzado: { edadMinima: 18, vueltaDelChico: 1.5, base: 0.02, desdeEdad: 27, porAnio: 0.012, porGraveAnterior: 0.06, maximo: 0.6 },
  // Ánimo y estrés que mueve una lesión.
  animo: { leve: -8, media: -8, grave: -25 },
  estres: { leve: 4, media: 4, grave: 15 },
};
