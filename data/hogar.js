// La pareja y los hijos del usuario (v0.177.0, engine/carrera/hogar.js): cuánto cuesta descuidarlos, cuándo se habla de tener un hijo, el embarazo y los textos.

export const HOGAR = {
  relacionInicial: 70,
  // Cuánto se mueve cada relación en una semana según los momentos en familia: ninguno, uno, o dos y más. De novios se enfría menos.
  semana: { sinTiempo: -1.5, sinTiempoDeNovios: -1, conUno: 0.5, conDos: 1.5 },
  // Cuántos momentos vale la acción del entrenador y una semana de vacaciones.
  momentos: { accionDelEntrenador: 2, vacaciones: 3 },
  crisisDesde: 30, // con la relación por debajo, lo plantea
  mejoraPorHacerTiempo: 20,
  hijos: {
    edadMinima: 24, edadMaxima: 42, maximo: 3,
    // Desde la v0.178.0: cada hijo cuesta por semana y ocupa un lugar de la casa mientras vive con él.
    gastoSemanal: 12000, enCasaHasta: 22,
    costoDelNacimiento: 500000, estresDelNacimiento: 8, // pesos de 2026
    // Semanas hasta que se habla del tema: desde que conviven, después de un "todavía no" y después de un nacimiento.
    preguntaTras: { convivir: 52, todaviaNo: 78, nacimiento: 104 },
    // El bebé llega estas semanas después de decidirlo.
    llegaEn: [39, 51],
  },
  // La jugadora embarazada, en semanas alrededor del parto: deja de competir antes, para después y vuelve de a poco.
  embarazo: { paraAntes: 20, paraDespues: 16, vuelta: 12 },
  estados: [{ desde: 75, texto: 'Muy bien' }, { desde: 50, texto: 'Bien' }, { desde: 30, texto: 'Distante' }, { desde: 0, texto: 'En crisis' }],
  textos: {
    licencia: 'No compite por el embarazo: el ranking se le guarda',
    sinFamilia: 'Todavía no tiene pareja ni hijos',
    sinLugar: ' En casa no hay lugar para otro: van a estar apretados hasta que sumen un lugar.',
  },
};
