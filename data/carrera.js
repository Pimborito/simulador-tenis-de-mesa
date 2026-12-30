// Etapa de carrera (v0.25, propuesta aprobada por el usuario el 11/12/2026): arranques de la partida, el profe del club
// (que arma la sesión y escucha o no los pedidos), las clases particulares, la vida alrededor (escuela, facultad,
// trabajo), el libro de pases, el Interescuelas, la recategorización de inactivos y el fin de la etapa de jugador.
// Todo inventado y calibrable sin tocar la lógica (engine/carrera/).

// Arranques de la partida (Diseño > Arranque de la partida). techoMedio: el del jugador del usuario (el del mundo sale
// de TECHO_MEDIO en data/poblacion.js); talento: rango; nivelBase: null = el de su edad (como un chico del mundo).
// De adolescente aprende más rápido (precocidad alta) pero con menos margen; de grande, techo más bajo y el pase a
// entrenador llega antes (ofertas desde más joven).
export const ARRANQUES = {
  deChico: { nombre: 'De chico', edad: 10, techoMedio: [64, 80], talento: [1, 1.25], precocidad: [0.2, 0.5], perfilTmt: 'arranque' },
  deAdolescente: { nombre: 'De adolescente', edad: 15, techoMedio: [60, 74], talento: [1.05, 1.3], precocidad: [0.6, 0.9], perfilTmt: 'arranque' },
  deGrande: { nombre: 'De grande', edad: 20, techoMedio: [48, 62], talento: [0.95, 1.15], precocidad: [0.8, 1], perfilTmt: 'arranque', nivelBase: [14, 22], ofertaEntrenadorDesde: 24, ahorros: 320000 }, // ahorros: un mes de gastos; además empieza trabajando (v0.132.0; ver trabajoAlEmpezar)
  // De ayudante (v0.157.0, idea de Román): arranca ya de entrenador (ver DE_AYUDANTE). Las pantallas lo piden aparte, con sus pasados.
  deAyudante: { nombre: 'De ayudante', edad: 24, edadMaxima: 50, techoMedio: [60, 74], talento: [1, 1.2], precocidad: [0.5, 0.8], perfilTmt: 'arranque', ahorros: 320000 },
};
// Arrancar de ayudante: el pasado de jugador se elige, y cada uno tiene un beneficio y una contra. Son ventajas de arranque, que con los años se compensan jugando.
// nivel: hasta dónde llegó jugando; practica: franjas de clases que ya dio (para los cursos); nivelDeProfe: lo que esas clases le suman como profe; reputacion: la que trae (de ella sale su prestigio); relacionAlumnos y relacionPrincipal:
// puntos sobre lo normal con los que arranca; ahorros: si no, los del arranque; afuera: la parte de la chance de que lo llamen otros clubes durante esos años.
export const DE_AYUDANTE = {
  arranque: 'deAyudante',
  curso: 1,
  pasados: {
    comedor: {
      nombre: 'De barrio', beneficio: 'Tenés mucha práctica enseñando y los chicos te siguen desde el primer día.', contra: 'No te conoce nadie: cuesta reclutar.',
      nivel: 32, practica: 400, nivelDeProfe: 10, reputacion: { local: 0, nacional: 0 }, relacionAlumnos: 15, relacionPrincipal: 0,
    },
    club: {
      nombre: 'De club', beneficio: 'El principal ya te conoce: arrancás llevándote bien con él.', contra: 'Afuera del club no te conoce nadie: los demás tardan en llamarte.',
      nivel: 50, practica: 150, nivelDeProfe: 4, reputacion: { local: 15, nacional: 0 }, relacionAlumnos: 0, relacionPrincipal: 25, afuera: { parte: 0.5, anios: 3 },
    },
    granTorneo: {
      nombre: 'De selección', beneficio: 'Te conocen de jugar: más prestigio y nivel, así que reclutás mejor.', contra: 'Nunca diste clases: los chicos arrancan fríos con vos y te quedaron pocos ahorros.',
      nivel: 74, practica: 0, reputacion: { local: 40, nacional: 40 }, relacionAlumnos: -15, relacionPrincipal: 0, ahorros: 100000,
    },
  },
};


// Dónde empieza (v0.116.0; ver engine/carrera/dondeEmpieza.js). CABA se elige partida como en las zonas de la Copa.
export const ZONAS_DE_CABA = {
  cabaNorte: { nombre: 'CABA Norte', zonaCopa: 'norte' },
  cabaOeste: { nombre: 'CABA Oeste', zonaCopa: 'oeste' },
  cabaSur: { nombre: 'CABA Sur', zonaCopa: 'sur' },
};
export const EMPEZAR = {
  tamanos: [{ clave: 'chico', nombre: 'Chico', hasta: 55 }, { clave: 'mediano', nombre: 'Mediano', hasta: 75 }, { clave: 'grande', nombre: 'Grande', hasta: Infinity }], // por el nivel del club
  edadDeReferencia: 14, nivelDeReferencia: 20,
  // Cómo queda la plata, por lo que sobra cada semana (en pesos de 2026) después de la cuota, el material y la vida. {queda} es ese monto.
  alcance: [
    { clave: 'bien', desde: 60000, texto: 'Te alcanza bien: te quedan unos {queda} por semana para torneos, clases y viajes.' },
    { clave: 'elegir', desde: 30000, texto: 'Vas a tener que elegir a qué torneos ir: te quedan unos {queda} por semana.' },
    { clave: 'justo', desde: 0, texto: 'Vas a andar muy justo: te quedan unos {queda} por semana.' },
    { clave: 'noAlcanza', desde: -Infinity, texto: 'Con lo de tu familia no te alcanza: vas a tener que trabajar.', trabajando: 'Con lo de tu trabajo no te alcanza: vas a tener que trabajar más o gastar de lo ahorrado.' },
  ],
};

// El profe del club arma siempre la sesión (pedido del usuario, 11/12/2026): elige los ejercicios según el estilo que
// forma y su especialidad. Peso de cada ejercicio en la elección (los que no figuran, 1).
export const SESION_DEL_PROFE = {
  ejercicios: 3, // por sesión
  base: ['multibolaDerecha', 'multibolaReves', 'saqueTerceraBola', 'recepcionVariada', 'toqueCortoFlip', 'peloteoIrregular', 'bloqueoContraAtaque', 'canastoSaques', 'trianguloDesplazamiento', 'corteDesdeLejos', 'partidoDesde8a8'],
  porEstilo: {
    atacante: { multibolaDerecha: 2, multibolaReves: 1.6, saqueTerceraBola: 2, corteDesdeLejos: 0.1 },
    allround: { bloqueoContraAtaque: 1.6, peloteoIrregular: 1.4, corteDesdeLejos: 0.4 },
    defensor: { corteDesdeLejos: 4, bloqueoContraAtaque: 1.5, peloteoIrregular: 1.5, multibolaDerecha: 0.6 },
  },
  porEspecialidad: {
    tecnica: { multibolaDerecha: 1.5, multibolaReves: 1.5, toqueCortoFlip: 1.3 },
    fisico: { trianguloDesplazamiento: 2.5, peloteoIrregular: 1.4 },
    tactica: { recepcionVariada: 2, saqueTerceraBola: 1.6, canastoSaques: 1.4 },
    cabeza: { partidoDesde8a8: 3 },
  },
  // Quien tiene un estilo distinto del que forma el profe igual hace algo de lo suyo (el profe lo corrige en los
  // ejercicios libres): peso extra para los ejercicios propios de su estilo.
  propioDelAlumno: { defensor: { corteDesdeLejos: 2.5 }, atacante: { multibolaDerecha: 0.3 }, allround: {} },
};

// Pedidos al profe: el alumno le pide un ejercicio y el profe lo suma a sus sesiones de la semana o no. La chance sale
// de la edad (un chico casi nunca pide; de adulto se escucha mucho más), la relación, el puesto dentro del grupo del club
// (al mejor se lo escucha más) y el carácter del profe. Se decide cada semana.
export const PEDIDOS = {
  porEdad: [[10, 0.02], [13, 0.04], [15, 0.15], [17, 0.3], [19, 0.5], [23, 0.62], [30, 0.7]],
  porRelacion: [[0, 0.3], [30, 0.65], [50, 1], [75, 1.25], [100, 1.45]],
  porPuestoEnElClub: [[0, 0.7], [0.6, 0.9], [0.85, 1.15], [1, 1.4]], // 0 el más flojo del club, 1 el mejor
  porCaracter: { exigente: 0.7, equilibrado: 1, contenedor: 1.2 },
  maximo: 0.95,
  // Si se acepta, en cada sesión de club de la semana uno de los ejercicios del profe pasa a ser el pedido.
  ejerciciosQueOcupa: 1,
  // Insistir: desde la tercera semana seguida de rechazo, cada semana que se sigue pidiendo baja la relación.
  semanasAntesDeMolestar: 2,
  // Los del mundo piden cuando el profe forma otro estilo que el suyo (el ejercicio de su estilo).
  ejercicioPorEstilo: { atacante: 'multibolaDerecha', allround: 'bloqueoContraAtaque', defensor: 'corteDesdeLejos' },
  textos: { // lo que ve el jugador antes de pedir (v0.137.0; ver engine/carrera/pedidoAlProfe.js)
    /** [desde qué chance, cómo se dice], de más a menos. */
    chance: [[0.75, 'Casi seguro que te hace caso'], [0.5, 'Es probable que te haga caso'], [0.25, 'Puede que te haga caso'], [0.08, 'Es difícil que te haga caso'], [0, 'Casi seguro que te dice que no']],
    /** Lo que más le juega en contra, si algo le juega en contra. */
    porQue: {
      edad: 'A tu edad los ejercicios los elige el profe. Con los años te va a escuchar más.',
      relacion: 'Con una mejor relación te escucharía más.',
      puesto: 'Escucha más a los mejores del club.',
      caracter: 'Es de los que prefieren armar la sesión a su manera.',
    },
    insiste: 'Ya te dijo que no {veces} semanas seguidas. Si seguís insistiendo, se desgasta la relación.',
    laSemanaPasada: { si: 'La semana pasada te hizo caso.', no: 'La semana pasada te dijo que no.' },
    motivos: { sinProfe: 'Tu club no tiene profe a quien pedirle', delClub: '{ejercicio} no es un ejercicio del club: el profe no lo da', edad: 'Todavía no tenés edad para {ejercicio}' },
  },
};

// Relación con el profe del club (0 a 100). La del usuario se mueve; la de los del mundo queda en la que arrancan.
export const RELACION_PROFE = {
  inicial: 50, inicialMundo: { media: 55, desvio: 12 },
  vueltaPorSemana: 0.02, // cada semana vuelve esta parte hacia la inicial (nada dura para siempre, ni lo bueno ni lo malo)
  porSemanaConClub: 0.25, // semana con 2 o más sesiones en el club
  porSemanaSinClub: -0.8, // semana sin ir al club (sin estar lesionado ni de viaje)
  porCharla: 0.5,
  porClaseConElProfe: 0.3,
  porClaseConOtroProfe: -0.4, // celos
  porInsistir: -0.6,
  porPodio: 0.6, // un podio en un torneo de la semana
  alIrse: -15, // la relación que queda con el club que se deja (cuenta si vuelve)
};

// Clases particulares: el alumno elige los ejercicios; el profe está solo con él (mejor calidad y sparring de su nivel).
// Con el profe de su club o con el de otro club (hay que viajar; el de afuera acepta según su cupo y la reputación del
// alumno). Lo que cuesta está en data/economia.js. Los del mundo con mucha dedicación
// toman una clase por semana con su profe.
export const CLASES_PARTICULARES = {
  edadMinima: 8, maximoEjercicios: 2, calidadExtra: 1.25, cupoPorProfe: 6,
  chanceProfeDeAfuera: { base: 0.5, porReputacionLocal: 0.01 }, // + reputación local (0 a 100) × esto
  mundo: { dedicacionMinima: 4, edadMinima: 12, edadMaxima: 35, chance: 0.3 },
};

// Hasta los 17, la escuela; desde los 18 estudia y trabaja lo que quiera (ver data/estudioYTrabajo.js). `esperanQueEstudieHasta`: hasta qué edad a algunas
// familias les importa que siga estudiando.
export const VIDA = { finEscuela: 18, esperanQueEstudieHasta: 23 };

// Libro de pases: dos aperturas por año (la de enero es real; la de julio, antes de la Liga del 2° semestre, inventada)
// de ventanaSemanas semanas. En la primera semana de cada ventana deciden los del mundo y llegan las ofertas.
export const LIBRO_DE_PASES = {
  ventanaSemanas: 4,
  mundo: {
    edadMinima: 11, base: 0.008,
    nivelSobreElClub: { desde: 6, chance: 0.12, dedicacionMinima: 4 }, // le queda chico el club
    estiloDistinto: 0.03, // el profe forma otro estilo (más si es defensor)
    estiloDistintoDefensor: 0.08,
    relacionBaja: { hasta: 30, chance: 0.1 },
  },
  destino: { escalaNivel: 10, escalaKm: 15, mismoEstilo: 2, objetivoSobreSuNivel: 4 },
  // Ofertas al usuario: clubes de más nivel que el suyo lo vienen a buscar según su reputación local y su nivel.
  ofertas: { nivelSobreElClub: 4, chanceBase: 0.05, porReputacionLocal: 0.006, maximo: 0.6, beca: 0.5 },
};

// Interescuelas: torneos para chicos que todavía no compiten en la federación (y quien se anote). Los profes miran:
// un podio del usuario puede traer una oferta de club.
// Las categorías y los cupos son los de la convocatoria real (6° torneo de 2026): Sub-10, Sub-12, Sub-14 y Sub-16, 30 cupos.
export const INTERESCUELAS = {
  edadMinima: 8, edadMaxima: 16, chanceVaUnChico: 0.5, maximoPorCuadro: 30, minimoPorCuadro: 4,
  categorias: { sub10: [8, 10], sub12: [11, 12], sub14: [13, 14], sub16: [15, 16] },
  nombres: { sub10: 'Sub-10', sub12: 'Sub-12', sub14: 'Sub-14', sub16: 'Sub-16' },
  ofertaPorPodio: { campeon: 0.5, final: 0.3, semifinal: 0.15 },
};

// Recategorización de inactivos (aprobada por el usuario el 10/12/2026): se pide con estos años o más de inactivo; la
// nueva división sale del nivel de hoy con un error (como el juez del TMT) y el puntaje queda en el medio de esa
// división. Los del mundo la piden si su división por puntaje está al menos divisionesDeDiferencia arriba de la de su
// nivel (chance por año). chanceQueSeMuestra: desde cuánta chance se le nombra al usuario una división antes de pedirla.
export const RECATEGORIZACION = { aniosInactivo: 5, divisionesDeDiferencia: 2, desvioNivel: 2, chanceMundoPorAnio: 0.5, chanceQueSeMuestra: 0.05 };

// Fin de la etapa de jugador. Ofertas para entrenar: al cerrar el año, desde ofertaDesdeEdad (o la del arranque), con
// la experiencia de dar clases y la reputación local.
// Por decisión propia, el jugador puede dejar desde retiroDesdeEdad (v0.126.0, decisión del usuario).
export const PASE_A_ENTRENADOR = {
  retiroDesdeEdad: 18,
  ofertaDesdeEdad: 27, experienciaMinima: 40, // franjas de clases dadas
  chance: { base: 0.04, porExperiencia: 0.0015, porReputacionLocal: 0.004, maximo: 0.5 },
};

// Historial de partidos del usuario (v0.64.2): cada fila de `carrera.torneos` guarda sus partidos de singles (ronda, rival, sets y
// cómo terminó); pasados `aniosConDetalle` años se descarta el detalle y quedan los contadores de la fila (`ganados` y `perdidos`).
export const HISTORIAL_DE_PARTIDOS = { aniosConDetalle: 10 };

// Rivales fijos: los que más se cruzaron con el usuario y con quienes está parejo.
export const RIVALES = { partidosMinimos: 4, ganadosEntre: [0.3, 0.7], cuantos: 5, enLaHistoria: 7 }; // enLaHistoria: con cuántos de los que más jugó se arma la historia de la carrera (v0.101.0)

// Clubes que crecen o se vienen abajo: cada año el nivel del club se mueve esta parte hacia la fuerza de sus 6 mejores
// (con la diferencia que tenía al empezar, para que el mundo inicial quede como el real). En el propio, si está por debajo de sus mejores, esa diferencia se achica cada año (v0.127.0): un club
// nuevo arranca sin nombre y se lo va ganando.
export const CLUBES_VIVOS = { mejores: 6, parteHaciaLaFuerza: 0.25, seAchicaEnElPropio: 0.15 };
