// El equipo personal del jugador (v0.132.0; lo usa engine/carrera/equipoPersonal.js): un entrenador y un sparring que trabajan solo para él y paga de su bolsillo. Los sueldos van
// en pesos de 2026 y son caros a propósito: es en lo que gasta la plata un jugador con marcas. Calibrado midiendo a los mismos jugadores con y sin equipo.

export const EQUIPO_PERSONAL = {
  edadMinima: 16,
  semanasParaContratar: 8, // de su sueldo que hay que tener guardadas
  semanasDelTecho: 104, // lo que tarda en correrle el techo todo lo que da
  /** entrenador y sparring: sus niveles (se usan si son mejores que los del club); techo: cuánto se le corre; enPartido: niveles que suma en cada partido. */
  niveles: {
    enFormacion: { nombre: 'Equipo en formación', sueldoSemanal: 96000, entrenador: 70, sparring: 75, techo: 0.01, enPartido: 0.3, efecto: 'Un entrenador joven y un sparring de segunda para vos solo' },
    conExperiencia: { nombre: 'Equipo con experiencia', sueldoSemanal: 230000, entrenador: 82, sparring: 85, techo: 0.02, enPartido: 0.6, efecto: 'Un entrenador que ya formó jugadores de primera y un sparring que te exige' },
    elite: { nombre: 'Equipo de élite', sueldoSemanal: 577000, entrenador: 95, sparring: 100, techo: 0.03, enPartido: 1, efecto: 'Gente que trabajó con los mejores del mundo: lo que necesitás para pelear afuera' },
  },
};
