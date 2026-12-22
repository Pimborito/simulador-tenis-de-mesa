// Club propio (v0.29): fundar uno o comprar una academia en venta. Todos los números están acá, en pesos de 2026 (se
// multiplican por el índice de inflación de la cuenta; ver engine/economia/cuenta.js). Se ajustan sin tocar la lógica.

// Clubes que se pueden comprar: todos menos los institucionales (con socios, estatuto y comisión
// directiva) no se venden. La lista es una decisión de diseño con criterio propio; se corrige acá si algo no coincide con
// la realidad.
export const CLUBES_EN_VENTA = ['astros', 'spin', 'la-legion', 'tomodachi', 'nikkei', 'studio', 'bar-nte', 'gtm', 'fenix', 'tmr', 'porteno', 'aguero'];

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

// Comprar: el precio sale del tamaño y el nivel del club, más lo que valen sus socios.
export const COMPRAR = {
  porMesa: 2200000, // a nivel medio (50); sube y baja con el nivel
  porPuntoDeNivel: 0.012, // del valor de las mesas, por punto de nivel sobre o bajo 50
  porSocio: 400000,
  rebajaPorDeuda: 0, // el club se compra sin deudas
};

// Plata de la semana de un club (por mesa, salvo lo indicado). zonas más caras o más baratas multiplican el alquiler.
export const GASTOS = {
  alquilerPorMesa: 14000,
  mantenimientoPorMesa: 4500,
  servicios: 35000, // luz, agua, internet, por semana
  sueldoDeProfe: { base: 70000, porPuntoDeNivel: 1100 }, // un profe contratado; sube con su nivel
  sueldoDelAdministrador: 70000,
  sueldoDelKinesiologo: 55000, // v0.39: una sesión gratis por semana a cada socio lesionado o volviendo
  sueldoDelCommunityManager: 40000, // v0.41: publica por el club (ver data/redes.js: REDES_DEL_CLUB)
  inscripcionLiga: 420000, // por año
  inscripcionCopa: 260000, // por año
  zonaDelAlquiler: { caba: 1.3, vicenteLopez: 1.15, sanIsidro: 1.15, laPlata: 0.85, escobar: 0.85, florencioVarela: 0.8, laMatanza: 0.85 },
};

// Cuánto cobra el club. La cuota estándar es la de la economía del jugador (GASTOS_FIJOS.cuotaDelClub); el dueño la
// multiplica entre `minimo` y `maximo`. Los socios no pagan todas las semanas (faltan, se atrasan).
export const INGRESOS = {
  cuotaMinima: 0.6, cuotaMaxima: 1.8,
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
    porNivelDelClub: 0.012, porPrestigio: 0.03, porCuotaBaja: 1.2, porVisibilidad: 0.006, // v0.41: la visibilidad en redes (0 a 100)
  },
  bajaPorCuota: { desdeFactor: 1.25, chancePorPunto: 0.5 }, // chance de irse cada libro = (factor - desde) × chancePorPunto × 0.1
};

// Inversiones.
export const INVERSIONES = {
  mesaNueva: 700000,
  ampliarLocal: { porMesa: 160000, maximoDeMesas: 16 }, // sumar mesas obliga a un salto del alquiler (se ve en la caja)
  mejorarElLocal: { costo: 900000, nivelDelClub: 2 }, // vestuario, piso, iluminación: sube un poco el nivel de atracción
};

// Deuda y caja del club.
export const CAJA = {
  reservaDeSemanas: 8, // el dueño no retira por debajo de lo que gasta el club en estas semanas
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
