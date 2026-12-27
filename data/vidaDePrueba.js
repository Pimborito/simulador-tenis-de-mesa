// Las vidas de prueba (v0.151.0; ver engine/vidaDePrueba/ y api/vidaDePrueba.js): qué se puede cambiar en una, en qué situaciones puede empezar y hasta dónde se puede adelantar.
// Son para probar el juego: nada de esto existe en una vida normal.

export const EDITAR = {
  /** Lo que se puede cambiar, en el orden en que se muestra. `etapas`: en cuáles; los límites que dependen de la partida los pone engine/vidaDePrueba/editar.js. */
  campos: {
    edad: { texto: 'Edad', grupo: 'persona', etapas: ['jugador', 'entrenador'] },
    plata: { texto: 'Plata', grupo: 'persona', etapas: ['jugador', 'entrenador'] },
    seguidores: { texto: 'Seguidores', grupo: 'persona', etapas: ['jugador', 'entrenador'], nota: 'Después se acercan solos a los que le tocan por su fama' },
    estres: { texto: 'Estrés', grupo: 'estado', etapas: ['jugador', 'entrenador'], min: 0, max: 100 },
    cansancio: { texto: 'Cansancio', grupo: 'estado', etapas: ['jugador'], min: 0, max: 100 },
    lesion: { texto: 'Lesión', grupo: 'estado', etapas: ['jugador'] },
    nivel: { texto: 'Nivel', grupo: 'juego', etapas: ['jugador'], min: 5, max: 99, nota: 'Mueve todos los atributos por igual' },
    relacionProfe: { texto: 'Relación con el profe', grupo: 'club', etapas: ['jugador'], min: 0, max: 100 },
    club: { texto: 'Club', grupo: 'club', etapas: ['jugador'] },
    division: { texto: 'División', grupo: 'ranking', etapas: ['jugador'], nota: 'Queda por la mitad de la división' },
    puestoFetemba: { texto: 'Puesto en el ranking de FeTeMBA', grupo: 'ranking', etapas: ['jugador'] },
    puestoNacional: { texto: 'Puesto en el Ranking Nacional', grupo: 'ranking', etapas: ['jugador'], nota: 'Todo Competidor de su rama' },
    puestoMundial: { texto: 'Puesto en el ranking mundial', grupo: 'ranking', etapas: ['jugador'], nota: 'Mayores' },
    prestigio: { texto: 'Prestigio', grupo: 'entrenador', etapas: ['entrenador'], min: 0, max: 100 },
    curso: { texto: 'Nivel del curso de entrenador', grupo: 'entrenador', etapas: ['entrenador'], min: 0, max: 3 },
    cajaDelClub: { texto: 'Caja del club', grupo: 'entrenador', etapas: ['entrenador'] },
  },
  grupos: { persona: 'La persona', estado: 'Cómo está', juego: 'Cómo juega', atributos: 'Atributos', club: 'Su club', ranking: 'Los rankings', entrenador: 'Como entrenador' },
  atributo: { min: 1, max: 99 },
  /** La edad con la que pudo haber empezado la vida, la más grande jugando y cuánta deuda se le puede poner, en márgenes (con más de 2 quiebra). */
  edadDeInicio: 10, edadMaximaJugando: 59, margenesDeDeuda: 2.5,
  plataMaxima: 2e9, // en pesos de 2026
  seguidoresMaximos: 4e6,
  motivos: {
    deOtraEtapa: 'No es de esta etapa', viveAfuera: 'Vive en Europa: no está en un club de acá', sinTabla: 'Todavía no hay nadie en ese ranking', sinClub: 'No tiene club propio',
    numero: 'Tiene que ser un número entre {min} y {max}', opcion: 'Esa opción no existe', semanas: 'Una lesión {gravedad} es de {min} a {max} semanas',
  },
};

/** Las situaciones listas: una vida de prueba nueva que ya empieza ahí. */
export const SITUACIONES = {
  convocado: { texto: 'Convocado a la Selección', descripcion: 'Uno de los mejores del país, titular de la Selección, la semana en que sale la lista del selectivo.' },
  conDeuda: { texto: 'Con deuda', descripcion: 'Debe casi todo lo que le aguantan: no le alcanza para nada que no sea fijo.' },
  ayudante: { texto: 'Ayudante', descripcion: 'Recién pasó a entrenador y es el ayudante de su club.' },
  principal: { texto: 'Entrenador principal', descripcion: 'Dos años de principal, con el curso y el prestigio para tener su club.' },
  clubPropio: { texto: 'Con club propio', descripcion: 'Acaba de abrir su club, con plata en la caja.' },
  porRetirarse: { texto: 'A punto de retirarse', descripcion: 'Entrenador de 59 años, sobre el fin del año en que ya puede retirarse.' },
};

/** Hasta dónde adelantar, además de una semana o una edad: cada hecho del calendario (`tipos` de eventos) o del año. */
export const ADELANTAR = {
  semanasPorVez: { habitual: 8, maximo: 52 },
  hechos: {
    finDeAnio: { texto: 'Fin de año' },
    libroDePases: { texto: 'Libro de pases', tipos: ['libroPases'] },
    ligaEquipos: { texto: 'Fecha de la Liga de Equipos', tipos: ['ligaEquipos'] },
    copaClubes: { texto: 'Fecha de la Copa de Clubes', tipos: ['copaClubes'] },
    campeonatoArgentino: { texto: 'Campeonato Argentino', tipos: ['campeonatoArgentino'] },
    grandSlam: { texto: 'Grand Slam', tipos: ['grandSlam'] },
    listaDelSelectivo: { texto: 'Lista de un selectivo' },
    selectivo: { texto: 'Selectivo de la Selección' },
    torneoDeLaSeleccion: { texto: 'Torneo de la Selección' },
  },
  motivos: { yaPaso: 'Esa fecha ya pasó', terminada: 'La vida terminó', edad: 'Ya tiene esa edad', sinHasta: 'Falta hasta dónde: una semana, una edad o un hecho', masDe: 'Como mucho {anios} años de una vez' },
  aniosDeUnaVez: 60,
  cortes: { cambioDeEtapa: 'Cambió de etapa', terminoLaVida: 'Terminó la vida' },
};

export const VIDA_DE_PRUEBA = {
  motivos: {
    noEsDePrueba: 'Esto es solo para una vida de prueba',
    ranura: 'Una vida de prueba se guarda aparte: no puede ir al lugar de las otras', ranuraDePrueba: 'Ese lugar es solo para la vida de prueba',
  },
};
