// Consejos del profe (v0.58; datos y textos en data/consejos.js). El profe del club del jugador le dice qué le conviene
// cada semana (descansar, llegar fresco a un torneo, cuidarse la lesión, despejar la cabeza, trabajar lo que le falta, ir
// a un campamento...) y, antes de un partido en vivo, cómo jugarlo.
//
// No ve el estado exacto: lo estima con ruido. El ruido baja con la relación y con el nivel del profe, y es menor si el
// tema es de su especialidad; el carácter lo inclina (el exigente no ve todo el cansancio, el contenedor lo exagera). Todo
// sale de funciones puras del estado de la partida (el ruido es un hash, no gasta el azar), así que la misma semana da
// siempre los mismos consejos y la pantalla puede pedirlos las veces que quiera. Lo único que se guarda es el seguimiento
// (`usuario.consejos`, opcional: cuántos le dio y cuántos siguió); seguir o ignorar un consejo mueve la relación.

import { llenar, minuscula, mayuscula, concordancia, concordanciaDeVarios } from '../textos.js';
import { CONSEJOS, TEXTOS, TEXTOS_DE_PARTIDO, TEXTOS_DE_DOBLES, FRASES_DE_DUDA } from '../../data/consejos.js';
import { PLAN_DEL_PROFE } from '../../data/planDelProfe.js';
import { ATRIBUTOS, ESTILOS } from '../../data/atributos.js';
import { EJERCICIOS } from '../../data/ejercicios.js';
import { SAQUES_DETALLADOS, RECEPCIONES_DETALLADAS, TERCERAS_DETALLADAS } from '../../data/golpes.js';
import { efectividadDeRecepcion, efectividadDeGolpe } from '../partido/efectividad.js';
import { golpesPosibles } from '../partido/posibles.js';
import { RELACION_PROFE } from '../../data/carrera.js';
import { CAMPAMENTOS } from '../../data/campamentos.js';
import { EVENTOS_CALENDARIO, TIPOS_EVENTO } from '../../data/calendario.js';
import { nivelGeneral, techoAlcanzable } from '../jugador.js';
import { clubDe } from '../mundo.js';
import { juegaFederacion } from '../tmt.js';
import { categoriasPosibles } from '../circuito.js';
import { nombreDeZona } from '../lesiones.js';
import { limitar, interpolar } from '../util.js';
import { puedeIrDeCampamento, costoDelCampamento } from './campamento.js';
import { estaDeVacaciones, suSemana, tieneClases } from './escuela.js';
import { nombrarTorneo } from './inscripciones.js';
import { escribirElTope, torneosQueVienen } from './torneosQueVienen.js';
import { TORNEOS_QUE_VIENEN } from '../../data/torneosQueVienen.js';
import { pesos } from '../economia/cuenta.js';
import { gastoEnFranjas } from '../economia/semanaDelJugador.js';
import { cambiarRelacion, ejerciciosDelClub, profeEnSuClub, relacionActual } from './profe.js';
import { estaEnMirandela, torneoDeSuConcentracion, PROFE_MIRANDELA } from '../internacional/mirandela.js';
import { playoffDeSuEquipo } from '../internacional/ligasEuropa.js';

// --- Ruido determinista --------------------------------------------------------------------------------------------------

/** Un número de 0 a 2^32-1 que depende solo del texto (FNV-1a con una mezcla final). */
function hashear(texto) {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) { h ^= texto.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return h >>> 0;
}
/** Un número de -1 a 1 que depende solo del texto. */
const unidad = (texto) => (hashear(texto) / 4294967295) * 2 - 1;
/** Una variante de una lista, elegida por el texto. */
export const variante = (lista, texto) => lista[hashear(texto) % lista.length];

// --- El profe y lo que ve ------------------------------------------------------------------------------------------------

/** El profe que le habla al jugador: el del centro si está en Mirandela (v0.82) y, si no, el de su club (null si no tiene). */
export function profeDelConsejo(partida) {
  const { mundo, usuario } = partida;
  if (estaEnMirandela(mundo, usuario)) return PROFE_MIRANDELA;
  return profeEnSuClub(clubDe(mundo, usuario), usuario);
}

/**
 * Cómo ve un profe a un jugador: cada estimación sale con ruido (de -1 a 1 por el ruido máximo de ese tema) y el sesgo de su
 * carácter. `grupo` es el dominio donde cuenta su especialidad (ver dominioDeLaEspecialidad). La usan el profe con su alumno y, en la etapa
 * entrenador, el principal del club con los alumnos de su ayudante (engine/entrenador/consejosDelPrincipal.js).
 * @param {{ mundo, profe, jugador, relacion: number, factor?: number }} op `relacion`: con quien recibe el consejo (0 a 100); `factor` multiplica
 *   el ruido (más de 1 si lo conoce menos)
 */
export function miradaDelProfe({ mundo, profe, jugador, relacion, factor = 1 }) {
  const R = CONSEJOS.ruido;
  const base = `${profe.id}|${jugador.id}|${mundo.anio}|${mundo.semana}`;
  const sesgo = CONSEJOS.sesgoPorCaracter[profe.caracter] ?? CONSEJOS.sesgoPorCaracter.equilibrado;
  const ruidoMaximo = (grupo) => interpolar(R.porRelacion, relacion) * interpolar(R.porNivelDelProfe, profe.nivel ?? 50) * factor
    * (CONSEJOS.dominioDeLaEspecialidad[profe.especialidad]?.includes(grupo) ? R.enSuEspecialidad : 1);
  /** Lo que ve de una variable de estado (cansancio, estres, ritmo): { valor, ruido }. */
  const ver = (variable, real) => {
    const ruido = ruidoMaximo(variable);
    return { valor: limitar(real + (sesgo[variable] ?? 0) + unidad(`${base}|${variable}`) * ruido, 0, 100), ruido };
  };
  return { relacion, base, ruidoMaximo, ver };
}

/** Lo que el profe ve del jugador del usuario. */
const mirada = ({ mundo, usuario }, profe) => miradaDelProfe({ mundo, profe, jugador: usuario, relacion: relacionActual(usuario) });

/** Qué tan seguro lo dice el profe (0 a 1) según su ruido. */
export function seguridadDe(ruido) {
  const s = CONSEJOS.seguridad;
  return limitar(1 - (ruido - s.ruidoSeguro) / (s.ruidoInseguro - s.ruidoSeguro), 0, 1);
}

// --- El calendario ---------------------------------------------------------------------------------------------------------

/** El torneo importante más cercano que puede jugar (de esta semana a las próximas): { tipo, nombre, semanas } o null. */
export function torneoImportanteCerca(partida) {
  const { mundo, usuario } = partida;
  if (estaEnMirandela(mundo, usuario)) return torneoCercaEnEuropa(mundo, usuario);
  if (!juegaFederacion(usuario)) return null;
  let mejor = null;
  for (const e of EVENTOS_CALENDARIO) {
    if ((CONSEJOS.torneos[e.tipo] ?? 0) < 2) continue;
    const semanas = (e.semana - mundo.semana + 52) % 52;
    if (semanas > CONSEJOS.semanasDeAnticipacion || (mejor && semanas >= mejor.semanas)) continue;
    if (e.tipo.startsWith('superSerie') && !categoriasPosibles(e.tipo, usuario, e.semana).length) continue;
    mejor = { tipo: e.tipo, nombre: TIPOS_EVENTO[e.tipo]?.nombre ?? e.tipo, semanas };
  }
  return mejor;
}

/** Lo mismo en el centro (v0.82): el torneo de la concentración o, si vive allá, el play-off de su liga. */
function torneoCercaEnEuropa(mundo, usuario) {
  const deLaSeleccion = torneoDeSuConcentracion(mundo, usuario);
  if (deLaSeleccion) return deLaSeleccion.semanas <= CONSEJOS.semanasDeAnticipacion ? { tipo: 'concentracion', ...deLaSeleccion } : null;
  const playoff = usuario.residencia ? playoffDeSuEquipo(mundo, usuario.residencia.equipoId) : null;
  return playoff && playoff.semanas <= CONSEJOS.semanasDeAnticipacion ? { tipo: 'playoffEuropa', nombre: playoff.nombre, semanas: playoff.semanas } : null;
}

export const cuando = (semanas) => (semanas === 0 ? 'esta semana' : semanas === 1 ? 'la semana que viene' : `en ${semanas} semanas`);

// --- Los consejos de la semana ---------------------------------------------------------------------------------------------

/** El ejercicio del club (de los que se le puede pedir al profe) que más trabaja un atributo, o null. */
export function ejercicioParaTrabajar(clave, edad) {
  const candidatos = ejerciciosDelClub(edad).filter((id) => (EJERCICIOS[id].atributos[clave] ?? 0) > 0);
  candidatos.sort((a, b) => (EJERCICIOS[b].atributos[clave] - EJERCICIOS[a].atributos[clave]) || (EJERCICIOS[a].carga - EJERCICIOS[b].carga));
  return candidatos[0] ?? null;
}

/** Cuánto le falta en un atributo frente a su nivel, como lo ve el profe: { clave, brecha, ruido }, o null si no se nota o ya no puede crecer ahí. */
export function loQueLeFaltaEn(jugador, clave, m) {
  const U = CONSEJOS.umbrales;
  const ruido = m.ruidoMaximo('atributos') * CONSEJOS.ruido.enAtributos;
  const brecha = nivelGeneral(jugador) - (jugador.atributos[clave] + unidad(`${m.base}|atributo|${clave}`) * ruido);
  if (brecha < U.debilidad || techoAlcanzable(jugador, clave) - jugador.atributos[clave] < U.margenDelTecho) return null;
  return { clave, brecha, ruido };
}

/** El atributo de los que valora su estilo que más le falta (como lo ve el profe): { clave, brecha, peso, ruido } o null. */
export function debilidadDelJugador(jugador, m) {
  let mejor = null;
  for (const [clave, peso] of Object.entries(ESTILOS[jugador.estilo].pesos)) {
    const falta = peso >= CONSEJOS.umbrales.pesoMinimoDeDebilidad ? loQueLeFaltaEn(jugador, clave, m) : null;
    if (falta && (!mejor || falta.brecha * peso > mejor.brecha * mejor.peso)) mejor = { ...falta, peso };
  }
  return mejor;
}

/**
 * Cómo ve el profe al jugador esta semana, con su ruido y su carácter: lo mismo que mira para los consejos. Lo usa el plan de la semana
 * (engine/carrera/planDelProfe.js). null si no hay profe.
 * @returns {{ profe, cansancio, estres, ritmo, torneo, debilidad, lesion, volviendo }|null}
 */
export function loQueVeElProfe(partida) {
  const profe = profeDelConsejo(partida);
  if (!profe) return null;
  const { estado } = partida.usuario;
  const m = mirada(partida, profe);
  const ver = (variable) => m.ver(variable, estado[variable]).valor;
  return {
    profe, cansancio: ver('cansancio'), estres: ver('estres'), ritmo: ver('ritmo'), torneo: torneoImportanteCerca(partida),
    debilidad: debilidadDelJugador(partida.usuario, m), lesion: estado.lesion ?? null, volviendo: estado.volviendo ?? null,
  };
}

/** El torneo importante más cercano para el que tiene que guardar plata, o null: puede llegar, pero gastando menos en clases y salidas que en su semana de siempre. */
function torneoParaElQueGuardar(partida) {
  const gustos = gastoEnFranjas(partida.economia, suSemana(partida), { sinSalud: true });
  if (!gustos) return null;
  return torneosQueVienen(partida).torneos.find(({ tipo, semanas, llega }) => (CONSEJOS.torneos[tipo] ?? 0) >= 2 && semanas <= TORNEOS_QUE_VIENEN.avisaElProfe && llega.clave === 'guardando' && gustos > llega.tope) ?? null;
}

/** Saldo de la cuenta en "sueldos" de un campamento barato: alcanza para el campamento varias veces. */
const alcanzaParaCampamento = (partida, tipo) => partida.economia.saldo >= costoDelCampamento(partida.economia, tipo) * CONSEJOS.umbrales.saldoEnCampamentos;

/**
 * Los consejos del profe para esta semana (como mucho CONSEJOS.maximoPorSemana, los de más prioridad). Función pura.
 * Cada uno: { tema, titulo, texto, motivo, seguridad, prioridad, accion, cumple, real }; `cumple` dice qué hay que haber hecho en la
 * semana para decir que lo siguió (null si solo informa y no se cuenta), y `real` qué tenía que ser cierto del estado para que el profe tenga razón (para las pruebas).
 * @returns {{ profe: object|null, consejos: Array }}
 */
export function consejosDeLaSemana(partida) {
  const profe = partida.etapa === 'jugador' ? profeDelConsejo(partida) : null;
  if (!profe) return { profe: null, consejos: [] };
  const { usuario } = partida;
  const U = CONSEJOS.umbrales;
  const m = mirada(partida, profe);
  const torneo = torneoImportanteCerca(partida);
  const lesionado = usuario.estado.lesion;
  const volviendo = usuario.estado.volviendo;
  const candidatos = [];
  const extra = (tema, base) => base
    + (CONSEJOS.dominioDeLaEspecialidad[profe.especialidad]?.includes(CONSEJOS.temaDeEspecialidad[tema]) ? CONSEJOS.prioridadExtra.especialidad : 0)
    + (CONSEJOS.prioridadExtra[profe.caracter]?.[tema] ?? 0);
  const poner = (tema, plantilla, vars = {}, ruido = 0) => candidatos.push({ tema, ...plantilla, vars, ruido, prioridad: extra(tema, plantilla.prioridad) });
  const kine = usuario.edad >= 12;
  const enElCentro = estaEnMirandela(partida.mundo, usuario); // allá los turnos los arma el centro: no se le pide que sume o falte

  if (lesionado) {
    poner('lesionado', {
      prioridad: CONSEJOS.prioridad.lesionado, grupo: 'cuerpo',
      accion: kine ? { mensaje: 'poner', actividad: 'kinesiologia', texto: 'Poné kinesiología en una franja' } : { mensaje: 'poner', actividad: 'descanso', texto: 'Poné descansos' },
      cumple: kine ? { franjas: { kinesiologia: 1 } } : { franjas: { descanso: 2 } },
      motivo: `Lesión: ${nombreDeZona(lesionado.zona)}`, real: { lesion: true },
    }, { zona: nombreDeZona(lesionado.zona) });
  } else if (volviendo) {
    poner('volviendo', {
      prioridad: CONSEJOS.prioridad.volviendo, grupo: 'cuerpo',
      accion: kine ? { mensaje: 'poner', actividad: 'kinesiologia', texto: 'Poné kinesiología y bajá la carga' } : { mensaje: 'poner', actividad: 'descanso', texto: 'Bajá la carga' },
      cumple: { o: [{ franjas: { kinesiologia: 1 } }, { picoMaximo: CONSEJOS.carga.bajoHasta }] },
      motivo: 'Está volviendo de una lesión', real: { volviendo: true },
    });
  }

  // La carga: cansancio alto o un torneo cerca con algo de cansancio. Un solo consejo (el que más pesa).
  const cansancio = m.ver('cansancio', usuario.estado.cansancio);
  if (!lesionado && !volviendo) {
    const bajar = { mensaje: 'poner', actividad: 'descanso', texto: enElCentro ? 'Poné descansos en tus franjas' : 'Bajá la carga: descansos o sesiones suaves' };
    const cumpleBajar = { o: [{ picoMaximo: CONSEJOS.carga.bajoHasta }, { franjas: { descanso: 2 } }] };
    if (torneo && cansancio.valor >= U.cansancio - 10) {
      poner('llegarFresco', {
        prioridad: CONSEJOS.prioridad.llegarFresco, grupo: 'carga', accion: bajar, cumple: cumpleBajar,
        motivo: `${torneo.nombre} ${cuando(torneo.semanas)}`, real: { variable: 'cansancio', min: U.cansancio - 20 },
      }, { torneo: torneo.nombre, cuando: cuando(torneo.semanas) }, cansancio.ruido);
    } else if (cansancio.valor >= U.cansancio) {
      poner('descansarMucho', {
        prioridad: cansancio.valor >= U.cansancioMuyAlto ? CONSEJOS.prioridad.descansarMucho : CONSEJOS.prioridad.descansarMucho - 25, grupo: 'carga',
        accion: bajar, cumple: cumpleBajar, motivo: 'Lo ve cansado', real: { variable: 'cansancio', min: U.cansancio - 15 },
      }, {}, cansancio.ruido);
    }
  }

  // La cabeza.
  const estres = m.ver('estres', usuario.estado.estres);
  if (estres.valor >= U.estres) {
    const psicologo = usuario.edad >= U.edadPsicologo;
    poner('estres', {
      prioridad: CONSEJOS.prioridad.estres + (estres.valor >= U.estresMuyAlto ? 5 : 0), grupo: 'cabeza',
      accion: { mensaje: 'poner', actividad: psicologo ? 'psicologo' : 'charlaProfe', texto: psicologo ? 'Poné una sesión con el psicólogo' : 'Poné una charla con el profe' },
      cumple: { o: [{ franjas: { psicologo: 1 } }, { franjas: { charlaProfe: 1 } }] }, motivo: 'Lo ve estresado', real: { variable: 'estres', min: U.estres - 15 },
    }, {}, estres.ruido);
  }

  // Ritmo: poco para lo que viene.
  if (!enElCentro && !lesionado && !volviendo && torneo && cansancio.valor < U.cansancio) {
    const ritmo = m.ver('ritmo', usuario.estado.ritmo);
    if (ritmo.valor <= (profe.caracter === 'exigente' ? U.ritmoBajoExigente : U.ritmoBajo)) {
      poner('ritmo', {
        prioridad: CONSEJOS.prioridad.ritmo, grupo: 'carga', accion: { mensaje: 'poner', actividad: 'club', texto: 'Sumá sesiones de club esta semana' },
        cumple: { picoMinimo: CONSEJOS.carga.subioDesde }, motivo: `Le falta ritmo para ${torneo.nombre}`, real: { variable: 'ritmo', max: U.ritmoBajoExigente + 15 },
      }, { torneo: torneo.nombre }, ritmo.ruido);
    }
  }

  // Afinar para un torneo que viene, estando bien.
  if (torneo && torneo.semanas <= 1 && !lesionado && !volviendo && cansancio.valor < U.cansancio - 10) {
    const ejercicio = profe.especialidad === 'tactica' ? 'recepcionVariada' : 'saqueTerceraBola';
    poner('afinar', {
      prioridad: CONSEJOS.prioridad.afinar, grupo: 'torneo', accion: { mensaje: 'pedirEjercicio', ejercicio, texto: `Pedile ${EJERCICIOS[ejercicio].nombre.toLowerCase()} al profe` },
      cumple: { pedido: ejercicio }, motivo: `${torneo.nombre} ${cuando(torneo.semanas)}`, real: { variable: 'cansancio', max: U.cansancio + 10 },
    }, { torneo: torneo.nombre, ejercicio: EJERCICIOS[ejercicio].nombre.toLowerCase() }, cansancio.ruido);
  }

  // Venir al club.
  const sinClub = usuario.consejos?.semanasSinClub ?? 0;
  if (!enElCentro && !lesionado && !volviendo && sinClub >= U.semanasSinClub) {
    poner('faltasAlClub', {
      prioridad: CONSEJOS.prioridad.faltasAlClub, grupo: 'club', accion: { mensaje: 'poner', actividad: 'club', texto: 'Poné al menos dos sesiones de club' },
      cumple: { sesionesDeClubMinimo: 2 }, motivo: `${sinClub} semanas sin ir al club`, real: { semanasSinClub: U.semanasSinClub },
    }, { sinClub });
  }

  // Lo que le falta y las formas de trabajarlo (ejercicio, preparador, psicólogo, análisis de video, campamento).
  const debil = lesionado ? null : debilidadDelJugador(partida.usuario, m);
  let debilidad = null;
  if (debil) {
    const atributo = ATRIBUTOS[debil.clave];
    const nombre = atributo.nombre.toLowerCase();
    const base = { prioridad: CONSEJOS.prioridad.debilidad, grupo: 'atributo', real: { atributo: debil.clave, brecha: U.debilidad - 6 } };
    if (atributo.categoria === 'tecnico') {
      const ejercicio = ejercicioParaTrabajar(debil.clave, usuario.edad);
      if (ejercicio) debilidad = { tema: 'debilidad', ...base, accion: { mensaje: 'pedirEjercicio', ejercicio, texto: `Pedile ${EJERCICIOS[ejercicio].nombre.toLowerCase()} al profe` }, cumple: { pedido: ejercicio }, motivo: `${atributo.nombre} por debajo de su nivel`, vars: { atributo: nombre, ejercicio: EJERCICIOS[ejercicio].nombre.toLowerCase() }, categoria: 'tecnico' };
    } else if (atributo.categoria === 'fisico' && usuario.edad >= 12) {
      debilidad = { tema: 'debilidadFisica', ...base, accion: { mensaje: 'poner', actividad: 'preparador', texto: 'Poné una sesión con el preparador físico' }, cumple: { franjas: { preparador: 1 } }, motivo: `${atributo.nombre} por debajo de su nivel`, vars: { atributo: nombre }, categoria: 'fisico' };
    } else if (atributo.categoria === 'mental' && usuario.edad >= U.edadPsicologo) {
      const video = debil.clave === 'lecturaTactica';
      debilidad = { tema: 'debilidadMental', ...base, accion: { mensaje: 'poner', actividad: video ? 'analisisVideo' : 'psicologo', texto: video ? 'Poné una franja de análisis de video' : 'Poné una sesión con el psicólogo' }, cumple: { franjas: { [video ? 'analisisVideo' : 'psicologo']: 1 } }, motivo: `${atributo.nombre} por debajo de su nivel`, vars: { atributo: nombre }, categoria: 'mental' };
    }
    if (debilidad) {
      const { tema, ...resto } = debilidad;
      poner(tema, resto, debilidad.vars, debil.ruido);
    }
  }

  // Guardar para un torneo importante, si puede llegar pero no como viene gastando.
  const paraGuardar = enElCentro ? null : torneoParaElQueGuardar(partida);
  if (paraGuardar) {
    const { tipo, nombre, semanas, costo, llega } = paraGuardar;
    const torneoConArticulo = nombrarTorneo(tipo);
    const fecha = cuando(semanas);
    poner('guardarPlata', {
      prioridad: CONSEJOS.prioridad.guardarPlata, grupo: 'plata', accion: { mensaje: 'ver', pantalla: 'torneosQueVienen', texto: 'Mirá los torneos que vienen' },
      cumple: null, motivo: `${nombre} ${fecha}: ${pesos(costo)}`, real: {},
    }, { torneo: torneoConArticulo, Torneo: mayuscula(torneoConArticulo), cuando: fecha, Cuando: mayuscula(fecha), costo: pesos(costo), tope: escribirElTope(llega.tope) });
  }

  // Un campamento cuando no hay torneos cerca, le sirve y no tiene que faltar a la escuela.
  if (!tieneClases(partida) && !lesionado && !volviendo && (!torneo || torneo.semanas > 2) && usuario.edad >= CAMPAMENTOS.edadMinima) {
    const ritmo = m.ver('ritmo', usuario.estado.ritmo);
    const tipo = debilidad?.categoria === 'tecnico' ? 'tecnico' : debilidad?.categoria === 'fisico' ? 'fisico' : ritmo.valor < 50 ? 'competitivo' : null;
    if (tipo && puedeIrDeCampamento(partida, tipo).ok && alcanzaParaCampamento(partida, tipo)) {
      poner('campamento', {
        prioridad: CONSEJOS.prioridad[estaDeVacaciones(partida) ? 'campamentoEnVacaciones' : 'campamento'], grupo: 'campamento', accion: { mensaje: 'campamento', tipoDeCampamento: tipo, texto: `Ir a un campamento ${tipo}` },
        cumple: { campamento: tipo }, motivo: 'Sin torneos a la vista y con tiempo para mejorar', real: {},
      }, { tipo }, ritmo.ruido);
    }
  }

  // Los dos más importantes, sin repetir el grupo (no tiene sentido decir dos cosas de la carga).
  candidatos.sort((a, b) => b.prioridad - a.prioridad);
  const dichos = [];
  const grupos = new Set();
  for (const c of candidatos) {
    if (dichos.length >= CONSEJOS.maximoPorSemana) break;
    if (grupos.has(c.grupo)) continue;
    grupos.add(c.grupo);
    dichos.push(redactar(c, partida.usuario, profe, m));
  }
  return { profe, consejos: dichos };
}

/** El texto de un candidato: la variante del carácter del profe y, si no está seguro, un "creo que". */
function redactar(c, usuario, profe, m) {
  const t = TEXTOS[c.tema];
  const variantes = t[profe.caracter] ?? t.equilibrado;
  const vars = { ...concordancia(usuario), ...c.vars };
  let texto = llenar(variante(variantes, `${m.base}|${c.tema}`), vars);
  const seguridad = c.ruido ? seguridadDe(c.ruido) : 1;
  if (seguridad < CONSEJOS.seguridad.umbralDeDuda) texto = `${variante(FRASES_DE_DUDA, `${m.base}|${c.tema}|duda`)} ${minuscula(texto)}`;
  return {
    tema: c.tema, titulo: llenar(t.titulo, vars), texto, motivo: c.motivo, seguridad: Math.round(seguridad * 100) / 100,
    prioridad: c.prioridad, accion: c.accion, cumple: c.cumple, real: c.real,
  };
}

// --- ¿Tenía razón? (para las pruebas) --------------------------------------------------------------------------------------

/** Si lo que dijo el profe es cierto del estado real del jugador (antes de jugar la semana). */
export function teniaRazon(partida, consejo) {
  const { usuario } = partida;
  const r = consejo.real ?? {};
  if (r.lesion) return Boolean(usuario.estado.lesion);
  if (r.volviendo) return Boolean(usuario.estado.volviendo);
  if (r.semanasSinClub) return (usuario.consejos?.semanasSinClub ?? 0) >= r.semanasSinClub;
  if (r.atributo) return nivelGeneral(usuario) - usuario.atributos[r.atributo] >= r.brecha;
  if (r.variable) {
    const valor = usuario.estado[r.variable];
    return (r.min === undefined || valor >= r.min) && (r.max === undefined || valor <= r.max);
  }
  return true;
}

// --- Seguimiento -------------------------------------------------------------------------------------------------------------

const franjasDe = (plantilla, tipo) => Object.values(plantilla).reduce((n, dia) => n + Object.values(dia).filter((f) => f?.tipo === tipo).length, 0);

/** Si lo que hizo en la semana cumple una condición de `cumple` (ver consejosDeLaSemana). */
function cumplio(cumple, ctx) {
  if (cumple.o) return cumple.o.some((c) => cumplio(c, ctx));
  if (cumple.franjas && !Object.entries(cumple.franjas).every(([tipo, minimo]) => franjasDe(ctx.plantilla, tipo) >= minimo)) return false;
  if (cumple.picoMaximo !== undefined && !(ctx.pico <= cumple.picoMaximo)) return false;
  if (cumple.picoMinimo !== undefined && !(ctx.pico >= cumple.picoMinimo)) return false;
  if (cumple.pedido && ctx.pedido !== cumple.pedido) return false;
  if (cumple.campamento && ctx.campamento !== cumple.campamento) return false;
  if (cumple.sesionesDeClubMinimo !== undefined && ctx.sesionesDeClub < cumple.sesionesDeClubMinimo) return false;
  return true;
}

/**
 * Cierra la semana: cuenta qué consejos siguió, mueve la relación con el profe y lleva las semanas sin ir al club.
 * @param {Array} consejos los que dio el profe al empezar la semana
 * @param {{ plantilla: object, pico: number, pedido: string|null, campamento: string|null, sesionesDeClub: number, sinPlata?: string[], conElPlan?: boolean }} ctx lo que
 *   hizo; `conElPlan` (v0.81) si la semana fue la que armó el profe, tal cual (seguirlo así suma menos relación); `sinPlata` son los conceptos que no pudo pagar (ver engine/economia/semanaDelJugador.js): un consejo que no pudo seguir por plata
 *   no cuenta ni a favor ni en contra (`seguido: null`)
 * @returns {Array<{ tema, seguido }>}
 */
export function registrarSeguimiento(partida, consejos, ctx) {
  const { usuario } = partida;
  const c = (usuario.consejos ??= { dados: 0, seguidos: 0, ignorados: 0, rachas: {}, semanasSinClub: 0 });
  const S = CONSEJOS.seguimiento;
  const resultado = [];
  for (const consejo of consejos) {
    if (!consejo.cumple) continue; // solo informa: hacerle caso o no, no cuenta
    const seguido = cumplio(consejo.cumple, ctx);
    const concepto = consejo.accion?.mensaje === 'campamento' ? 'campamento' : consejo.accion?.actividad;
    if (!seguido && ctx.sinPlata?.includes(concepto)) { resultado.push({ tema: consejo.tema, seguido: null }); continue; }
    c.dados += 1;
    if (seguido) {
      c.seguidos += 1;
      c.rachas[consejo.tema] = 0;
      cambiarRelacion(usuario, S.relacionSiLoSigue * (ctx.conElPlan ? PLAN_DEL_PROFE.relacionPorConsejoSeguido : 1));
    } else {
      c.ignorados += 1;
      c.rachas[consejo.tema] = (c.rachas[consejo.tema] ?? 0) + 1;
      if (consejo.prioridad >= S.prioridadQueEnoja || c.rachas[consejo.tema] >= S.semanasSeguidasQueEnoja) cambiarRelacion(usuario, S.relacionSiLoIgnora);
    }
    resultado.push({ tema: consejo.tema, seguido });
  }
  c.semanasSinClub = ctx.sesionesDeClub === 0 && !usuario.estado.lesion && !usuario.residencia ? c.semanasSinClub + 1 : 0;
  return resultado;
}

// --- El partido en vivo ------------------------------------------------------------------------------------------------------

/** El valor de un atributo de golpe; 'lado' es el promedio de derecha y revés (en el partido depende de la zona). */
const valorDe = (atributos, clave) => (clave === 'lado' ? (atributos.derecha + atributos.reves) / 2 : atributos[clave]);

/** Lo que el profe ve de un rival: sus atributos con ruido (conoce menos al rival que a su alumno, y más si es táctico). */
function verRival(partida, profe, rival) {
  const m = mirada(partida, profe);
  const R = CONSEJOS.ruido;
  const lectura = Math.max(0.5, (profe.especialidad === 'tactica' ? 1.3 : 1) * interpolar([[20, 0.7], [50, 1], [90, 1.4]], profe.nivel ?? 50));
  const ruido = (R.rivalBase + interpolar(R.porRelacion, m.relacion) * 0.3) / lectura;
  const atributos = Object.fromEntries(Object.entries(rival.atributos).map(([clave, v]) => [clave, v + unidad(`${m.base}|rival|${rival.id}|${clave}`) * ruido]));
  return { atributos, estilo: rival.estilo, ruido };
}

/**
 * Qué plan, qué saque y qué tercera bola convienen contra un rival (o contra una pareja, con el promedio de los dos).
 * @param {object} op `mio`: los atributos del que juega; `a`: los del rival como los ve el profe; `estilo`: el del rival; `diferencia`: de nivel a favor
 * @returns {{ plan, saque, tercera }} claves de PLANES_TACTICOS, SAQUES_DETALLADOS y TERCERAS_DETALLADAS
 */
function jugadaContra({ mio, a, estilo, diferencia }) {
  const P = CONSEJOS.partido;

  // El plan: se le juega al lado flojo; si no hay uno claro, según quién es mejor.
  let plan = 'equilibrado';
  if (a.derecha - a.reves >= P.diferenciaDeLado) plan = 'atacarReves';
  else if (a.reves - a.derecha >= P.diferenciaDeLado) plan = 'atacarDerecha';
  else if (diferencia >= P.diferenciaParaApretar && valorDe(mio, 'lado') - mio.bloqueo >= P.ataqueParaApretar && !(estilo === 'defensor' && Math.max(mio.derecha, mio.reves) - a.defensa < P.pesoDeLaDefensaRival)) plan = 'agresivo';
  else if (diferencia <= -P.diferenciaParaAsegurar) plan = 'seguro';

  // El saque que menos le conviene a su mejor recepción: la afinidad de cada recepción con la pelota que deja el saque (las reglas del motor) más
  // cuánto domina el rival esa recepción; y el que más le sale a quien saca: un saque de riesgo le cuesta más al que tiene poco saque.
  const mejorRecepcion = (saque) => Object.entries(golpesPosibles('recepcion', SAQUES_DETALLADOS[saque].pelota))
    .map(([clave, r]) => ({ clave, valor: efectividadDeRecepcion(clave, SAQUES_DETALLADOS[saque].pelota) + (valorDe(a, r.atributo) / 100) * P.pesoDeLaRecepcionRival }))
    .sort((x, y) => y.valor - x.valor)[0];
  const falloDelSaque = 1 - valorDe(mio, 'saque') / 100;
  const puntajeDeSaque = (saque) => mejorRecepcion(saque).valor + P.pesoDelRiesgoDelSaque * SAQUES_DETALLADOS[saque].riesgo * falloDelSaque;
  const saque = Object.keys(SAQUES_DETALLADOS).sort((x, y) => puntajeDeSaque(x) - puntajeDeSaque(y))[0];

  // La tercera bola: lo que mejor le va contra la pelota de esa recepción (la mejor que tiene contra el saque elegido), según cuánto domina yo
  // cada golpe y si mi ataque supera su bloqueo (con ventaja, el golpe de riesgo; con desventaja, los seguros).
  const pelotaDeLaRecepcion = RECEPCIONES_DETALLADAS[mejorRecepcion(saque).clave].pelota;
  const ventaja = (valorDe(mio, 'lado') - a.bloqueo) / 100;
  const puntajeDeTercera = (clave) => {
    const t = TERCERAS_DETALLADAS[clave];
    return efectividadDeGolpe(clave, pelotaDeLaRecepcion) + P.pesoDeLaEjecucion * (valorDe(mio, t.atributo) / 100) + P.pesoDeLaVentaja * ventaja * (t.riesgo - P.riesgoNeutro);
  };
  const tercera = Object.keys(golpesPosibles('tercera', pelotaDeLaRecepcion)).sort((x, y) => puntajeDeTercera(y) - puntajeDeTercera(x))[0];
  return { plan, saque, tercera };
}

/** Lo que dice el profe antes de salir: el plan, el saque y la tercera bola, con una duda adelante si no está seguro. */
function redactarElPlan({ plan, saque, tercera }, T, { base, ruido, vars }) {
  const seguridad = seguridadDe(ruido);
  const frase = variante(T.plan[plan], `${base}|plan`);
  const texto = llenar(`${seguridad < CONSEJOS.seguridad.umbralDeDuda ? T.dudaDelPartido + minuscula(frase) : frase} ${TEXTOS_DE_PARTIDO.saque[saque]} ${TEXTOS_DE_PARTIDO.mezclaElSaque} ${T.tercera[tercera]}`, vars);
  return { texto, seguridad: Math.round(seguridad * 100) / 100, plan, saque, tercera };
}

/**
 * El plan del profe para un partido: qué plan táctico jugar, qué saque y qué tercera bola, según lo que ve del rival
 * (con ruido) y de su alumno (sin él). Lo que sugiere está en las claves de PLANES_TACTICOS y del catálogo ampliado del motor detallado
 * (SAQUES_DETALLADOS y TERCERAS_DETALLADAS; desde la v0.80.0, los 8 saques y todas las terceras bolas).
 * @returns {{ texto, seguridad, plan, saque, tercera }|null} null si no hay profe
 */
export function consejoDePartido(partida, usuario, rival) {
  const profe = profeDelConsejo(partida);
  if (!profe) return null;
  const { atributos: a, estilo, ruido } = verRival(partida, profe, rival);
  const jugada = jugadaContra({ mio: usuario.atributos, a, estilo, diferencia: nivelGeneral(usuario) - nivelGeneral({ ...rival, atributos: a }) });
  return redactarElPlan(jugada, TEXTOS_DE_PARTIDO, { base: `${mirada(partida, profe).base}|partido|${rival.id}`, ruido, vars: concordancia(rival) });
}

/**
 * El plan del profe para un dobles o un mixto (v0.86.0): mira a los dos rivales (se le pega a uno y se recibe del otro, y en cada set cambian), así que
 * decide con el promedio de los dos; el saque y la tercera bola son para el usuario y la diferencia de nivel es la de las parejas.
 * @returns {object|null} lo mismo que `consejoDePartido`
 */
export function consejoDeDobles(partida, usuario, companero, rivales) {
  const profe = profeDelConsejo(partida);
  if (!profe) return null;
  const vistos = rivales.map((r) => verRival(partida, profe, r));
  const promedio = (valores) => valores.reduce((x, y) => x + y, 0) / valores.length;
  const a = Object.fromEntries(Object.keys(vistos[0].atributos).map((clave) => [clave, promedio(vistos.map((v) => v.atributos[clave]))]));
  const diferencia = promedio([usuario, companero].map((j) => nivelGeneral(j))) - promedio(rivales.map((r, i) => nivelGeneral({ ...r, atributos: vistos[i].atributos })));
  const estilo = vistos.every((v) => v.estilo === vistos[0].estilo) ? vistos[0].estilo : null;
  return redactarElPlan(jugadaContra({ mio: usuario.atributos, a, estilo, diferencia }), TEXTOS_DE_DOBLES,
    { base: `${mirada(partida, profe).base}|dobles|${rivales.map((r) => r.id).join('|')}`, ruido: promedio(vistos.map((v) => v.ruido)), vars: concordanciaDeVarios(rivales) });
}

/**
 * El ajuste del profe entre sets: si el rival repite un saque (lo que descubrió quien juega, ver tendenciasDescubiertas),
 * la recepción que mejor le va contra ese saque.
 * @param {Array<{ tipo, golpe, zona, porcentaje }>} tendencias
 * @param {object} usuario
 * @param {string|null} nombre en dobles, el rival del que habla
 */
export function ajusteDeSet(tendencias, usuario, nombre = null) {
  const saque = tendencias.find((t) => t.tipo === 'saques' && SAQUES_DETALLADOS[t.golpe]);
  if (!saque) return null;
  const mejor = Object.entries(golpesPosibles('recepcion', SAQUES_DETALLADOS[saque.golpe].pelota))
    .map(([clave, r]) => ({ clave, valor: efectividadDeRecepcion(clave, SAQUES_DETALLADOS[saque.golpe].pelota) + (valorDe(usuario.atributos, r.atributo) / 100) * CONSEJOS.partido.pesoDeLaRecepcionRival }))
    .sort((x, y) => y.valor - x.valor)[0].clave;
  return { saque: saque.golpe, recepcion: mejor, texto: llenar(TEXTOS_DE_PARTIDO[nombre ? 'ajusteEnDobles' : 'ajuste'], { nombre, saque: TEXTOS_DE_PARTIDO.saqueDelRival[saque.golpe], recepcion: TEXTOS_DE_PARTIDO.recibilo[mejor] }) };
}

/** Cómo van los sets para lo que dice el profe. */
function comoVanLosSets([suyos, delRival], aGanar) {
  if (delRival === aGanar - 1 && suyos < delRival) return 'rivalAUnSet';
  if (suyos === aGanar - 1 && delRival < suyos) return 'usuarioAUnSet';
  return suyos === delRival ? 'parejo' : suyos > delRival ? 'arriba' : 'abajo';
}

/**
 * Lo que dice el profe al terminar un set que se está mirando: el ajuste, si tiene algo que corregir, o una frase según cómo van los sets (entonces
 * `saque` y `recepcion` son `null`). No gasta azar.
 * @param {Array} tendencias lo descubierto del rival, como en `ajusteDeSet`
 * @param {object} usuario
 * @param {number[]} sets los ganados, [del usuario, del rival]
 * @param {number} aGanar los sets que hacen falta para ganar el partido
 * @param {string|null} nombre como en `ajusteDeSet`
 */
export function consejoAlCerrarElSet(tendencias, usuario, sets, aGanar, nombre = null) {
  const ajuste = ajusteDeSet(tendencias, usuario, nombre);
  if (ajuste) return ajuste;
  const frases = TEXTOS_DE_PARTIDO.sinAjuste[comoVanLosSets(sets, aGanar)];
  return { saque: null, recepcion: null, texto: frases[(sets[0] + sets[1]) % frases.length] };
}
