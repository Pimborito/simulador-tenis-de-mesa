// Economía (v0.27): todos los números están acá, en pesos de 2026 (aproximados; se ajustan sin tocar la lógica).
// Los precios y los sueldos se multiplican por el índice de inflación de la cuenta (engine/economia/cuenta.js), así que
// lo que cambia con los años es lo fijo: el saldo, las deudas y el margen de ayuda de la familia.

export const MONEDA = { dolar: 1450, euro: 1650 };

// Inflación anual por año de juego; pasado el último año de la tabla se usa `despues`.
// v0.30: arranca cerca del 10 % y baja de a poco hasta el 5 %, para que los números no se vuelvan imposibles de leer en
// una vida larga (con el 14 % de antes, los precios de 2077 eran unas 900 veces los de hoy; ahora, unas 13).
export const INFLACION = { porAnio: { 2027: 0.1, 2028: 0.09, 2029: 0.085, 2030: 0.08, 2031: 0.075, 2032: 0.07, 2033: 0.065, 2034: 0.06, 2035: 0.055 }, despues: 0.05 };

export const SEMANAS_POR_MES = 4.33;

// La familia sostiene al jugador mientras es chico (ver engine/economia/familia.js). aporteSemanal: lo que pone por
// semana hasta los 18 años; después baja de a poco hasta los 24 (la edad de independencia) y se va a cero. ayudaAnual:
// lo que puede sumar por año si se pasa del margen o le pide un préstamo (se renueva cada año mientras tenga menos de 24).
// margen: lo que puede deber con gastos que no se pueden evitar (cuota, material, vida) antes de que haya que ajustar.
// aportePorEdad (v0.52, 16/12/2026): qué parte del aporte pone a cada edad, como [desde la edad, parte]. De chico hay poco en qué
// gastar (sin clases particulares, kinesiología ni redes) y el sobrante se acumulaba (clase media: $ 1 millón por año; con buena
// situación: $ 4 millones): se recorta más cuanto más aporta la familia; a la que tiene lo justo no se le recorta nada (con el 90 % ya le faltaba plata para salidas casi todas las semanas).
// trato (v0.116.0, idea del usuario): el beneficio y la contra de cada familia, para que ninguna sea la mejor. Vale mientras la familia lo sostiene
// (hasta la independencia; ver tratoDeLaFamilia). La familia toca al azar, con `peso`, y no se elige.
//   cuotaDelClub: qué parte paga hasta esa edad; chanceDeBeca: en las ofertas de otros clubes (normal: LIBRO_DE_PASES.ofertas.beca);
//   estresAlPerder: cuánto pesa una derrota normal y una importante; examenes: el estudio primero (ver EXAMENES en data/escuela.js);
//   aporteSinFacultad: qué parte sigue poniendo si a los 18 no sigue la facultad.
export const FAMILIAS = {
  apretada: {
    nombre: 'Familia con lo justo', peso: 0.35, aporteSemanal: 36000, ayudaAnual: 200000, margen: 40000, aportePorEdad: [[0, 1]],
    trato: { cuotaDelClub: { parte: 0.5, hastaEdad: 18 }, chanceDeBeca: 0.75 },
    beneficio: 'El club te conoce y te banca: pagás media cuota hasta los 18, y las ofertas de otros clubes vienen con beca más seguido.',
    contra: 'La plata no alcanza para todos los torneos, las clases y los viajes.',
  },
  media: {
    nombre: 'Familia de clase media', peso: 0.45, aporteSemanal: 55000, ayudaAnual: 400000, margen: 120000, aportePorEdad: [[0, 0.8], [12, 0.9], [14, 1]],
    trato: { estresAlPerder: { normal: 0.7, importante: 0.7 }, examenes: true },
    beneficio: 'Te acompañan: van a tus torneos, y perder te pesa menos.',
    contra: 'El estudio primero: en las semanas de exámenes tenés que dejar dos franjas para estudiar.',
  },
  pudiente: {
    nombre: 'Familia con buena situación', peso: 0.2, aporteSemanal: 110000, ayudaAnual: 1500000, margen: 400000, aportePorEdad: [[0, 0.5], [12, 0.75], [14, 1]],
    trato: { estresAlPerder: { normal: 1, importante: 1.4 }, aporteSinFacultad: 0.5 },
    beneficio: 'La plata no es problema: torneos, clases y viajes sin contar los pesos.',
    contra: 'Esperan mucho: perder un partido importante te pesa más, y si a los 18 no seguís la facultad te bajan el aporte a la mitad.',
  },
};
// Aporte que sigue lo que gasta el chico (v0.52.4): la familia manda el aporte de siempre mientras el saldo no pase de una
// reserva de `reservaSemanas` semanas de gastos habituales (lo gastado la semana anterior, con un piso de cuota y material);
// si el saldo ya pasa de esa reserva, manda solo lo que se gastó (`cubreDelGasto` = 1: cubre lo gastado, no más). Así el que
// gasta recibe todo y el que no gasta no junta millones (con una mesada fija de 30 % del aporte, el chico de buena situación
// seguía juntando unos $ 3 millones por año desde los 14). Solo el jugador (el entrenador cobra otra cosa).
export const APORTE_ADAPTATIVO = { reservaSemanas: 10, cubreDelGasto: 1 };
export const INDEPENDENCIA = { desdeEdad: 18, hastaEdad: 24 };

// Gastos que no se pueden evitar: la cuota del club (no se paga con beca ni con contrato), el material (gomas, maderas,
// pelotas) y, desde la independencia, la vida (alquiler compartido, comida, transporte).
export const GASTOS_FIJOS = {
  // por semana: base + porNivel × (nivel del club − desdeNivel) ^ potencia. Un club grande cobra bastante más (v0.120.0): $ 5.900 uno de nivel 40, $ 11.700 uno de 65 y
  // $ 20.100 uno de 85. Lo que cobra el club propio va aparte (INGRESOS.cuotaEstandar de data/club.js).
  cuotaDelClub: { base: 4500, porNivel: 3, desdeNivel: 20, potencia: 2.05 },
  material: { base: 2500, porNivelDelJugador: 70 }, // por semana
  vidaSemanal: 80000, // a pleno desde los 24 (antes, la familia)
  vidaAfuera: 95000, // viviendo en Europa con el alojamiento del club
};

// Material con calidad (v0.53): el jugador del usuario elige qué calidad usa (por defecto, el básico, el de siempre). `costo` multiplica
// el material de la semana; `plusEnPartido` suma niveles a su forma del día; `recuperacion` multiplica lo que recupera de cansancio
// cada semana. Para pasar a uno más caro tiene que tener ahorradas `semanasDeReserva` semanas de su costo, y si cae en la semana de
// ajuste vuelve al básico. Los números son inventados y se calibran midiendo con y sin material.
export const MATERIAL = {
  edadMinima: 12,
  semanasDeReserva: 10,
  calidades: {
    basico: { nombre: 'Material básico', costo: 1, plusEnPartido: 0, recuperacion: 1 },
    bueno: { nombre: 'Material bueno', costo: 1.6, plusEnPartido: 0.4, recuperacion: 1.05 },
    profesional: { nombre: 'Material profesional', costo: 3, plusEnPartido: 1, recuperacion: 1.1 },
  },
};

// Lo que cuesta cada cosa (por vez). Con saldo negativo, o sin plata para pagarla, no se puede hacer.
export const PRECIOS = {
  clasePrivada: 28000, // por franja, además del viaje
  psicologo: 40000, // por sesión
  kinesiologia: 35000, // por sesión
  campamento: { tecnico: 150000, fisico: 120000, competitivo: 180000 }, // v0.55: la semana entera, con viaje y estadía
  preparadorFisico: 30000, // por franja (v0.54)
  nutricionista: 25000, // por sesión (v0.54)
  viajeUnidad: 500, // el motor del viaje cuenta unidades (engine/semana.js)
  hobby: { amigos: 12000 }, // por vez
  inscripcion: { // por torneo (la inscripción más el viaje y la estadía promedio)
    superSerieTC: 9000, superSerieMenores: 7000, superSerieMaxi: 7000, grandSlam: 14000, grandPrix: 46000, challenger: 46000,
    regionalAbierto: 74000, abiertoRepublica: 62000, campeonatoArgentino: 60000, tmt: 5000, interescuelas: 10000, // el Interescuelas real cobra $ 10.000 (convocatoria del 6° torneo 2026)
  },
  cursoPorModulo: { 1: 30000, 2: 55000, 3: 90000 },
  capacitacion: 45000,
  pasantia: 2500000, // v0.164: cuatro semanas afuera, con viaje y estadía
};

// Lo que paga cada franja de una actividad y lo que da cada título (el jugador cobra premios chicos; lo grande es del
// circuito de afuera, que paga la federación o la familia).
export const INGRESO_POR_FRANJA = { trabajo: 18000, darClases: 8000, manoEnElClub: 6000 };
// El Interescuelas no da plata: entrega premios (copas), no dinero (convocatoria del 6° torneo 2026).
export const PREMIOS = {
  superSeries: 25000, tmt: 8000, ligaEquipos: 30000, copaClubes: 20000,
  grandSlam: 40000, grandSlamEliteB: 28000, grandSlamCampeonato: 24000, grandSlamChallenger: 20000, grandSlamQually: 16000, grandSlamPreQually: 12000, // sus seis llaves (v0.95.0)
  nacionales: 80000, abiertos: 50000, europa: 150000,
};

// Europa: los sueldos de cada división están en data/internacional/europa.js (euros por mes).
export const EUROPA = { semanasPorMes: SEMANAS_POR_MES };

// Deuda: el saldo puede ser negativo hasta el margen; con saldo negativo se bloquea lo que no es fijo. Pasado el margen
// la familia ayuda (hasta su ayuda anual) y la semana siguiente es de ajuste (hay que hacer changas).
// Historial semanal de la cuenta (v0.65.0): la foto de cada semana (saldo de cierre, lo que entró y lo que salió) de las últimas `semanas`; el año
// ya cerrado queda aparte, en `cuenta.anios`.
export const HISTORIAL_DE_LA_CUENTA = { semanas: 104 };

export const DEUDA = {
  interesDescubiertoAnual: 0.5, // v0.30: bajó con la inflación (era 0,8 con el 24 % de arranque)
  margenPorIngreso: 8, // + semanas de ingreso medio sumadas al margen de la familia (el banco presta contra ingresos)
  semanasDeIngresoMedio: 8,
  ajuste: { franjasDeChanga: 4, salidaConSaldoMayorA: 0.5 }, // se sale cuando el saldo vuelve a más de la mitad del margen
  ofrecerTrabajoOtraVezEnMargenes: 1.5, // al entrar en ajuste se le ofrece trabajar más, y otra vez si la deuda sigue creciendo (v0.117.0)
  ayudaMinima: 30000, // lo menos que pone la familia cuando la deuda se pasa del margen: si no, le daba de a pesos sueltos cada semana (v0.131.0)
  quiebraMargenes: 2, // si debe más de tantos márgenes, la plata lo obliga a dejar de jugar
};

// Préstamos. De la familia: sin interés, hasta lo que le quede de ayuda anual (baja el tope hasta que se devuelve). Del
// banco: desde los 18, con ingresos, hasta tantas semanas de ingreso medio, con interés sobre el saldo (v0.30: la tasa
// bajó del 55 al 30 % con la inflación; sigue siendo bastante más que ella).
export const PRESTAMOS = {
  familia: { tasaAnual: 0, cuotas: 52 },
  banco: { tasaAnual: 0.3, cuotas: 52, edadMinima: 18, ingresoMinimoSemanal: 30000, semanasDeIngreso: 12 },
};

// Entrenador: sueldo semanal base (se multiplica por ROLES.sueldo y por el prestigio), reventa de material, TMT propio.
export const ENTRENADOR = {
  sueldoSemanalBase: 85000,
  sueldoPorPuntoDePrestigio: 0.004,
  psicologoDeAlumno: 15000, // el club cubre el resto
  kinesiologiaDeAlumno: 20000, // por sesión; el club cubre el resto
  viajeDeScouting: 6000,
  reventa: { margenSobreElMaterial: 0.25, ventaAlClub: 6000, acciones: 1 }, // venta al club: solo el principal
  tmtPropio: {
    cuotaDeInscripcion: 6000, costoFijo: 40000, costoPorInscripto: 1000, acciones: 2, enfriamientoSemanas: 3,
    inscriptos: { base: 14, porPrestigio: 0.25, porAlumno: 0.6, desvio: 4, minimo: 6, maximo: 40, restaPorTorneoReciente: 4, ventanaSemanas: 12 },
    prestigio: 0.15,
  },
};

// La invitación del Abierto bonifica la inscripción a los primeros del Ranking Nacional de su categoría de menores
// (Sub-9 a Sub-23). El monto del descuento no se conoce: es un supuesto (v0.36).
export const BONIFICACION_DEL_ABIERTO = { hastaPuesto: 4, descuento: 0.5 };

// Dar W.O. no devuelve la inscripción; si además no se avisó (y el motivo no está justificado), a veces cobran el doble (v0.36).
export const INSCRIPCION_CON_WO = { chanceDeCobrarDoble: 0.35 };
