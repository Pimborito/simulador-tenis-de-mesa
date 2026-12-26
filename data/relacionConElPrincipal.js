// La relación del ayudante con el entrenador principal de su club (v0.140.0; la mueve engine/entrenador/relacionConElPrincipal.js): con cuánto arranca, qué la sube y qué la baja.
// Va de 0 a 100 y cada semana vuelve un poco hacia la inicial, así que cuenta lo que se hace seguido y no una sola vez.

export const RELACION_CON_EL_PRINCIPAL = {
  inicial: 50,
  /** De lo que se llevaba con el profe de jugador, por encima o por debajo de lo normal, con cuánto arranca: si es el mismo o si es otro de un club donde jugó. */
  arranque: { mismoProfe: 0.5, mismoClub: 0.2 },
  /** Cómo están sus alumnos con él, en promedio, para que el principal lo note. */
  alumnos: { bien: 65, mal: 45 },
  /** Desde cuántas semanas seguidas sin ocuparse de ellos se nota: una tranquila no molesta a nadie. */
  semanasSinOcuparse: 3,
  /** Lo que mueve cada cosa en la semana en que pasa. */
  puntos: {
    consejoSeguido: 0.1, consejoIgnorado: -0.2, // cada uno; ignorarlo cuenta cuando enoja (CONSEJOS.seguimiento de data/consejos.js)
    alumnosBien: 0.2, alumnosMal: -0.2, nadaConEllos: -0.2,
    titulo: 0.6, podio: 0.35, // el mejor resultado de la semana; los del TMT y el Interescuelas cuentan como un podio
    acompanar: 0.25, dejarlosSolos: -0.5, // solo si decidió a qué competencias va
    curso: 4, capacitacion: 1.5,
  },
  /** Qué le importa a cada carácter: multiplica lo que mueve cada grupo. Lo que no dice vale igual. */
  caracter: { exigente: { resultados: 1.5, cursos: 1.5, trato: 0.7 }, equilibrado: {}, contenedor: { trato: 1.5, resultados: 0.6 } },
};

/** De qué grupo es cada causa. Las que no están (los consejos, las situaciones con él y el tiempo) valen igual para todos. */
export const GRUPO_DE_LA_CAUSA = {
  alumnosBien: 'trato', alumnosMal: 'trato', nadaConEllos: 'trato', acompanar: 'trato', dejarlosSolos: 'trato', titulo: 'resultados', podio: 'resultados', curso: 'cursos', capacitacion: 'cursos',
};

/** Por qué se movió, para la pantalla. */
export const TEXTOS_DE_LA_RELACION = {
  consejosSeguidos: 'Hiciste lo que te aconsejó', consejosIgnorados: 'No le hiciste caso',
  alumnosBien: 'Tus alumnos están contentos con vos', alumnosMal: 'Tus alumnos no están bien con vos', nadaConEllos: 'Hace semanas que no te ocupás de tus alumnos',
  titulo: 'Un alumno tuyo salió campeón', podio: 'Un alumno tuyo llegó al podio', acompanar: 'Acompañaste a tus alumnos a competir', dejarlosSolos: 'Los dejaste solos en una competencia importante',
  curso: 'Terminaste un nivel del curso', capacitacion: 'Hiciste una capacitación', situacion: 'Lo que pasó entre ustedes', tiempo: 'Con el tiempo, todo vuelve a lo normal',
};
