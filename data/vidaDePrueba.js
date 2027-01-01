// Las vidas de prueba (v0.151.0; ver engine/vidaDePrueba/ y api/vidaDePrueba.js): qué se puede cambiar en una, en qué situaciones puede empezar y hasta dónde se puede adelantar.
// Son para probar el juego: nada de esto existe en una vida normal.

export const EDITAR = {
  /** Lo que se puede cambiar, en el orden en que se muestra. `etapas`: en cuáles; los límites que dependen de la partida los pone engine/vidaDePrueba/editar.js. */
  campos: {
    edad: { texto: 'Edad', grupo: 'persona', etapas: ['jugador', 'entrenador'] },
    plata: { texto: 'Plata', grupo: 'persona', etapas: ['jugador', 'entrenador'] },
    seguidores: { texto: 'Seguidores', grupo: 'persona', etapas: ['jugador', 'entrenador'], nota: 'Después se acercan solos a los que le tocan por su fama' },
    reputacionNacional: { texto: 'Fama en el país', grupo: 'persona', etapas: ['jugador', 'entrenador'], min: 0, max: 100, nota: 'La que miran las marcas de acá; después se acerca sola a la que le toca' },
    reputacionInternacional: { texto: 'Fama afuera', grupo: 'persona', etapas: ['jugador', 'entrenador'], min: 0, max: 100, nota: 'Pesa más que la del país para las marcas' },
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
    curso: { texto: 'Módulo del curso de entrenador', tipos: ['cursoEntrenadores'] },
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

/** Lo que se puede hacer salir a propósito (v0.152.0; lo arma engine/vidaDePrueba/provocar.js). Los eventos de vida usan su título de data/eventosDeVida.js. */
export const PROVOCAR = {
  nombres: {
    // De jugador
    ofertaClub: 'Ofertas de otros clubes', ofertaEuropa: 'Oferta de Europa', renovarEnEuropa: 'Su equipo de Europa quiere que siga', volvioDeEuropa: 'Se le termina el contrato en Europa',
    elegirOcupacion: 'Qué hacer al terminar la escuela', salirDeLaDeuda: 'Trabajar para salir de la deuda', grupoDeCompetencia: 'Entra o sale del grupo de competencia', lesion: 'Se lesiona',
    carreraTerminada: 'Una lesión le termina la carrera', equipoPersonalSeVa: 'Se va su equipo personal', pedidoDeDobles: 'Qué contestó el capitán sobre el dobles',
    inscripcionesSinJugar: 'Un torneo que no jugó', torneosDeAfuera: 'No entró a un torneo de afuera', becaDeProyeccion: 'Ganó la beca de proyección', equipoSinEl: 'Su equipo jugó sin él', faltaAlEquipo: 'Faltó a su equipo',
    parejaDeDobles: 'Novedades de su pareja de dobles', seleccion: 'Novedades de la Selección',
    // De las dos etapas
    ofertaEntrenador: 'Oferta para entrenar', seRecibio: 'Se recibe', ofertaSponsor: 'Oferta de una marca', sponsorVencido: 'Vence un contrato con una marca', sponsorIncumplido: 'Incumple un contrato con una marca',
    sponsorRescindido: 'Una marca le rompe el contrato', communityManagerSeVa: 'Se va el community manager', momentoViral: 'Se hace viral', metaCumplida: 'Cumple una meta',
    cursoCompleto: 'Completa un nivel del curso', sinPlata: 'No le alcanzó la plata', ayudaDeLaFamilia: 'Lo ayuda la familia', deuda: 'Está en deuda', semanaDeAjuste: 'Semana de ajuste',
    quiebra: 'Quiebra', retiroForzado: 'La plata lo obliga a retirarse', bienesVendidos: 'Vende la casa o el auto para pagar', arregloDeLaCasa: 'La casa pide un arreglo', lugarEnLaCasa: 'Los hijos no entran en la casa',
    // De entrenador
    ofertaSeleccion: 'Le ofrecen dirigir la Selección', seleccionTorneo: 'Cómo le fue a su Selección en un torneo', seleccionAviso: 'La federación le avisa que está por echarlo', seleccionDespido: 'Lo echan de la Selección',
    alumnoEstresado: 'Un alumno estresado', alumnoLesionado: 'Un alumno lesionado', pedidoDeAlumno: 'Un alumno pide un cambio', alumnoSeVa: 'Un alumno se va', estresAlto: 'Está pasado de vueltas',
    retiroDisponible: 'Puede retirarse', equipoSeVa: 'Se va su equipo de trabajo', becas: 'Cómo le fue a un alumno afuera', talentoDeLaEscuelita: 'Aparece un chico con talento en la escuelita',
    escuelitaSinClases: 'La escuelita se queda sin clases', escuelitaCierra: 'Cierra la escuelita', ofertaAuspicio: 'Oferta de un auspicio para el club', clubLleno: 'El club está lleno', camisetasVencidas: 'Las camisetas del club vencen',
    clubNoCubre: 'El club no cubre lo que gasta', clubEnApuros: 'El club está en apuros', clubVendioActivos: 'El banco le hace vender parte del local', clubEnQuiebra: 'El club quiebra',
    vendedorReclama: 'El dueño anterior reclama las cuotas', vendedorSeQuedaConElClub: 'El dueño anterior se queda con el club', centroSinPagar: 'El centro de alto rendimiento para', centroCierra: 'Cierra el centro de alto rendimiento',
    centroConLugares: 'Se libera un lugar en el centro de alto rendimiento',
    // Los que salen solos
    libroDePases: 'Se abre el libro de pases', finDeTemporada: 'Termina la temporada', finDeAnio: 'Termina el año', cursoDisponible: 'Hay un módulo del curso', seleccionProxima: 'Se acerca algo de su Selección',
    sinClub: 'Entrenador sin club', tipoDeEntrenador: 'Elegir el tipo de entrenador', partidoEnVivo: 'Un partido en vivo',
  },
  /** Los que tienen su momento y no se provocan. */
  salenSolos: {
    libroDePases: { etapas: ['jugador', 'entrenador'], motivo: 'Tiene su fecha: adelantá hasta el libro de pases' },
    finDeTemporada: { etapas: ['jugador', 'entrenador'], motivo: 'Tiene su fecha: adelantá hasta fin de año' },
    finDeAnio: { etapas: ['jugador', 'entrenador'], motivo: 'Tiene su fecha: adelantá hasta fin de año' },
    cursoDisponible: { etapas: ['jugador', 'entrenador'], motivo: 'Tiene su fecha: adelantá hasta un módulo del curso' },
    seleccionProxima: { etapas: ['entrenador'], motivo: 'Tiene su fecha: con un cargo en la Selección, adelantá hasta el selectivo' },
    tipoDeEntrenador: { etapas: ['entrenador'], motivo: 'Sale solo al pasar a entrenador, hasta que elija su tipo' },
    sinClub: { etapas: ['entrenador'], motivo: 'Sale solo si pasa a entrenador sin club: provocá que una lesión le termine la carrera' },
    partidoEnVivo: { etapas: ['jugador', 'entrenador'], motivo: 'Sale solo al jugar: elegí ver todos los partidos y adelantá hasta un torneo' },
  },
  motivos: {
    noExiste: 'No hay nada con ese nombre', deOtraEtapa: 'No es de esta etapa', noLlego: 'Esta vez no se pudo armar',
    viveAfuera: 'Vive en Europa', viveAca: 'No vive en Europa', vaALaEscuela: 'Todavía va a la escuela', chico: 'Hace falta tener {edad} años', yaEligio: 'Ya tiene un título: esto se elige al terminar la escuela',
    lesionado: 'Ya está lesionado', aFormarse: 'Fue a formarse: no se renueva', sinEquipoPersonal: 'No tiene equipo personal', yaTrabaja: 'Ya trabaja todo lo que puede',
    todosLosTitulos: 'Ya tiene todos los títulos', todosLosCursos: 'Ya tiene los tres niveles', todasLasMetas: 'Ya cumplió todas las metas',
    sinContrato: 'No tiene contrato con ninguna marca', pocaFama: 'Le falta fama para que lo busque una marca', todosLosContratos: 'Ya tiene todos los contratos que puede atender', sinCommunityManager: 'No tiene community manager',
    sinAyuda: 'A su edad la familia ya no lo ayuda', sinBienes: 'No tiene casa ni auto', yaSumoLugar: 'Ya sumó todo el lugar que hay donde vive', conClub: 'Tiene su propio club',
    conCargo: 'Ya dirige una categoría', sinCargo: 'No dirige ninguna categoría de la Selección', noPuedeDirigir: 'Le falta curso o prestigio para la Selección', edadDeRetiro: 'Hace falta tener {edad} años',
    sinAlumnos: 'No tiene alumnos', alumnoLesionado: 'Su primer alumno ya está lesionado', sinEquipo: 'No tiene equipo de trabajo', sinEscuelita: 'No tiene escuelita',
    sinClub: 'No tiene club propio', sinCuotas: 'No le debe nada al dueño anterior', sinCentro: 'No tiene centro de alto rendimiento', centroVacio: 'El centro no tiene alumnos', sinOpciones: 'Hoy no podría elegir ninguna de sus opciones',
  },
  /** Por qué hoy no puede pasar un evento de vida, según la condición que falta. */
  condiciones: {
    edadMin: 'Hace falta tener {valor} años o más', edadMax: 'Es para quien tiene hasta {valor} años', reputacionLocalMin: 'Hace falta ser más conocido en el país', relacionProfeMin: 'Hace falta llevarse mejor con el profe ({valor})',
    estresMin: 'Hace falta tener el estrés en {valor} o más', prestigioMin: 'Hace falta tener {valor} de prestigio', saldoRealMax: 'Es para quien tiene poca plata', ocupacion: 'Es para quien {valor}',
    clubPropio: 'Hace falta tener un club propio', europa: 'Hace falta vivir en Europa', enSeleccion: 'Hace falta estar en la Selección', tecnico: 'Hace falta dirigir una categoría de la Selección',
    alumnosMin: 'Hacen falta más alumnos ({valor})', ayudante: 'Es para quien es ayudante de otro entrenador', relacionPrincipalMax: 'Es para quien se lleva mal con su entrenador principal', sinLesion: 'Está lesionado',
    sinVacaciones: 'Está de vacaciones de la escuela', seguidoresMin: 'Hacen falta {valor} seguidores', conSponsor: 'Hace falta tener un contrato con una marca',
    conMarca: 'Antes tiene que haber pasado: {valor}', sinMarca: 'Ya le pasó: {valor}', marcaDesde: 'Tiene que haber pasado hace unos años: {valor}', marcaVieja: 'Todavía es muy reciente: {valor}',
    /** Cuando el evento pide que no. */
    no: { europa: 'Vive en Europa', clubPropio: 'Ya tiene un club propio', enSeleccion: 'Está en la Selección', tecnico: 'Dirige una categoría de la Selección', ayudante: 'Es ayudante de otro entrenador', conSponsor: 'Ya tiene un contrato con una marca' },
  },
  ocupaciones: { escuela: 'va a la escuela', facultad: 'estudia una carrera', trabajo: 'trabaja', dedicacion: 'se dedica solo a esto' },
  marcas: {
    pareja: 'estar en pareja', ruptura: 'una separación', convivencia: 'vivir en pareja', hijo: 'tener un hijo', mudado: 'una mudanza', pruebaEnElExterior: 'una prueba en el exterior', talentoBecado: 'becar a un alumno',
  },
  /** Con qué se llenan los avisos que cuentan algo que en verdad no se jugó. */
  ejemplos: { torneo: 'Abierto de la República', competencia: 'Liga de Equipos', deAfuera: 'WTT Contender', deLaSeleccion: 'Campeonato Sudamericano', rival: 'el otro equipo', elDobles: 'Dale, el dobles lo jugás vos.' },
};
