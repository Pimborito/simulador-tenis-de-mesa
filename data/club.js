// Club propio (v0.29): fundar uno o comprar una academia en venta. Todos los números están acá, en pesos de 2026 (se
// multiplican por el índice de inflación de la cuenta; ver engine/economia/cuenta.js). Se ajustan sin tocar la lógica.

// Se puede comprar cualquier academia. Los institucionales (con socios, estatuto y comisión directiva) no se venden, salvo estos: es una decisión de diseño con
// criterio propio; se corrige acá si algo no coincide con la realidad.
export const SE_VENDEN_IGUAL = ['tmr'];

// Qué hace falta para tener un club propio (ver engine/club/requisitos.js).
export const REQUISITOS = {
  rol: 'principal',
  semanasEnElRol: 104, // dos años de principal
  prestigioMinimo: 3,
  cursoNivelMinimo: 1,
};

// Fundar: elige zona y cantidad de mesas; arranca con poco nivel y los alumnos que ya tenía.
export const FUNDAR = {
  mesasMinimas: 2, mesasMaximas: 6,
  nivelInicial: { base: 22, porNivelDeAlumnos: 0.25, maximo: 45 },
  alumnosQueLoSiguen: 12, // como mucho, de los que ya entrena
  costo: {
    mesa: 700000, // cada mesa con sus redes y su piso
    equipamiento: 380000, // pelotas, robot, pizarras, vestuario
    habilitacion: 260000,
    depositoDeAlquiler: 2, // meses de alquiler
  },
  reputacionInicial: 12,
};

// Comprar (v0.105.0): el precio es lo que vale el local por cómo está más lo que el club deja en unas semanas (engine/club/valor.js). También es lo que vale el propio al venderlo.
export const COMPRAR = {
  // Semanas de lo que deja, antes de pagarle a su dueño: lo que alcanza para el sueldo de un principal vale menos que lo que sobra después, que es ganancia de verdad
  // (con las mismas semanas para todo, los clubes grandes se pagaban en un año).
  semanasDeGanancia: { hastaUnSueldo: 45, porEncima: 90 },
  condicionDeLasMesas: { desde: 0.45, hasta: 0.9 }, // cómo están las de un club del mundo; cada uno tiene la suya
  parteDeLasMejoras: 0.5, // de lo que costaron, por su condición
};

// Lo que se le paga en cuotas al dueño anterior (engine/club/pagoAlVendedor.js).
export const PAGO_AL_VENDEDOR = {
  parteDelPrecio: 0.6, // como mucho; el resto, al contado
  parteDeLaGanancia: 0.4, // la cuota no se lleva más que esto de lo que deja el club
  cuotas: 156, // semanas
  tasaAnual: 0.12, // menos que el banco
  seAvisaCon: [1, 4, 6], // cuotas atrasadas con que reclama
  seLoQuedaCon: 8, // cuotas atrasadas con que recupera el club
};

// Plata de la semana de un club (por mesa, salvo lo indicado). zonas más caras o más baratas multiplican el alquiler.
export const GASTOS = {
  alquilerPorMesa: 14000,
  mantenimientoPorMesa: 4500,
  servicios: 35000, // luz, agua, internet, por semana
  sueldoDeProfe: { base: 70000, porPuntoDeNivel: 1100 }, // un profe contratado; sube con su nivel
  nivelDeProfe: { minimo: 20, maximo: 95, paso: 5 }, // entre qué niveles puede salir uno y de a cuánto se ofrecen
  semanasDeIndemnizacion: 4, // lo que cuesta despedirlo, en sueldos
  sueldoDelAdministrador: 70000,
  sueldoDelKinesiologo: 55000, // v0.39: una sesión gratis por semana a cada socio lesionado o volviendo
  sueldoDelCommunityManager: 40000, // v0.41: publica por el club (ver data/redes.js: REDES_DEL_CLUB)
  inscripcionLiga: 420000, // por año
  inscripcionCopa: 260000, // por año
  zonaDelAlquiler: { caba: 1.3, vicenteLopez: 1.15, sanIsidro: 1.15, laPlata: 0.85, escobar: 0.85, florencioVarela: 0.8, laMatanza: 0.85 },
};

// Cuánto cobra el club propio. La cuota estándar sube con el nivel del club (por semana, en pesos de 2026); el dueño la multiplica entre
// `cuotaMinima` y `cuotaMaxima`. Los socios no pagan todas las semanas (faltan, se atrasan).
export const INGRESOS = {
  cuotaEstandar: { base: 4000, porNivelDelClub: 110 }, cuotaMinima: 0.6, cuotaMaxima: 1.8,
  cobranza: 0.85,
  comisionDeClases: 0.35, // del precio de la clase privada, por cada socio que toma clases
  clasePrivada: 28000,
};

// Socios: cuántos entran y cómo se mueven. El cupo sale de las mesas.
export const SOCIOS = {
  porMesa: 6,
  captacion: { // en cada apertura del libro de pases
    base: 0.003, // chance de que un jugador de otro club se pase, antes de multiplicar por el atractivo
    escalaKm: 25,
    maximoPorLibro: 6,
  },
  atractivo: { // 1 es neutro: sube con el nivel y la reputación del club, baja con la cuota y la distancia
    porNivelDelClub: 0.012, porPrestigio: 0.03, porVisibilidad: 0.006, // v0.41: la visibilidad en redes (0 a 100)
  },
  // La cuota que aceptan (v0.103.0; engine/club/cuota.js), en veces la estándar: un club nuevo de un dueño sin nombre, más o menos la estándar; uno muy bueno, 1,6.
  cuota: {
    nivelDeReferencia: 38, porNivel: 0.01, porPrestigio: 0.003, porVisibilidad: 0.002, minima: 0.85, maxima: 1.6,
    seVanPorExceso: 0.3, maximoQueSeVa: 0.4, // por libro de pases (hay dos por año): cobrar 0,5 de más saca a un 15 % cada vez
    atractivo: 1.2, // cuánto pesa en los que podrían venir (exponente)
    margen: 0.05, // hasta acá de diferencia es una cuota justa
    paso: 0.1, // de a cuánto la mueve el decisor
  },
};

// Cuánto atrae un club del mundo a los que eligen uno (los pases y los jugadores nuevos), según qué parte de sus lugares está ocupada (v0.110.0; engine/club/lugar.js): se interpola.
export const LUGAR = { atraePorOcupacion: [[0.8, 1], [1.1, 0.01]] };

// Inversiones (v0.71): mesas, mesas de torneo y las mejoras con nombre del local. Todo se paga de la caja del club (o con un
// préstamo del banco si el dueño pide financiar). Se puede vender: la caja recupera una parte de lo que costó.
export const INVERSIONES = {
  mesa: { comun: 700000, deTorneo: 1100000 }, // el precio de una mesa nueva; pasar una común a de torneo cuesta la diferencia
  ampliarLocal: { porMesa: 160000, maximoDeMesas: 16 }, // sumar mesas obliga a un salto del alquiler (se ve en la caja)
  mesaDeTorneo: { atractivo: 0.3, mantenimiento: 1500 }, // por mesa y por semana, en pesos de 2026; el atractivo son puntos de nivel
  mesasPorMejora: 2, // el local aguanta una mejora cada dos mesas; con el máximo de mesas, todas
  venta: { mesas: 0.45, mejoras: 0.3 }, // qué parte del precio de hoy recupera la caja al vender
};

// Cuándo conviene una mesa más (v0.127.0; engine/club/otraMesa.js): desde qué parte de sus lugares ocupados un club está lleno.
export const CRECER = { llenoDesde: 0.95 };

// El desgaste del local (v0.73): las mesas y cada mejora tienen una condición de 0 a 1 (`club.condicion`) que baja cada semana, más con el
// local lleno, y de la que depende cuánto rinden (el efecto se multiplica por la condición), cuánto recupera la caja al venderlas y, en
// las mesas, el atractivo del club. Renovar cuesta una fracción del costo por lo gastado y deja todo al 100 %.
export const DESGASTE = {
  porSemana: { mesas: 0.003, mejoras: 0.004 }, // lo que baja la condición por semana con el local a medio uso (unos cinco años hasta gastarse)
  usoMinimo: 0.5, // multiplicador del desgaste con el local vacío; se le suma el uso (socios sobre cupo, hasta 1): lleno gasta el triple
  piso: 0.1, // la condición no baja de acá
  atractivoPerdidoDeMesas: 2, // puntos de nivel que resta un local con las mesas hechas pelota (en proporción a lo gastado)
  renovacion: { mesas: 0.2, mejoras: 0.3 }, // fracción del precio de hoy que cuesta renovar del todo (se paga por lo gastado)
};

// Un TMT en el local propio (v0.73): lo que cambia respecto del TMT abstracto del entrenador (ENTRENADOR.tmtPropio en data/economia.js).
export const TMT_EN_SEDE = {
  mesasMinimas: 4, // el local necesita al menos estas mesas
  inscriptosPorMesa: { comun: 3, deTorneo: 5 }, // cuántos aguanta en el día cada mesa
  fraccionDelCostoFijo: 0.5, // sin alquilar sede
  cantinaPorInscripto: 1500, // pesos de 2026, solo con cantina (y por su condición)
  masInscriptosConSalaDeVisitantes: 0.15, // proporción, por su condición
  prestigioExtra: { mesasDeTorneoMinimas: 2, condicionMinima: 0.7, valor: 0.1 },
  desgasteDeMesas: 0.01, // lo que bajan las mesas de condición en cada torneo
  efectoDeMesasViejas: 0.2, // los inscriptos se multiplican por (1 - esto * lo gastado de las mesas)
};

// Mejoras del local con nombre. `costo` y `mantenimiento` (por semana) en pesos de 2026; `mesasMinimas` es el tamaño del local que
// hace falta para instalarla; `efectos`: `atractivo` (puntos de nivel para captar socios), `ingresoPorSocio` (por semana) y, desde
// la v0.72, lo que mejoran en el entrenamiento: `calidad` (cuánto más rinden las sesiones de club por categoría de atributo:
// +0,08 es un 8 % más), `videos` (cuánto más rinden los análisis de video: +0,5 es una vez y media) y `kinesiologia` (cuánto más
// rinde el kinesiólogo fijo del club: `progreso` extra por sesión y semanas de `proteccion` de más).
export const MEJORAS = {
  vestuario: { nombre: 'Vestuario y duchas', costo: 900000, mantenimiento: 1500, mesasMinimas: 2, semanas: 3, efectos: { atractivo: 2 } },
  pisoYLuces: { nombre: 'Piso y luces', costo: 900000, mantenimiento: 1500, mesasMinimas: 2, semanas: 2, efectos: { atractivo: 2, calidad: { tecnico: 0.04, fisico: 0.04, mental: 0.04 } } },
  estacionamiento: { nombre: 'Estacionamiento', costo: 900000, mantenimiento: 1000, mesasMinimas: 2, semanas: 2, efectos: { atractivo: 2 } },
  cantina: { nombre: 'Cantina', costo: 1300000, mantenimiento: 3500, mesasMinimas: 4, semanas: 3, efectos: { atractivo: 1, ingresoPorSocio: 500 } },
  salaDeVisitantes: { nombre: 'Sala de estar y vestuario de visitantes', costo: 1800000, mantenimiento: 3000, mesasMinimas: 6, semanas: 4, efectos: { atractivo: 3 } },
  gimnasio: { nombre: 'Gimnasio', costo: 2200000, mantenimiento: 5000, mesasMinimas: 6, semanas: 6, efectos: { atractivo: 1, calidad: { fisico: 0.08 } } },
  lanzabolas: { nombre: 'Máquina lanzabolas', costo: 1600000, mantenimiento: 2500, mesasMinimas: 4, semanas: 1, efectos: { atractivo: 1, calidad: { tecnico: 0.08 } } },
  salaDeVideo: { nombre: 'Sala de video', costo: 1200000, mantenimiento: 2000, mesasMinimas: 4, semanas: 2, efectos: { atractivo: 1, calidad: { mental: 0.08 }, videos: 0.5 } },
  salaDeKinesiologia: { nombre: 'Sala de kinesiología', costo: 1900000, mantenimiento: 3000, mesasMinimas: 6, semanas: 5, efectos: { atractivo: 1, kinesiologia: { progreso: 0.5, proteccion: 1 } } },
};

// Las obras del local (v0.176.0, engine/club/obras.js): cada mejora tarda sus `semanas`; sumar mesas, pasarlas a torneo y renovar, una (quedan al pasar la semana).
// grandeDesde: con cuántas semanas es una obra grande (una sola a la vez). semanasDelCentro: el centro de alto rendimiento. rendimientoConElPisoEnObra: cuánto rinden
// los entrenamientos mientras se hacen el piso y las luces.
export const OBRAS = { grandeDesde: 3, semanasDelCentro: 12, rendimientoConElPisoEnObra: 0.95 };

// Cuándo se avisa que el club no se sostiene (v0.103.0): semanas seguidas en que lo que entra regularmente no cubre los gastos fijos y las cuotas de los préstamos.
export const SOSTEN = { semanasSinCubrirParaAvisar: 4 };

// Deuda y caja del club.
export const CAJA = {
  reservaDeSemanas: 8, // el dueño no retira por debajo de lo que gasta el club en estas semanas, con las cuotas de los préstamos
  parteQueSeGuarda: 0.2, // de lo que gana en la semana, mientras le falte para la reserva y para renovar lo gastado del local (v0.103.1): el resto es el sueldo del dueño
  partesDelSueldo: [1, 0.5, 0], // cuánto de su sueldo saca el dueño, a elección (v0.127.0): lo demás queda en la caja
  margenDeDeudaEnSemanas: 6, // cuántas semanas de gastos puede deber sin que el banco corte
  quiebraEnMargenes: 2,
  prestamoMaximoEnSemanasDeGasto: 40,
  prestamoMaximoSobreSueldo: 14, // semanas de ingreso medio del dueño que el banco presta para el club
  cuotasDelPrestamo: 104, // semanas para devolverlo (capital en partes iguales)
};

// Salir: vender (por el valor del club menos lo que debe) o cerrar (se pierde todo y los socios se reparten).
export const SALIDA = { porcentajeDelValorAlVender: 0.85 };

// El administrador: sin él, cada decisión del club cuesta acciones de la semana.
export const ADMINISTRACION = { accionesPorSemana: 2 };

// Las camisetas del club propio (v0.175.0; engine/club/camisetas.js): se encargan una por socio y aguantan uno o dos años. Con las camisetas vencidas el club atrae
// menos. Las buenas cuestan más y le dan visibilidad, que se suma a la de las redes. Precios por unidad en pesos de 2026 (supuestos); las marcas son inventadas.
export const CAMISETAS = {
  marcas: {
    barrio: { nombre: 'Taller del barrio', precio: 15000, anios: 1, visibilidad: 0 },
    nacional: { nombre: 'Andina Indumentaria', precio: 28000, anios: 2, visibilidad: 8 },
    internacional: { nombre: 'Nórdica Pro', precio: 50000, anios: 2, visibilidad: 18 },
  },
  semanasDeGracia: 52, // un club sin camisetas encargadas tiene este tiempo antes de que se le noten viejas
  visibilidadVencidas: -10,
  visibilidadRegaladas: 5, // de más, si el club las paga enteras
  repartos: [{ parteDelClub: 1, texto: 'Las paga el club' }, { parteDelClub: 0.5, texto: 'Mitad el club y mitad los jugadores' }, { parteDelClub: 0, texto: 'Las pagan los jugadores' }],
  // El auspiciante cubre una parte y pone su logo: la chance sube con la fama del club.
  auspiciante: { famaSegura: 60, chanceMinima: 0.15, chanceMaxima: 0.85, cubre: [0.2, 0.5] },
  // Si a cada jugador le toca pagar más que esto, algunos prefieren irse (hasta `maximoQueSeVa` de los socios si le toca `precioDeReferencia` más).
  jugador: { comodo: 15000, precioDeReferencia: 35000, maximoQueSeVa: 0.1 },
};
