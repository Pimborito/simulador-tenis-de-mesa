// La semana que arma el profe (v0.81): cuánto entrena el jugador según su edad y cómo cambia la semana según cómo lo ve el profe.
// Lo que hace el motor está en engine/carrera/planDelProfe.js. El profe ve al jugador con el ruido y el carácter de los consejos
// (data/consejos.js), así que el plan no es perfecto: uno exigente puede no ver que está fundido.

export const PLAN_DEL_PROFE = {
  // Sesiones de una semana normal desde cada edad: club (hasta los turnos que tenga el club), físico y por cuenta propia.
  sesiones: [
    { desde: 0, club: 3, fisico: 0, porCuenta: 0 },
    { desde: 10, club: 4, fisico: 0, porCuenta: 0 },
    { desde: 13, club: 5, fisico: 1, porCuenta: 0 },
    { desde: 35, club: 4, fisico: 1, porCuenta: 0 },
  ],
  // Lo que se suma a quien se dedica de lleno y todavía no es veterano (tiene las mañanas libres).
  extraConDedicacion: { hasta: 34, club: 1, fisico: 1, porCuenta: 1 },
  // Lo que se suma en las vacaciones de la escuela, que dejan las mañanas libres (v0.121.0).
  extraEnVacaciones: { desde: 13, fisico: 1, porCuenta: 1 },
  minimoDeClub: 2, // sin lesión, menos que esto en el club no baja (con menos de 2 sesiones se pierde nivel)
  // Cada modo de semana. `parte`: cuántas de las sesiones de una semana normal; `pico`: hasta dónde puede llegar la carga contra la
  // habitual (para no saltar de golpe); `descansos`: franjas de descanso; `finDeSemana`: si entrena sábado y domingo.
  modos: {
    normal: { parte: 1, intensidad: 'normal', pico: 1.3, descansos: 2, finDeSemana: true },
    ritmo: { parte: 1.2, intensidad: 'normal', pico: 1.35, descansos: 1, finDeSemana: true },
    torneo: { parte: 0.7, intensidad: 'normal', pico: 0.85, descansos: 3, finDeSemana: false },
    cansado: { parte: 0.8, intensidad: 'suave', pico: 0.8, descansos: 4, finDeSemana: false },
    fundido: { parte: 0.4, intensidad: 'suave', pico: 0.5, descansos: 6, finDeSemana: false },
    volviendo: { parte: 0.6, intensidad: 'suave', pico: 0.6, descansos: 4, finDeSemana: false },
    lesionado: { parte: 0, intensidad: 'suave', pico: 0, descansos: 6, finDeSemana: false },
  },
  semanasParaLlegarFresco: 1, // con un torneo importante a esta distancia o menos y algo de cansancio, baja la carga
  cansancioParaLlegarFresco: 40,
  // Usar el plan tal cual hace que cumpla los consejos sin pensarlo: por eso suma menos a la relación que seguirlos por su cuenta.
  relacionPorConsejoSeguido: 0.5,
  // Las salidas con amigos que se sugieren (v0.91.0; se pagan): en qué noches, cuántas por semana y cuántas si lo ve estresado.
  salidas: { noches: ['sabado', 'domingo'], normal: 1, conEstres: 2 },
  // Lo que el jugador ya tiene comprometido en su semana y el profe no toca.
  compromisos: ['darClases', 'manoEnElClub', 'estudiar', 'publicar', 'familia'],
  // Para la franja por cuenta propia: el ejercicio de cada estilo cuando no hay nada flojo que trabajar.
  porCuentaPorEstilo: { atacante: 'multibolaDerecha', allround: 'multibolaReves', defensor: 'canastoSaques' },
};

// Lo que dice el profe. {torneo}, {cuando}, {zona}, {atributo}, {ejercicio} y {n} se llenan con los datos de la semana; {o} concuerda con
// el jugador o la jugadora (o/a).
export const TEXTOS_DEL_PLAN = {
  presentacion: {
    exigente: 'Esta es tu semana. Cumplila.',
    equilibrado: 'Te armé la semana. Si algo no te cierra, lo cambiamos.',
    contenedor: 'Te armé una semana pensando en cómo venís. Fijate si te queda cómoda.',
  },
  modo: {
    normal: 'Semana normal: entrenamiento parejo y tiempo para despejarte.',
    ritmo: 'Te falta ritmo para {torneo}: sumé trabajo en la mesa.',
    torneo: '{torneo} es {cuando}: bajé la carga y dejé libre el fin de semana para que llegues fresc{o}.',
    cansado: 'Te veo cansad{o}: sesiones suaves y más descanso.',
    fundido: 'Te veo fundid{o}: lo mínimo en la mesa y a descansar.',
    volviendo: 'Estás volviendo de una lesión: poca carga y todo suave.',
    lesionado: 'Con la lesión ({zona}) no se entrena: a descansar y recuperarte.',
  },
  debilidad: 'Te falta trabajar {atributo}: va {ejercicio}.',
  video: 'Una franja de análisis de video para leer mejor los partidos.',
  estres: 'Te veo cargad{o}: puse una charla conmigo y tiempo para despejarte.',
  fueraDeTurno: 'El club no tiene más turnos que te sirvan: completé por tu cuenta.',
  cargaDeAPoco: 'Venís con poca carga: subimos de a poco para no lesionarte.',
  vacaciones: 'Estás de vacaciones de la escuela: sumé algo de trabajo a la mañana.',
  compromisos: 'Dejé en su lugar lo que ya tenías comprometido.',
  publicar: 'Te guardé lugar para las publicaciones que pide tu marca.',
  familia: 'Te dejé un rato para estar en familia.',
};

// El aviso del profe (v0.81.1) cuando la semana que armó una vez ya no va con cómo está el jugador. Con `normal` y `ritmo` el texto depende de por qué
// era distinta la que quedó puesta (`alVolver`). Un torneo que se acerca no avisa: hay uno semana por medio y de eso ya hablan los consejos.
export const AVISOS_DEL_PLAN = {
  alVolver: {
    cansado: 'Ya te veo descansad{o} y seguís con la semana suave. ¿Te la armo de nuevo?',
    fundido: 'Ya te veo recuperad{o} y seguís con la semana de descanso. ¿Te la armo de nuevo?',
    volviendo: 'Ya estás para entrenar normal y seguís con la semana de vuelta. ¿Te la armo de nuevo?',
    lesionado: 'Ya no estás lesionad{o} y seguís con la semana de reposo. ¿Te la armo de nuevo?',
    torneo: 'Seguís con la semana que te armé para llegar fresc{o} al torneo. ¿Te la armo de nuevo?',
  },
  cansado: 'Te veo cansad{o} para la semana que tenés puesta. ¿Te armo una más suave?',
  fundido: 'Te veo fundid{o} y la semana que tenés puesta no te deja recuperar. ¿Te armo otra?',
  volviendo: 'Estás volviendo de una lesión y la semana que tenés puesta no es para eso. ¿Te armo una de a poco?',
  lesionado: 'Estás lesionad{o} y la semana que tenés puesta no es para eso. ¿Te armo una de recuperación?',
};

// Lo que el profe sugiere y se paga aparte: el jugador decide si lo suma.
export const SUGERENCIAS_DEL_PLAN = {
  kinesiologia: 'La kinesiología te acorta la vuelta y te protege.',
  psicologo: 'Una sesión con el psicólogo te bajaría el estrés.',
  preparador: 'Con el preparador, el físico te rinde más.',
  clase: 'Una clase particular para trabajar {atributo}.',
  amigos: 'Una salida con amigos te despeja más que quedarte en casa.',
  amigosConEstres: 'Juntarte con amigos te bajaría el estrés.',
};
