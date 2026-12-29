// Estudiar y trabajar (v0.117.0; ver engine/carrera/estudioYTrabajo.js): desde los 18, el estudio y el trabajo son dos cosas separadas que se cambian
// cuando uno quiera, cada una en nada, medio o completo. Los números son inventados y se calibran midiendo vidas con cada carrera y sin estudiar.

const LUNES_A_VIERNES = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes'];

/** Cómo se llama cada cosa que ocupa franjas fijas (`dedicacion`: ninguna). */
export const OCUPACIONES = {
  escuela: { nombre: 'Escuela' }, facultad: { nombre: 'Facultad' }, trabajo: { nombre: 'Trabajo' }, dedicacion: { nombre: 'Dedicarse de lleno' },
};

/** Los ritmos, de menos a más. `accionesDeEntrenador`: lo que le saca por semana al entrenador, que no tiene franjas. */
export const RITMOS = {
  nada: { estudio: 'No estudiar', trabajo: 'No trabajar', accionesDeEntrenador: 0 },
  medio: { estudio: 'Facultad a medio ritmo', trabajo: 'Medio trabajo', accionesDeEntrenador: 1 },
  completo: { estudio: 'Facultad', trabajo: 'Trabajo', accionesDeEntrenador: 2 },
};

/** De principal, el otro trabajo le saca más tiempo que de ayudante. */
export const ACCIONES_DEL_TRABAJO_DEL_PRINCIPAL = 2;

/** Las franjas fijas de cada combinación `estudio+trabajo` (las dos completas no entran en la semana). El fin de semana queda siempre libre. */
export const FRANJAS_FIJAS = {
  'nada+nada': {},
  'medio+nada': { facultad: { manana: ['lunes', 'miercoles', 'viernes'] } },
  'completo+nada': { facultad: { manana: LUNES_A_VIERNES, tarde: ['martes'] } },
  'nada+medio': { trabajo: { manana: ['lunes', 'martes', 'miercoles', 'jueves'] } },
  'nada+completo': { trabajo: { manana: LUNES_A_VIERNES, tarde: ['martes', 'jueves'] } },
  'medio+medio': { facultad: { manana: ['lunes', 'miercoles', 'viernes'] }, trabajo: { manana: ['martes', 'jueves'], tarde: ['martes', 'jueves'] } },
  'completo+medio': { facultad: { manana: LUNES_A_VIERNES, tarde: ['martes'] }, trabajo: { tarde: ['lunes', 'miercoles', 'jueves', 'viernes'] } },
  'medio+completo': { facultad: { noche: ['lunes', 'miercoles', 'viernes'] }, trabajo: { manana: LUNES_A_VIERNES, tarde: ['martes', 'jueves'] } },
};

/** Cuántas franjas de estudio lleva una carrera: unos 5 años a ritmo completo (6 por semana) y unos 10 a medio (3). */
export const FRANJAS_DE_LA_CARRERA = 1500;

/**
 * Las carreras y lo que da el título. En `efectos`, lo que multiplica (1 = nada) o suma (`nivelDeProfe`):
 *   darClases y trabajo      lo que paga la franja
 *   riesgoDeLesion           el riesgo de lesión del jugador; `recuperacion`: cuánto acorta por semana una lesión (como la kinesiología y con sus topes)
 *   cursos                   lo que cuesta cada módulo del curso de entrenador
 *   nivelDeProfe             niveles que suma como profe
 *   riesgoDeSusAlumnos       el riesgo de lesión de los alumnos que entrenan con él
 *   gastosDelClub            el alquiler, el mantenimiento y los servicios del club propio; `auspicios`: lo que pagan
 *   negocios                 lo que dejan la reventa de material y su TMT
 *   trabajoDeEntrenador      lo que gana por semana, siendo entrenador, con medio trabajo de lo suyo (pesos de 2026)
 */
export const CARRERAS = {
  educacionFisica: {
    nombre: 'Profesorado de Educación Física', titulo: { m: 'profesor de Educación Física', f: 'profesora de Educación Física' },
    deJugador: 'Las clases que das se pagan un 50 % más.', deEntrenador: 'Los cursos de entrenador te cuestan la mitad y sos mejor profe.',
    efectos: { darClases: 1.5, cursos: 0.5, nivelDeProfe: 5 },
  },
  kinesiologia: {
    nombre: 'Kinesiología', titulo: { m: 'kinesiólogo', f: 'kinesióloga' },
    deJugador: 'Te lesionás menos y volvés antes de una lesión.', deEntrenador: 'Tus alumnos se lesionan menos.',
    efectos: { riesgoDeLesion: 0.85, recuperacion: 0.25, riesgoDeSusAlumnos: 0.85 },
  },
  administracion: {
    nombre: 'Administración', titulo: { m: 'licenciado en Administración', f: 'licenciada en Administración' },
    deJugador: 'El trabajo te paga un 25 % más.', deEntrenador: 'La reventa de material y tu TMT te dejan un 25 % más. Con club propio, además gasta un 10 % menos en el local y sus auspicios pagan un 15 % más.',
    efectos: { trabajo: 1.25, negocios: 1.25, gastosDelClub: 0.9, auspicios: 1.15 },
  },
  otra: {
    nombre: 'Una carrera fuera del deporte', titulo: { m: 'profesional', f: 'profesional' },
    deJugador: 'El trabajo te paga un 60 % más.', deEntrenador: 'Podés tener un medio trabajo de lo tuyo: te ocupa poco de ayudante y el doble de principal.',
    efectos: { trabajo: 1.6, trabajoDeEntrenador: 60000 },
  },
};

export const TEXTOS_DE_ESTUDIO = {
  motivos: {
    edad: 'Todavía vas a la escuela', dosCompletos: 'Las dos cosas completas no entran en la semana', faltaCarrera: 'Elegí qué carrera estudiar',
    yaRecibido: 'Ya tenés ese título', deEntrenador: 'De entrenador solo podés tener medio trabajo, y con un título de una carrera fuera del deporte',
  },
  aporte: {
    baja: 'Si dejás de estudiar, tu familia te baja el aporte de {hoy} a {monto} por semana.',
    devuelve: 'Si volvés a estudiar, tu familia te vuelve a poner el aporte entero: de {hoy} a {monto} por semana.',
  },
  enPausa: 'Viviendo afuera, la facultad y el trabajo quedan en pausa.',
};
