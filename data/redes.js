// Redes sociales y sponsors (v0.41). Todos los números están acá, en pesos de 2026 (se multiplican por el índice de inflación
// de la cuenta; ver engine/economia/cuenta.js), y se ajustan sin tocar la lógica (engine/redes/).
//
// Tres titulares tienen redes y sponsors, con las mismas reglas:
//   - la persona (el jugador y después el entrenador): seguidores propios (data/reputacion.js: SEGUIDORES), publicaciones,
//     community manager y contratos con marcas que le pagan por semana;
//   - el club propio (REDES_DEL_CLUB): visibilidad en vez de seguidores, community manager del club y auspicios que entran
//     a la caja del club.
// Los nombres de las marcas son inventados: ninguna es una empresa real.

// ---------------------------------------------------------------------------------------------------
// La persona

export const REDES = {
  semanasDelHistorial: 104, // de cuántas semanas guarda los seguidores
  // Desde cuándo tiene redes: publica, le ofrecen contratos y puede elegirlas como pasatiempo. (El community manager tiene su propia edad.)
  edadMinima: 13,
  motivoPorLaEdad: 'Las redes sociales son desde los {edad} años.',
  // Publicar (una franja del jugador o una acción del entrenador): amplía el alcance, que multiplica los seguidores a los que
  // tiende su fama. Cada publicación de más en la semana rinde menos, y el alcance se va olvidando (queda siempre arriba de 1
  // mientras siga publicando: con una por semana ronda 2, con cuatro ronda 3,6).
  publicar: {
    maximoPorSemana: 4,
    repeticion: 0.5, // la n-ésima publicación de la semana rinde 1 / (1 + repeticion × (n - 1))
    alcancePorPublicacion: 0.04,
    olvidoDelAlcance: 0.96, // por semana, de lo que pasa de 1
    alcanceMaximo: 6,
  },
  // Un community manager publica por él (sin gastar sus franjas) y cobra por semana.
  communityManager: { sueldoSemanal: 45000, publicacionesPorSemana: 1, edadMinima: 16 },
  // Momentos virales: un salto de seguidores (una parte de los que tiene más un mínimo) que después baja lento.
  viral: {
    chanceBase: 0.003, chancePorPublicacion: 0.004, chancePorTitulo: 0.04, // por semana
    enfriamientoSemanas: 26,
    salto: [0.15, 0.7], saltoMinimo: 30,
  },
  // El entrenador tiene fama de redes por su prestigio (0 a 100) multiplicado por esto; si la de jugador es mayor, vale esa.
  entrenador: { famaPorPrestigio: 0.8 },
};

// ---------------------------------------------------------------------------------------------------
// Sponsors: contratos con marcas. `fama` es la de redes (0 a 100, la mayor reputación de cada ámbito por su peso; ver
// engine/redes/redes.js). Cada escalón dice desde qué fama hay ofertas, cuánto pagan por semana (a nivel de referencia de
// seguidores; paga más o menos según los que tenga), cuántas semanas dura el contrato y cuántas publicaciones pide por ciclo.
// Pueden traer `maximo`, cuántas de ese escalón a la vez, y `haceLugar`: lo busca aunque tenga todos los contratos ocupados y, si
// acepta, ocupa el lugar del que menos le paga (la multa por dejarlo la pone la marca nueva).

export const SPONSORS = {
  chanceSemanal: 0.012, // de que llegue una oferta, × lo que supera la fama del escalón más bajo (tope 2,5 veces)
  ofertasPendientes: 2, // como mucho, a la espera de una respuesta
  semanasDeOferta: 8, // cuánto espera la marca una respuesta
  semanasDeCiclo: 4, // cada tanto se cuentan las publicaciones que pidió el contrato
  faltasParaRescindir: 2, // ciclos seguidos sin cumplir
  multaPorFalta: 1, // semanas de pago que le descuentan por un ciclo sin cumplir
  multaPorRescindir: 3, // semanas de pago si rescinde él
  renovacionConFama: 0.8, // para que le ofrezcan renovar tiene que conservar esta parte de la fama con la que firmó
  contratosPorFama: [[5, 1], [15, 2], [30, 3]], // [fama, cuántos contratos a la vez]
  pagoPorSeguidores: { exponente: 0.3, minimo: 0.8, maximo: 2 }, // el pago se multiplica por (seguidores / referencia) ^ exponente
  escalones: {
    comercio: {
      fama: 5, pagoSemanal: 25000, semanas: 52, publicaciones: 1, seguidoresDeReferencia: 300,
      marcas: ['Casa de Deportes Ríos', 'Panadería Doña Rosa', 'Gimnasio Fuerza Sur', 'Óptica Visión Clara', 'Ferretería Los Álamos', 'Pizzería La Esquina', 'Farmacia del Pueblo', 'Taller Hermanos Paz'],
    },
    marcaNacional: {
      fama: 15, pagoSemanal: 80000, semanas: 78, publicaciones: 2, seguidoresDeReferencia: 3000,
      marcas: ['Pampa Sport', 'Quebracho Tenis de Mesa', 'Andina Indumentaria', 'Vértigo Energy', 'Mate Fuerte', 'Súper Sur', 'Gomas Tornado', 'Río Ancho Seguros'],
    },
    marcaGlobal: {
      fama: 30, pagoSemanal: 300000, semanas: 104, publicaciones: 3, seguidoresDeReferencia: 60000, maximo: 1, haceLugar: true, // de a una (v0.132.0): piden exclusividad
      marcas: ['Vórtice Performance', 'Titán Rackets', 'Nórdica Pro', 'Aurora Global', 'Lumbre Sport', 'Meridiano Wear'],
    },
  },
};

// Los sponsors del entrenador (v0.96.0): las mismas marcas y los mismos contratos, con menos vidriera que un jugador. Pagan menos y las globales solo buscan a uno muy
// reconocido (fama 56 es prestigio 70; v0.136.0), de a una por vez. En la cima juntan más o menos otro sueldo. Lo que no figura acá es igual que en SPONSORS.
export const SPONSORS_DEL_ENTRENADOR = {
  escalones: {
    comercio: { pagoSemanal: 12000 },
    marcaNacional: { pagoSemanal: 30000 },
    marcaGlobal: { pagoSemanal: 100000, fama: 56 },
  },
};

// ---------------------------------------------------------------------------------------------------
// El club propio

export const REDES_DEL_CLUB = {
  // Visibilidad (0 a 100): sube con las publicaciones del dueño o del community manager y se olvida. Mueve el atractivo del
  // club para los socios (data/club.js: SOCIOS.atractivo.porVisibilidad) y su fama para los auspicios.
  visibilidad: { maxima: 100, porPublicacion: 1.2, repeticion: 0.5, maximoPorSemana: 3, olvido: 0.97 },
  communityManager: { publicacionesPorSemana: 1 }, // el sueldo está en data/club.js (GASTOS.sueldoDelCommunityManager)
  // La fama del club para los auspicios: nivel del club, prestigio del dueño y visibilidad (cada uno de 0 a 100) por estos pesos.
  fama: { nivel: 0.35, prestigio: 0.35, visibilidad: 0.3 },
  // Los auspicios pagan más con más mesas: (mesas / referencia) ^ exponente.
  pagoPorMesas: { referencia: 4, exponente: 0.5, minimo: 0.6, maximo: 2.5 },
  chanceSemanal: 0.012,
  contratosPorFama: [[10, 1], [22, 2]],
  parteDelTiempo: 0.7, // la parte del tiempo que un club tiene cubiertos los que le tocan (entre uno y otro espera ofertas): para saber cuánto vale
  escalones: {
    comercio: {
      fama: 10, pagoSemanal: 22000, semanas: 52, publicaciones: 1,
      marcas: ['Kiosco El Pelotazo', 'Carnicería Don Julio Sur', 'Heladería Polo Norte', 'Librería La Pluma', 'Estación de Servicio Ruta 2', 'Verdulería Los Tilos', 'Inmobiliaria Horizonte', 'Cerrajería Llave Maestra'],
    },
    marca: {
      fama: 22, pagoSemanal: 65000, semanas: 78, publicaciones: 2,
      marcas: ['Pampa Sport', 'Quebracho Tenis de Mesa', 'Andina Indumentaria', 'Vértigo Energy', 'Gomas Tornado', 'Súper Sur'],
    },
  },
};
