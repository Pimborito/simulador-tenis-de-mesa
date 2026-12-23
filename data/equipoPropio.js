// El equipo propio del entrenador principal (v0.99.0; lo usa engine/entrenador/equipoPropio.js): gente que contrata él, cobra por semana de su bolsillo y va con
// él de club en club. Los sueldos van en pesos de 2026. Los números son inventados y se calibran midiendo al mismo grupo con equipo y sin equipo.

export const EQUIPO_PROPIO = {
  /** Para contratar hay que tener guardadas estas semanas del sueldo. */
  semanasParaContratar: 4,
  asistente: {
    nombre: 'Asistente', sueldoSemanal: 90000, acciones: 2,
    efecto: 'Te saca trabajo de encima: tenés 2 acciones más por semana',
  },
  preparador: {
    nombre: 'Preparador físico', sueldoSemanal: 70000,
    riesgoLesion: 0.7, // multiplica el riesgo de lesión de los alumnos
    recuperacion: 1.15, // y lo que recuperan de cansancio cada semana
    semanasDeCuidado: 2, // cuánto dura lo de cada semana: la del entrenamiento y los partidos que siguen
    efecto: 'Tus alumnos se lesionan menos y se recuperan antes del cansancio',
  },
  analista: {
    nombre: 'Analista de video', sueldoSemanal: 60000,
    videos: 1.5, // multiplica lo que rinde cada video
    alumnosDeMas: 2, // y cada video que hace el entrenador se lo prepara también a estos otros, los que más lo necesitan
    cumplePlan: 0.1, // lo que suma a la chance de que un alumno cumpla el plan
    efecto: 'Cada video tuyo rinde más y le sirve también a otros 2 alumnos, y todos cumplen mejor el plan en los partidos',
  },
};

/** Los puestos, en el orden en que se muestran. */
export const PUESTOS_DEL_EQUIPO = ['asistente', 'preparador', 'analista'];
