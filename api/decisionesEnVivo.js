// Lo que se le muestra al usuario de su partido en vivo y lo que puede elegir (v0.86.0, antes en enVivo.js): los golpes y los puntos vistos desde su
// lado, y cada decisión (plan, saque, recepción, tercera bola, peloteo, abandono y minuto) con sus opciones. Vale para singles, dobles y mixto. Son funciones
// puras: no juegan nada ni gastan azar; de la semana y de las respuestas se ocupa enVivo.js.

import { manoDe, ladoEnLaMesa, caraDelGolpe } from '../engine/partido/mesa.js';
import { tendenciasDescubiertas } from '../engine/partido/ia.js';
import { zonasDeSaqueCruzado } from '../engine/partido/punto.js';
import { efectividadDeRecepcion, efectividadDeGolpe } from '../engine/partido/efectividad.js';
import { descubiertoPorZona } from '../engine/partido/posicion.js';
import { golpesPosibles } from '../engine/partido/posibles.js';
import { anticipacion } from '../engine/partido/anticipacion.js';
import { FAMILIA_DE_GOLPE, SAQUES_DETALLADOS as SAQUES, RECEPCIONES_DETALLADAS as RECEPCIONES, TERCERAS_DETALLADAS as TERCERAS_BOLAS, PELOTEO_DETALLADO as GOLPES_PELOTEO, ZONAS, PLANES_TACTICOS } from '../data/golpes.js';
import { PARTIDO_EN_VIVO } from '../data/partidoEnVivo.js';
import { INTENCIONES, TEXTOS_DE_INTENCION } from '../data/intenciones.js';
import { TEXTOS_DEL_MINUTO } from '../data/minuto.js';
import { ajusteDeSet, consejoAlCerrarElSet } from '../engine/carrera/consejos.js';
import { loQueEscribe } from '../engine/partido/minuto.js';
import { llenar } from '../engine/textos.js';

const nombreDeZona = (z) => PARTIDO_EN_VIVO.zonas[z] ?? z;
export const planes = () => Object.entries(PLANES_TACTICOS).map(([clave, p]) => ({ clave, nombre: p.nombre }));

// --- Los golpes de un punto, vistos desde el usuario (v0.59) -------------------------------------------------------------

const GOLPES_POR_FASE = { saque: SAQUES, recepcion: RECEPCIONES, tercera: TERCERAS_BOLAS, peloteo: GOLPES_PELOTEO };
const MOTIVOS_DEL_PUNTO = { ganador: 'Pelota ganadora', error: 'Error no forzado', errorSaque: 'Error de saque', resistencia: 'Punto larguísimo' };
const redondear = (n) => Math.round(n * 100) / 100;

/**
 * Desde quién se mira el partido: `{ lado, usuario, companero }` (el lado del usuario, su jugador y, en dobles, el de su pareja o `null`).
 * `enJuego` son los que juegan el punto en el orden en que pegan (engine/partido/partido.js): dos en singles, cuatro en dobles.
 */
const quienEs = (jugador, mira) => (jugador === mira.usuario ? 'usuario' : jugador === mira.companero ? 'companero' : 'rival');
/** El que está `pasos` lugares después en el orden del punto. En dobles se le pega siempre al siguiente y se recibe siempre del anterior. */
const enElOrden = (enJuego, jugador, pasos) => enJuego[(enJuego.findIndex((i) => i.jugador === jugador) + pasos + enJuego.length) % enJuego.length];

/**
 * Los golpes del punto en orden: quién pega (`usuario`, `rival` o, en dobles, `companero`, con su `jugadorId`), la fase, el golpe, la zona a la que va (y
 * `ladoEnLaMesa`, `cara` y `cambioDeLado`, v0.77) y si salió bien (con su calidad) o fue error.
 */
export function golpesDesde(mira, golpes, enJuego) {
  return golpes.map((g, i) => {
    const pega = enJuego[g.pegador].jugador;
    const recibe = enJuego[(g.pegador + 1) % enJuego.length].jugador;
    return {
      quien: quienEs(pega, mira), ...(mira.companero ? { jugadorId: pega.id } : {}),
      fase: g.fase, golpe: g.golpe, nombre: GOLPES_POR_FASE[g.fase][g.golpe].nombre, familia: FAMILIA_DE_GOLPE[g.golpe],
      ...(g.zona ? { zona: g.zona, zonaTexto: nombreDeZona(g.zona), ladoEnLaMesa: ladoEnLaMesa(g.zona, manoDe(recibe), quienEs(recibe, mira) !== 'rival') } : {}), // v0.77: dónde cae la pelota en la mesa
      ...caraDelGolpe(golpes, i), // v0.77: la cara con la que pega (la zona de la pelota que le llegó) y si fue un cambio de lado
      resultado: g.resultado === 'error' ? 'error' : 'bien',
      ...(g.calidad !== undefined ? { calidad: redondear(g.calidad) } : {}),
      ...(g.pelota ? { pelota: g.pelota } : {}), // v0.62: cómo salió la pelota (ver engine/partido/pelota.js)
      ...(g.tipoDeError ? { tipoDeError: g.tipoDeError } : {}), // v0.62.3: cómo falló (`red`, `largo` o `ancho`; solo una etiqueta para animar)
      ...(g.posicion ? { posicion: g.posicion, posicionRival: g.posicionRival } : {}), // v0.63.0: dónde estaba el que pega al golpear y dónde el que recibe (ver engine/partido/posicion.js)
    };
  });
}

/** Cómo terminó el punto: el motivo del motor y quién falló (`null` si no falló nadie: lo definió la resistencia en un punto larguísimo). */
function cierreDelPunto(final, golpes) {
  const ultimo = golpes.at(-1);
  const falla = ultimo.resultado === 'error' ? ultimo.quien : null;
  const motivo = falla ? final : 'resistencia';
  return { motivo, motivoTexto: MOTIVOS_DEL_PUNTO[motivo], falla };
}

/** Si saca el usuario (él, no su pareja). Antes del primer punto todavía no hay orden: vale el lado. */
const sacaElUsuario = (enJuego, sacador, mira) => (enJuego ? enJuego[0].jugador === mira.usuario : sacador === mira.lado);

/** Un punto que se acaba de jugar (el paso `punto` de engine/partido/partido.js), visto desde el usuario. */
export function puntoDesde(mira, paso, numero) {
  const golpes = golpesDesde(mira, paso.golpes, paso.enJuego);
  return {
    numero, set: paso.set, marcador: [paso.marcador[mira.lado], paso.marcador[1 - mira.lado]], ganoElUsuario: paso.ganador === mira.lado,
    sacaElUsuario: sacaElUsuario(paso.enJuego, paso.sacador, mira), ...(mira.companero ? { orden: paso.enJuego.map((i) => i.jugador.id) } : {}),
    ...cierreDelPunto(paso.final, golpes), golpes,
  };
}

/** Lo que ya se mostraba de cada punto antes de la v0.59 (`ultimosPuntos` no cambia de forma). */
export const puntoSinGolpes = ({ set, marcador, ganoElUsuario, sacaElUsuario }) => ({ set, marcador, ganoElUsuario, sacaElUsuario });

/** Un punto del partido con su identificador (`partido.punto`, estable dentro de la semana). */
export const puntoPublico = (numeroDePartido, punto) => ({ id: `${numeroDePartido}.${punto.numero}`, ...punto });

// --- Lo que se decide ---------------------------------------------------------------------------------------------------

/** El partido visto desde el lado del usuario. */
function situacionDelPartido(sit, mira) {
  const { lado } = mira;
  return {
    set: sit.setNumero,
    marcador: [sit.marcador[lado], sit.marcador[1 - lado]],
    sets: [sit.setsGanados[lado], sit.setsGanados[1 - lado]],
    puntoClave: sit.puntoClave,
    sacaElUsuario: sacaElUsuario(sit.enJuego, sit.sacadorIndice, mira),
  };
}

/** Lo que el usuario ya le descubrió a un rival, las más marcadas primero. */
const tendenciasDe = (sit, integrante) => tendenciasDescubiertas(sit.propio, integrante.ctx.observaciones).slice(0, PARTIDO_EN_VIVO.tendenciasMaximas);

/**
 * Lo propio de un dobles en esta decisión (v0.86.0): los cuatro en el orden en que pegan en el punto (el primero saca y el segundo recibe), el lugar de
 * la lista al que le toca ahora, y qué rival le pega siempre al usuario y a cuál le pega él en este set, con lo que ya le descubrió a cada uno.
 */
function situacionDeDobles(sit, mira) {
  const rival = (pasos) => { const i = enElOrden(sit.enJuego, mira.usuario, pasos); return { id: i.jugador.id, nombre: i.jugador.nombre, tendencias: tendenciasDe(sit, i) }; };
  return {
    orden: sit.enJuego.map(({ jugador }) => ({ id: jugador.id, nombre: jugador.nombre, quien: quienEs(jugador, mira), mano: manoDe(jugador) })),
    turno: (sit.golpesDelPunto?.length ?? 0) % sit.enJuego.length,
    teLlegaDe: rival(-1), lePegasA: rival(1),
  };
}

/** Qué tan bien le sale un golpe la pelota que llega: `buena`, `normal` o `mala` (los cortes están en PARTIDO_EN_VIVO.condicionDeUso). */
function condicionDeUso(afinidad) {
  const c = PARTIDO_EN_VIVO.condicionDeUso;
  return afinidad >= c.buena ? 'buena' : afinidad <= c.mala ? 'mala' : 'normal';
}
/** La afinidad de cada golpe con la pelota que llega. Recepción y golpes usan reglas distintas. */
const afinidadesDe = (tipo, pelota) => (clave) => (tipo === 'recepcion' ? efectividadDeRecepcion : efectividadDeGolpe)(clave, pelota);

/** Si el rival ya se espera ese golpe, porque lo repite seguido en el punto o en todo el partido (v0.128.0: también el saque, la recepción y la tercera bola). */
const previsibleDe = (fase, sit, mira) => {
  const golpes = sit.golpesDelPunto ?? [];
  const [pega, recibe] = [0, 1].map((pasos) => enElOrden(sit.enJuego, mira.usuario, pasos));
  return (clave) => anticipacion(clave, { fase, golpes, turno: golpes.length, enJuego: sit.enJuego.length, pega, recibe }) > 0;
};

/** Todas las combinaciones de golpe y zona, con la clave `golpe:zona` (y la condición de uso del golpe, v0.62.3). */
const combinaciones = (golpes, { afinidad = null, zonas = ZONAS } = {}) => Object.entries(golpes).flatMap(([clave, g]) => zonas.map((zona) => ({
  clave: `${clave}:${zona}`, texto: `${g.nombre} · ${nombreDeZona(zona)}`, ...(afinidad ? { condicion: condicionDeUso(afinidad(clave)) } : {}),
})));

/** Lo mismo por separado, para dibujar. `posRival`: dónde está parado el que recibe; si viene, cada zona trae `descubierto` (de 0 a 1: qué tan expuesto queda si la pelota va ahí). */
function elecciones(golpes, { afinidad = null, previsible = null, posRival = null, zonas = ZONAS } = {}) {
  const descubierto = posRival ? descubiertoPorZona(posRival) : null;
  return {
    golpes: Object.entries(golpes).map(([clave, g]) => ({
      clave, nombre: g.nombre, riesgo: g.riesgo, familia: FAMILIA_DE_GOLPE[clave],
      ...(afinidad ? { condicion: condicionDeUso(afinidad(clave)), afinidad: redondear(afinidad(clave)) } : {}),
      ...(previsible ? { previsible: previsible(clave) } : {}),
    })),
    zonas: zonas.map((clave) => ({ clave, nombre: nombreDeZona(clave), ...(descubierto ? { descubierto: descubierto[clave] } : {}) })),
  };
}

/** Lo que el profe le dice antes de salir (engine/carrera/consejos.js), con las claves de lo que sugiere; null si no hay profe. */
function consejoDelPlan(consejo) {
  if (!consejo) return null;
  const nombre = (grupo, clave) => ({ clave, nombre: grupo[clave].nombre });
  return {
    texto: consejo.texto, seguridad: consejo.seguridad, opcionSugerida: `plan:${consejo.plan}`,
    plan: nombre(PLANES_TACTICOS, consejo.plan), saque: nombre(SAQUES, consejo.saque), tercera: nombre(TERCERAS_BOLAS, consejo.tercera),
  };
}

/**
 * Entre sets el profe ajusta la recepción según el saque que más repite el rival que le saca. En singles, en el primer punto de cada set desde el
 * segundo; en dobles, en la primera recepción del usuario en el set (el primer punto puede no ser suyo).
 */
export function ajusteDelProfe(tipo, sit, mira) {
  if (sit.setNumero < 2) return null;
  const jugados = sit.marcador[0] + sit.marcador[1];
  const esElMomento = mira.companero ? tipo === 'recepcion' && jugados < 2 * sit.enJuego.length && jugados % 2 === 0 : jugados === 0;
  if (!esElMomento) return null;
  const saca = enElOrden(sit.enJuego, mira.usuario, -1);
  const ajuste = ajusteDeSet(tendenciasDe(sit, saca), sit.propio, mira.companero ? saca.jugador.nombre : null);
  return ajuste && consejoVisto(ajuste);
}

/** Un consejo entre sets como se publica (`saque` y `recepcion` en `null` si no corrige nada). */
const consejoVisto = ({ texto, saque, recepcion }) => ({ texto, saque, recepcion: recepcion && { clave: recepcion, nombre: RECEPCIONES[recepcion].nombre } });

/**
 * Lo que dice el profe cuando un punto cierra un set y el partido sigue (el paso `punto` de engine/partido/partido.js, con `cierraElSet`), mirando.
 * `aGanar`: los sets que hacen falta.
 *
 * Habla del saque que el usuario va a recibir en el set que viene. En dobles, cada set da vuelta quién le pega a quién: le va a sacar el rival al que él le
 * pegaba en este, que en el orden del punto es el siguiente (en singles, el único).
 */
export function consejoDelSet(paso, mira, aGanar) {
  const sets = paso.setsGanados.map((n, i) => n + Number(i === paso.ganador));
  if (!paso.cierraElSet || Math.max(...sets) >= aGanar) return null;
  const propio = enElOrden(paso.enJuego, mira.usuario, 0);
  const sacara = enElOrden(paso.enJuego, mira.usuario, 1);
  const tendencias = tendenciasDescubiertas(propio.jugador, sacara.ctx.observaciones).slice(0, PARTIDO_EN_VIVO.tendenciasMaximas);
  return consejoVisto(consejoAlCerrarElSet(tendencias, propio.jugador, [sets[mira.lado], sets[1 - mira.lado]], aGanar, mira.companero ? sacara.jugador.nombre : null));
}

/** El plan del partido; en dobles es el de la pareja: el compañero lo juega con su IA. */
function decisionDelPlan(mira, consejo) {
  const { companero } = mira;
  return {
    tipo: 'plan', situacion: {}, elecciones: { planes: planes() }, opciones: planes().map((p) => ({ clave: `plan:${p.clave}`, texto: p.nombre })), consejoDelProfe: consejoDelPlan(consejo),
    ...(companero ? { titulo: 'Plan de la pareja', texto: `Cómo quieren jugar este partido con ${companero.nombre}.` } : { titulo: 'Plan del partido', texto: 'Cómo querés jugar este partido.' }),
  };
}

function decisionDeAbandono({ situacion, lesion }, mira) {
  return {
    tipo: 'abandono', titulo: 'Te lesionaste en el partido', texto: mira.companero ? 'Podés seguir jugando con la lesión o abandonar: si abandonás, pierde la pareja.' : 'Podés seguir jugando con la lesión o abandonar.',
    situacion: { ...situacionDelPartido(situacion, mira), lesion }, elecciones: {}, opciones: [{ clave: 'seguir', texto: 'Seguir jugando' }, { clave: 'abandonar', texto: 'Abandonar' }],
  };
}

/** El minuto que se pidió después de un punto (v0.141.0), visto desde el usuario. Del rival solo se sabe que lo pidió. */
export function minutoVisto(minuto, lado) {
  if (minuto.lado !== lado) return { quien: 'rival' };
  const { plan, venia, sale, estaba } = minuto;
  return { quien: 'usuario', renglones: loQueEscribe(minuto), plan: plan === venia ? null : { clave: plan, nombre: PLANES_TACTICOS[plan].nombre }, estaba, sale: { clave: sale, texto: TEXTOS_DEL_MINUTO.sale[sale] } };
}

/** El profe pidió minuto: hacerle caso con el plan o seguir igual. Si dice que siga igual, solo se lee. */
function decisionDelMinuto({ situacion, minuto }, mira) {
  const T = TEXTOS_DEL_MINUTO;
  return {
    tipo: 'minuto', titulo: T.titulo, texto: T.texto, situacion: { ...situacionDelPartido(situacion, mira), minuto }, elecciones: {},
    opciones: [...(minuto.plan ? [{ clave: `minuto:${minuto.plan.clave}`, texto: llenar(T.hacerCaso, { plan: minuto.plan.nombre }) }] : []), { clave: 'minuto:igual', texto: T.seguir }],
  };
}

/** Un momento que define (engine/partido/momentos.js): entrar a jugarlo o dejar que siga. */
function decisionDeEntrar({ situacion, momento }, mira) {
  const T = PARTIDO_EN_VIVO.textosDeEntrar;
  return {
    tipo: 'entrar', titulo: T.titulo, texto: T.textos[momento], situacion: { ...situacionDelPartido(situacion, mira), momento }, elecciones: {},
    opciones: [{ clave: 'entrar:si', texto: T.si }, { clave: 'entrar:no', texto: T.no }],
  };
}

/** El partido ya no pide nada más, pero todavía se está mirando: queda abierto hasta que se termina de ver. */
function decisionDeMirar({ situacion }, mira) {
  const T = PARTIDO_EN_VIVO.textosDeMirar;
  return { tipo: 'mirar', titulo: T.titulo, texto: T.texto, situacion: situacionDelPartido(situacion, mira), elecciones: {}, opciones: [{ clave: 'mirar:terminar', texto: T.terminar }] };
}

const TITULOS_DEL_GOLPE = {
  saque: { titulo: 'Tu saque', texto: 'Elegí el saque y a dónde lo mandás.' },
  recepcion: { titulo: 'Tu recepción', texto: 'Elegí cómo recibís y a dónde.' },
  tercera: { titulo: 'Tercera bola', texto: 'Elegí cómo jugás la tercera bola y a dónde.' },
  peloteo: { titulo: 'Tu golpe', texto: 'Elegí cómo seguís el punto y a dónde.' },
};

/** El detalle simple: qué busca con el golpe. Con qué pega lo elige su jugador (engine/partido/intencion.js), que sigue lo que le aconsejó el profe. */
function elegirIntencion(tipo) {
  const intenciones = Object.entries(INTENCIONES).map(([clave, { nombre }]) => ({ clave, nombre, texto: TEXTOS_DE_INTENCION[tipo][clave] }));
  return {
    texto: 'Elegí qué buscás: tu jugador elige el golpe.',
    elecciones: { intenciones }, opciones: intenciones.map((i) => ({ clave: `intencion:${i.clave}`, texto: i.nombre })),
  };
}

const PALABRAS_DE_LA_PELOTA = {
  efecto: { ninguno: 'Sin efecto', cortado: 'Cortada', lateral: 'Con efecto lateral', topeado: 'Con topspin' },
  profundidad: { corta: 'corta', media: 'a media mesa', larga: 'larga' },
  altura: { rasante: 'baja', alta: 'alta' },
};
/** La pelota que llega dicha en una línea: "Cortada, lenta, corta y baja". */
function textoDeLaPelota({ efecto, velocidad, profundidad, altura }) {
  const P = PALABRAS_DE_LA_PELOTA;
  const rapidez = velocidad < 0.35 ? ', lenta' : velocidad > 0.65 ? ', rápida' : '';
  return `${P.efecto[efecto]}${rapidez}${P.altura[altura] ? `, ${P.profundidad[profundidad]} y ${P.altura[altura]}` : ` y ${P.profundidad[profundidad]}`}`;
}

/** Los golpes que se le ofrecen: los que se pueden hacer con la pelota que llega y desde donde está (v0.92.0); en el saque, todos. */
export const golpesParaElegir = (tipo, sit) => (tipo === 'saque' ? SAQUES : golpesPosibles(tipo, sit.pelotaQueLlega, sit.posicion));

/** El golpe y la zona; con `ayudas` (el detalle táctico), además qué tan bien le queda cada golpe y cuánto descubre cada zona al rival. */
function elegirGolpe(tipo, sit, mira, ayudas) {
  const { texto } = TITULOS_DEL_GOLPE[tipo];
  const golpes = golpesParaElegir(tipo, sit);
  // En dobles el saque va cruzado: solo se ofrecen las zonas que valen.
  const zonas = tipo === 'saque' && mira.companero ? zonasDeSaqueCruzado(sit.rival) : ZONAS;
  const afinidad = ayudas && tipo !== 'saque' ? afinidadesDe(tipo, sit.pelotaQueLlega) : null;
  return { texto, elecciones: elecciones(golpes, { afinidad, previsible: ayudas ? previsibleDe(tipo, sit, mira) : null, posRival: ayudas ? sit.posicionRival : null, zonas }), opciones: combinaciones(golpes, { afinidad, zonas }) };
}

/** Un golpe del usuario: el saque, la recepción, la tercera bola o uno del peloteo. `detalle`: clave de PARTIDO_EN_VIVO.detalles. */
function decisionDeGolpe(tipo, sit, mira, detalle) {
  const { porIntencion, ayudas } = PARTIDO_EN_VIVO.detalles[detalle];
  const propio = {
    saque: () => ({}),
    recepcion: () => ({ saque: { tipo: sit.saque.tipo, nombre: SAQUES[sit.saque.tipo].nombre, zona: sit.saque.zona } }),
    tercera: () => ({ dificultad: redondear(sit.dificultad), zonaQueLlega: sit.zonaQueLlega }),
    peloteo: () => ({ dificultad: redondear(sit.dificultad), zonaQueLlega: sit.zonaQueLlega, golpeNumero: sit.golpeNumero, pelotaCortada: sit.pelotaCortada }),
  }[tipo]();
  // Al recibir importa el que saca; en el resto, el que tiene que devolver la pelota del usuario (en singles es el mismo).
  const rivalQueImporta = enElOrden(sit.enJuego, mira.usuario, tipo === 'recepcion' ? -1 : 1);
  return {
    tipo, titulo: TITULOS_DEL_GOLPE[tipo].titulo, ...(porIntencion ? elegirIntencion(tipo) : elegirGolpe(tipo, sit, mira, ayudas)),
    situacion: {
      ...situacionDelPartido(sit, mira), manos: { usuario: manoDe(sit.propio), rival: manoDe(rivalQueImporta.jugador) }, tendenciasDelRival: tendenciasDe(sit, rivalQueImporta),
      puntoEnCurso: golpesDesde(mira, sit.golpesDelPunto ?? [], sit.enJuego),
      posicion: sit.posicion, posicionRival: sit.posicionRival, // en los tres detalles: sirven para dibujar (v0.169.0)
      ...(ayudas && sit.pelotaQueLlega ? { pelotaQueLlega: { ...sit.pelotaQueLlega, texto: textoDeLaPelota(sit.pelotaQueLlega) } } : {}),
      ...(mira.companero ? { dobles: situacionDeDobles(sit, mira) } : {}), ...propio,
    },
    consejoDelProfe: ajusteDelProfe(tipo, sit, mira),
  };
}

/** Arma la decisión que se le muestra al usuario. */
export function armarDecision(tipo, sit, mira, { consejo = null, detalle }) {
  if (tipo === 'plan') return decisionDelPlan(mira, consejo);
  if (tipo === 'abandono') return decisionDeAbandono(sit, mira);
  if (tipo === 'minuto') return decisionDelMinuto(sit, mira);
  if (tipo === 'entrar') return decisionDeEntrar(sit, mira);
  if (tipo === 'mirar') return decisionDeMirar(sit, mira);
  return decisionDeGolpe(tipo, sit, mira, detalle);
}

/** Traduce la clave que elige la interfaz a lo que entiende el motor. */
export function traducirRespuesta(decision, clave) {
  if (clave === 'simular') return { simular: true };
  if (!decision.opciones.some((o) => o.clave === clave)) return null;
  if (decision.tipo === 'plan') return { plan: clave.split(':')[1] };
  if (decision.tipo === 'abandono') return { abandonar: clave === 'abandonar' };
  if (decision.tipo === 'minuto') return { plan: clave === 'minuto:igual' ? null : clave.split(':')[1] };
  if (decision.tipo === 'entrar') return { entrar: clave === 'entrar:si' };
  if (decision.tipo === 'mirar') return {};
  const [tipo, zona] = clave.split(':');
  return tipo === 'intencion' ? { intencion: zona } : { tipo, zona };
}
