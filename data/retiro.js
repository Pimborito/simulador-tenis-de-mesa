// Retiro del entrenador, legado y renacer (v0.31). Todos los números están acá y se ajustan sin tocar la lógica.

// Desde la edad voluntaria puede retirarse cuando quiera; a la obligatoria el juego se lo exige.
export const RETIRO = { edadVoluntaria: 60, edadObligatoria: 75, decisorAutomatico: 65 }; // el decisor de las pruebas se retira a esta edad

// Traspasar el club a un alumno formado: el club pasa a ser suyo sin precio; la caja y los préstamos se arreglan como al vender.
export const TRASPASO = { edadMinimaDelAlumno: 20 };

// Puntaje del legado (para comparar vidas). Cada cosa suma sus puntos; los puestos suman más cuanto mejores.
export const LEGADO = {
  porTitulo: {
    superSeries: 1, tmt: 0.1, interescuelas: 0.5, ligaEquipos: 2, copaClubes: 1, nacionales: 8, abiertos: 4, europa: 6,
    grandSlam: 4, grandSlamEliteB: 1.8, grandSlamCampeonato: 1.4, grandSlamChallenger: 1, grandSlamQually: 0.7, grandSlamPreQually: 0.5, // sus seis llaves (v0.95.0)
  },
  porMedalla: { oro: 6, plata: 3, bronce: 2 },
  puestoMundial: { maximo: 40, escala: 10 }, // maximo / (1 + (puesto - 1) / escala)
  porAlumnoFormado: 3,
  porTituloDeAlumno: 0.2,
  porPrestigio: 0.3, // por punto de prestigio final
  porAnioDeClubPropio: 2,
  porAnioDeEscuelita: 1.5, // por año con clases (v0.102.0)
  porMedallaDeSeleccion: { oro: 0.5, plata: 0.25, bronce: 0.1 }, // las de las delegaciones que dirigió (v0.34; bajadas en v0.37: una delegación gana muchas por torneo)
  porMedallaOlimpicaDeSeleccion: 6, // además, por cada medalla de los Juegos de sus delegaciones (v0.35)
};

// Renacer. 'nuevo': otra persona desde cero. 'heredero': hijo o hija con el apellido, algo de reputación local y una familia
// que sale de lo que dejó (el patrimonio, en pesos de 2026: lo que queda después de pagar las deudas).
export const RENACER = {
  heredero: {
    parteDeLaReputacionLocal: 0.15,
    patrimonioParaFamilia: { media: 3000000, pudiente: 30000000 }, // desde cuánto es de clase media y pudiente; menos, apretada
  },
};
