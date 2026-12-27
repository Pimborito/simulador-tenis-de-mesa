// Jugador: creación, nivel general y estado del día.
// Un jugador es un objeto plano (se guarda tal cual en la partida).

import { factorDeEntrenamiento } from './calidadDeEntrenamiento.js';
import { CLAVES_ATRIBUTOS, ESTILOS, ATRIBUTOS, ESCALA } from '../data/atributos.js';
import { HOBBIES } from '../data/actividades.js';
import { NOMBRES, APELLIDOS } from '../data/nombres.js';
import { limitar, interpolar } from './util.js';
import { crearFichaFederacion } from './federacion.js';
import { DIFERENCIA_TECHO_DAMAS, DESARROLLO_INICIAL, TECHO_MEDIO } from '../data/poblacion.js';
import { PRECOCIDAD, FENOMENO, parteDeMadurez } from '../data/madurez.js';
import { CHANCE_ZURDO } from '../data/dobles.js';
import { REACCION_EQUIPO } from '../data/series.js';
import { crearReputacion } from './reputacion.js';
import { sumarCansancio } from './carga.js';
import { eloDeNivel } from './ranking.js';

/**
 * Crea un jugador.
 * @param {object} op
 * @param {object} op.azar
 * @param {number} op.edad años
 * @param {number} [op.nivelBase] nivel inicial aproximado de los atributos técnicos
 * @param {number} [op.techoMedio] techo medio de los atributos (potencial)
 * @param {string} [op.estilo]
 * @param {string} [op.sexo] 'm' o 'f'
 * @param {number} [op.precocidad] 0 a 1,5 (oculta); si falta, sale al azar según el talento
 * @param {boolean} [op.puedeSerFenomeno] false para quien no puede serlo (por ejemplo, un adulto que empieza)
 * @param {number} [op.techoMaximo] tope del techo de cada atributo (ver ESCALA); si falta, el común o el del
 *   fenómeno
 * @param {string} [op.clubId]
 * @param {string} [op.zona]
 */
export function crearJugador({ azar, edad, nivelBase, techoMedio, estilo, sexo, nombre, precocidad, puedeSerFenomeno = true, techoMaximo, clubId = null, zona = null }) {
  sexo = sexo ?? (azar.chance(0.5) ? 'm' : 'f');
  const fenomeno = precocidad == null && puedeSerFenomeno && edad <= FENOMENO.edadMaxima && azar.chance(FENOMENO.chance);
  let talento = round2(limitar(azar.normal(1, 0.18), 0.6, 1.45));
  if (fenomeno) talento = round2(Math.max(talento, azar.entre(...FENOMENO.talentoMinimo)));
  precocidad = precocidad ?? (fenomeno ? round2(azar.entre(...FENOMENO.rangoPrecocidad)) : precocidadAlAzar(talento, azar));
  estilo = estilo ?? azar.elegirPonderado({ atacante: 5, allround: 3, defensor: 1 });
  techoMedio = techoMedio ?? techoMedioAlAzar(azar);
  if (fenomeno) techoMedio = Math.max(techoMedio, azar.entre(...FENOMENO.techoMedioMinimo));
  nivelBase = nivelBase ?? nivelInicialPorEdad(edad, techoMedio, precocidad, azar);
  techoMaximo = techoMaximo ?? (fenomeno ? ESCALA.techoFenomeno : ESCALA.techoComun);

  const atributos = {};
  const techos = {};
  for (const clave of CLAVES_ATRIBUTOS) {
    const categoria = ATRIBUTOS[clave].categoria;
    const pesoEstilo = ESTILOS[estilo].pesos[clave];
    // El techo varía por atributo alrededor del techo medio; el estilo empuja sus atributos clave.
    // Las damas tienen algo menos de techo en potencia y movilidad (data/poblacion.js).
    const diferenciaSexo = sexo === 'f' ? (DIFERENCIA_TECHO_DAMAS[clave] ?? 0) : 0;
    techos[clave] = Math.round(limitar(techoMedio + azar.normal(0, 7) + (pesoEstilo - 1) * 10 + diferenciaSexo, 15, techoMaximo));
    let base = nivelBase + azar.normal(0, 5) + (pesoEstilo - 1) * 6;
    // Lo físico crece hasta los 26 y baja desde los 30; lo mental crece hasta los 40.
    if (categoria === 'fisico') base = nivelBase * 0.8 + Math.min(edad, 26) * 1.2 - Math.max(0, edad - 30) * 0.8 + azar.normal(0, 5);
    if (categoria === 'mental') base = nivelBase * 0.7 + Math.min(edad, 40) * 0.8 + azar.normal(0, 5);
    // Nadie arranca por encima de lo que su madurez le permite a esa edad.
    atributos[clave] = round1(limitar(base, 1, techos[clave] * parteDeMadurez(clave, edad, precocidad)));
  }

  return {
    id: azar.nuevoId('j'),
    nombre: nombre ?? `${azar.elegir(NOMBRES[sexo])} ${azar.elegir(APELLIDOS)}`,
    sexo,
    edad,
    estilo,
    mano: azar.chance(CHANCE_ZURDO) ? 'zurda' : 'diestra',
    clubId,
    zona,
    atributos,
    techos,
    talento,
    precocidad,
    propensionLesion: round2(limitar(azar.normal(1, 0.25), 0.5, 1.8)),
    reaccionEquipo: reaccionEquipoAlAzar(azar), // oculta: cómo vive jugar en equipo (-1 se suelta, 1 se presiona)
    hobbyFavorito: azar.elegir(Object.keys(HOBBIES)),
    estado: {
      energia: 80,
      animo: 65,
      estres: 20,
      cansancio: 10,
      ritmo: 40,
      lesion: null, // { zona, gravedad, semanasRestantes, recaida } (ver engine/lesiones.js)
      volviendo: null, // vuelta gradual después de una lesión: { zona, semanasRestantes }
      kine: 0, // semanas que le quedan de protección por la kinesiología (v0.39; ver sesionDeKinesiologia)
      // `nutri`, `preparado` y `conProfeKinesiologo` (v0.117; opcionales): lo mismo con el nutricionista (v0.54) y con el preparador físico de su entrenador (v0.99)
      parate: null, // parate por quemarse: { semanasRestantes } (ver engine/cuidado.js)
      deViaje: null, // esta semana: { evento, conLaSeleccion, afuera } (ver salirDeViaje)
    },
    carga: null, // { habitual, semana }: se crea con la habitual de su nivel (ver engine/carga.js)
    experiencia: 0,
    elo: eloDeNivel(nivelBase), // rating interno: mide la fuerza real
    ratingFatm: null, // Rating FATM oficial; se asigna en su primer torneo nacional (ver engine/nacional/ratingFatm.js)
    federacion: crearFichaFederacion(),
    historial: {
      partidosJugados: 0, partidosGanados: 0, lesiones: 0, seriesEnEquipo: 0, titulosNacionales: 0, titulosAbiertos: {},
      lesionesPorZona: {}, lesionesGraves: 0, vecesQuemado: 0, motivoRetiro: null, // 'lesion' o 'quemado' si fue por eso
      medallasInternacionales: { oro: 0, plata: 0, bronce: 0 }, // en torneos continentales (todas las pruebas)
      viajes: [], // torneos de afuera del jugador del usuario: { anio, semana, evento, destino, costo, pagaLaFederacion }
      contratos: [], // en las ligas de Europa: { anio, tipo, liga, equipo, sueldo } (ver engine/internacional/mercadoEuropa.js)
      titulosEuropa: 0, // ligas de Europa ganadas con su equipo
    },
    parejas: {}, // partidos de dobles jugados con cada compañero (id → partidos), ver engine/dobles.js
    reputacion: crearReputacion(), // local, nacional e internacional (ver engine/reputacion.js)
    seguidores: 0, // en redes sociales (ver data/reputacion.js)
    // Si vive en Europa (base en Mirandela) con contrato en una liga: { tipo: 'temporada' | 'medioAnio' | 'beca', liga, equipoId,
    // desde, hasta, sueldo } (ver engine/internacional/mercadoEuropa.js). Mientras vive afuera no juega lo de FeTeMBA.
    residencia: null,
    retirado: false,
  };
}

/**
 * Techo medio de un jugador común (TECHO_MEDIO); extra corre la media (una afiliada más fuerte o más floja).
 * @param {number} [extra]
 */
export function techoMedioAlAzar(azar, extra = 0) {
  const { media, desvio, minimo, maximo } = TECHO_MEDIO;
  return limitar(azar.normal(media + extra, desvio), minimo, maximo);
}

/** Cómo vive jugar en equipo: la mayoría se suelta, algunos se presionan (data/liga.js). */
function reaccionEquipoAlAzar(azar) {
  const tipo = azar.elegirPonderado(REACCION_EQUIPO.reparto);
  return round2(azar.entre(...REACCION_EQUIPO.intensidad[tipo]));
}

/** Precocidad oculta: la mayoría baja; unos pocos prodigios, más seguido cuanto más talento. */
function precocidadAlAzar(talento, azar) {
  const p = PRECOCIDAD;
  if (azar.chance(p.chanceProdigio + Math.max(0, talento - 1) * p.chanceExtraPorTalento)) {
    return round2(azar.entre(...p.rangoProdigio));
  }
  return round2(limitar(azar.normal(p.media, p.desvio), 0, 0.6));
}

/** Techo que el jugador puede alcanzar hoy en un atributo, según su edad, su precocidad y, el usuario, cómo viene entrenando (engine/calidadDeEntrenamiento.js). */
export function techoAlcanzable(jugador, clave) {
  return Math.min(100, jugador.techos[clave] * factorDeEntrenamiento(jugador)) * parteDeMadurez(clave, jugador.edad, jugador.precocidad ?? 0);
}

/**
 * Nivel de arranque razonable para alguien que ya juega a cierta edad (desde los 45 se va perdiendo). Un chico
 * arranca, como mínimo, con la parte de su techo que la madurez (y su precocidad) le deja y que ya desarrolló
 * (DESARROLLO_INICIAL): así un prodigio del mundo inicial ya se nota.
 */
function nivelInicialPorEdad(edad, techoMedio, precocidad, azar) {
  const anios = Math.max(0, edad - 9);
  const desgaste = Math.max(0, edad - 45) * 0.5;
  const porEdad = limitar(10 + anios * 4.5 * (techoMedio / 65) - desgaste + azar.normal(0, 4), 5, techoMedio - 3 - desgaste);
  if (edad >= DESARROLLO_INICIAL.edadHasta) return porEdad;
  const desarrollo = interpolar(DESARROLLO_INICIAL.porEdad, edad) + azar.normal(0, DESARROLLO_INICIAL.desvio);
  return Math.max(porEdad, techoMedio * parteDeMadurez('derecha', edad, precocidad) * desarrollo);
}

/** Nivel general ponderado según el estilo del jugador (0 a 100 en Argentina; la élite mundial pasa de 100). */
export function nivelGeneral(jugador) {
  const pesos = ESTILOS[jugador.estilo].pesos;
  let suma = 0;
  let total = 0;
  for (const clave of CLAVES_ATRIBUTOS) {
    suma += jugador.atributos[clave] * pesos[clave];
    total += pesos[clave];
  }
  return round1(suma / total);
}

/**
 * Estado del día (para un entrenamiento o un partido).
 * Sale de energía, ánimo, estrés, cansancio y algo de azar.
 * Devuelve { tipo: 'malo' | 'normal' | 'inspirado', multiplicador, puntaje }.
 */
export function estadoDelDia(jugador, azar) {
  const e = jugador.estado;
  const puntaje =
    (e.energia / 100) * 0.35 +
    (e.animo / 100) * 0.3 +
    (1 - e.estres / 100) * 0.25 +
    (1 - e.cansancio / 100) * 0.1 +
    azar.normal(0, 0.1);

  if (puntaje < 0.42) return { tipo: 'malo', multiplicador: 0.5, puntaje };
  if (puntaje > 0.8) return { tipo: 'inspirado', multiplicador: 1.4, puntaje };
  // Entre medio, una curva suave para que "normal" no sea siempre idéntico.
  return { tipo: 'normal', multiplicador: 0.85 + (puntaje - 0.42) * 0.55, puntaje };
}

// Chance de retirarse de quien tiene contrato en una liga de Europa: vive de esto y casi nunca deja.
const RETIRO_CON_CONTRATO = 0.01;

/** Chance de retirarse al cerrar el año (jugadores del mundo y de los padrones de las otras afiliadas). */
export function probabilidadRetiro(j) {
  if (j.residencia?.tipo === 'temporada') return RETIRO_CON_CONTRATO;
  const nivel = nivelGeneral(j);
  let p = 0.02;
  if (j.edad >= 17 && j.edad <= 24) p += 0.06 - nivel / 2000; // muchos dejan al terminar la escuela
  if (j.edad > 30 && j.edad < 45) p += 0.025; // trabajo y familia
  if (j.edad > 60) p += (j.edad - 60) * 0.012; // los Maxi juegan muchos años
  if (j.edad > 75) p += 0.15;
  return limitar(p, 0, 0.6);
}

export function estaLesionado(jugador) {
  return Boolean(jugador.estado.lesion);
}

/**
 * Sale a un torneo internacional esta semana (con la Selección o por su cuenta, como un WTT): no juega lo de acá y,
 * si viaja afuera del país, carga el cansancio del viaje.
 */
export function salirDeViaje(jugador, { evento, conLaSeleccion = false, afuera = true, cansancio = 0 }) {
  jugador.estado.deViaje = { evento, conLaSeleccion, afuera };
  if (afuera) sumarCansancio(jugador, cansancio);
}

/** Si esta semana está en un torneo internacional o un selectivo: no juega lo demás. */
export function estaDeViaje(jugador) {
  return Boolean(jugador.estado.deViaje);
}

/** Si vive en Europa (ver engine/internacional/mercadoEuropa.js). */
export function viveAfuera(jugador) {
  return Boolean(jugador.residencia);
}

/**
 * Si puede jugar lo de acá (FeTeMBA, TMT, Liga y Copa, torneos abiertos de la FATM): no si vive afuera. Al Campeonato
 * Argentino, los selectivos y lo de la Selección sí vuelve.
 */
export function estaEnElPais(jugador) {
  return !jugador.residencia;
}

/** Si esta semana representa a la Selección (para los puntos promedio del Ranking Nacional). */
export function viajaConLaSeleccion(jugador) {
  return Boolean(jugador.estado.deViaje?.conLaSeleccion);
}

/**
 * Lleva a un jugador a un nivel general moviendo todos sus atributos por igual (el techo nunca queda por debajo) (para los jugadores que no entrenan
 * semana a semana: las selecciones de afuera y los rivales que se completan para un torneo).
 * @param {number} [tope] hasta dónde llega cada atributo
 */
export function llevarANivel(jugador, objetivo, tope = ESCALA.techoElite) {
  for (let vuelta = 0; vuelta < 3; vuelta++) {
    const diferencia = objetivo - nivelGeneral(jugador);
    for (const clave of CLAVES_ATRIBUTOS) {
      jugador.atributos[clave] = Math.round(limitar(jugador.atributos[clave] + diferencia, 1, tope) * 10) / 10;
      jugador.techos[clave] = Math.max(jugador.techos[clave], Math.ceil(jugador.atributos[clave]));
    }
  }
}

const round1 = (x) => Math.round(x * 10) / 10;
const round2 = (x) => Math.round(x * 100) / 100;
