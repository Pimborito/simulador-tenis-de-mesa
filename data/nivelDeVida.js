// El nivel de vida del entrenador (v0.100.0; lo usa engine/entrenador/nivelDeVida.js): su estrés, dónde vive, si tiene auto y las vacaciones. Los precios van en
// pesos de 2026 y son supuestos. El estrés se calibra para que una carrera normal casi nunca pase de `alto`: solo quien se exige de más o anda sin plata.

export const ESTRES_DEL_ENTRENADOR = {
  alto: 75, // desde acá trabaja peor
  aflojarDesde: 60, // desde acá conviene dejar un rato libre (v0.112.0: lo miran la propuesta de la semana y el decisor)
  accionesDeMenos: 1,
  deBase: 15, // adonde vuelve solo
  vuelta: 0.07, // la parte de lo que le sobra que se va cada semana
  /** Cuánto suma la semana según la parte de su tiempo que gastó (se interpola). */
  porTiempoGastado: [[0.4, -2], [0.7, 0], [1, 3.5]],
  porTorneo: 0.8, maximoPorTorneos: 3, // cada competencia a la que va
  enRojo: 4,
  clubEnApuros: 3,
  /** Cómo se cuenta: [hasta, clave, texto]. */
  estados: [[30, 'tranquilo', 'Tranquilo'], [55, 'normal', 'Con el ritmo de siempre'], [75, 'cargado', 'Cargado'], [101, 'alto', 'Pasado de vueltas']],
};

export const VIVIENDAS = {
  /** La parte de la vida diaria que es el alquiler: el dueño no la paga. */
  parteDelAlquiler: 0.4,
  valorDeReventa: 0.92,
  alquiler: { nombre: 'Alquilar', precio: 0, gastoSemanal: 0, estres: 0 },
  departamento: { nombre: 'Departamento propio', precio: 45e6, gastoSemanal: 14000, estres: -0.5 },
  casa: { nombre: 'Casa propia', precio: 95e6, gastoSemanal: 24000, estres: -1 },
};

export const AUTO = {
  nombre: 'Auto', precio: 16e6, gastoSemanal: 14000, valorDeReventa: 0.75,
  viajes: 0.5, // multiplica lo que cuestan los viajes a competencias y a ver chicos
  estresDeLosTorneos: 0.5, // y lo que lo cansan las competencias
};

export const VACACIONES = { precio: 1200000, estres: -30 };

export const TEXTOS_DEL_NIVEL_DE_VIDA = {
  causas: {
    tiempo: 'El trabajo de la semana', torneos: 'Las competencias', enRojo: 'La cuenta en rojo', clubEnApuros: 'Tu club en apuros', vivienda: 'Tu casa', vacaciones: 'Las vacaciones', vuelta: 'El tiempo que pasa',
  },
  efectos: {
    alquiler: 'El alquiler está incluido en la vida diaria', departamento: 'Dejás de alquilar y llegás más tranquilo a la semana', casa: 'Dejás de alquilar y es donde mejor descansás',
    auto: 'Los viajes te salen la mitad y las competencias te cansan menos', vacaciones: 'Una semana sin trabajar que te saca mucho estrés: una vez por año',
  },
};
