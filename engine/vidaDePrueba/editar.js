// Cambiar una vida de prueba (v0.151.0; textos y límites en data/vidaDePrueba.js): la plata, la edad, el nivel, una lesión, el club, los rankings… Cada cambio deja la partida como si
// hubiera llegado ahí jugando: usa las mismas funciones del motor y sus límites, así no queda nada imposible. Quién puede usarlo lo controla api/vidaDePrueba.js.

import { ATRIBUTOS } from '../../data/atributos.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { PASE_A_ENTRENADOR } from '../../data/carrera.js';
import { GRAVEDADES_LESION, ZONAS_LESION } from '../../data/lesiones.js';
import { EDITAR as E } from '../../data/vidaDePrueba.js';
import { DIVISIONES } from '../../data/ranking.js';
import { RETIRO } from '../../data/retiro.js';
import { crearVida, terminarLaEscuela, vaALaEscuela } from '../carrera/estudioYTrabajo.js';
import { mudarseDeClub, pasarAFetemba } from '../carrera/partida.js';
import { cambiarRelacion, relacionActual } from '../carrera/profe.js';
import { margenDelClub } from '../club/caja.js';
import { margenDeDeuda, precio } from '../economia/cuenta.js';
import { ponerPrestigio } from '../entrenador/prestigio.js';
import { sincronizarProfe } from '../entrenador/profeDelUsuario.js';
import { recalcularRanking, tamaniosDeDivision } from '../federacion.js';
import { ponerPuestoMundial, puestoMundial, tablaMundial } from '../internacional/rankingMundial.js';
import { llevarANivel, nivelGeneral } from '../jugador.js';
import { aplicarLesion } from '../lesiones.js';
import { ponerPuestoNacional, puestoEnElRanking, tablaDelRanking } from '../nacional/rankingNacional.js';
import { ponerReputacion, reputacionEn } from '../reputacion.js';
import { llenar } from '../textos.js';
import { juegaFederacion, ratingPorNivel } from '../tmt.js';

const LISTA_MUNDIAL = 'mayores';
const categoriaNacional = ({ sexo }) => `tc-${sexo}`;
const { motivos: M } = E;

// ---------------------------------------------------------------------------------------------------
// Lo que cambia cada campo: { valor, poner, limites?, opciones?, motivo? }, funciones de la partida. `limites` es { min, max } y falta en los que los tienen fijos.

/** Las edades guardadas en la vida: al cambiar la de hoy se corren todas juntas, como si hubiera nacido otro año. */
const conEdad = ({ carrera, metas, eventos }) => [carrera.inicio, ...carrera.anios, ...(carrera.cierre ? [carrera.cierre] : []), ...metas.cumplidas, ...eventos.historial];

const edad = {
  valor: ({ usuario }) => usuario.edad,
  limites({ usuario, carrera, etapa }) {
    const alEmpezar = usuario.edad - carrera.inicio.edad + E.edadDeInicio;
    return etapa === 'jugador' ? { min: alEmpezar, max: E.edadMaximaJugando }
      : { min: Math.max(alEmpezar, usuario.edad - carrera.cierre.edad + PASE_A_ENTRENADOR.retiroDesdeEdad), max: RETIRO.edadObligatoria };
  },
  poner(partida, nueva) {
    const { usuario } = partida;
    const ibaALaEscuela = vaALaEscuela(usuario);
    const corrida = nueva - usuario.edad;
    for (const x of conEdad(partida)) x.edad += corrida;
    usuario.edad = nueva;
    if (ibaALaEscuela && !vaALaEscuela(usuario)) terminarLaEscuela(usuario);
    else if (!ibaALaEscuela && vaALaEscuela(usuario)) usuario.vida = crearVida();
  },
};

const plata = {
  valor: ({ economia }) => Math.round(economia.saldo),
  limites: ({ economia }) => ({ min: -Math.round(margenDeDeuda(economia) * E.margenesDeDeuda), max: Math.round(precio(economia, E.plataMaxima)) }),
  poner: ({ economia }, valor) => { economia.saldo = valor; },
};

const cajaDelClub = {
  motivo: ({ club }) => (club ? null : M.sinClub),
  valor: ({ club }) => Math.round(club.caja.saldo),
  limites: (partida) => ({ min: -Math.round(margenDelClub(partida) * E.margenesDeDeuda), max: Math.round(precio(partida.economia, E.plataMaxima)) }),
  poner: ({ club }, valor) => { club.caja.saldo = valor; },
};

const delEstado = (que) => ({ valor: ({ usuario }) => Math.round(usuario.estado[que]), poner: ({ usuario }, valor) => { usuario.estado[que] = valor; } });

const reputacion = (ambito) => ({ valor: ({ usuario }) => Math.round(reputacionEn(usuario, ambito)), poner: ({ usuario }, valor) => ponerReputacion(usuario, ambito, valor) });

/** Una lesión es `{ zona, gravedad, semanas }`, o null para estar sano. */
const lesion = {
  valor: ({ usuario: { estado } }) => estado.lesion && { zona: estado.lesion.zona, gravedad: estado.lesion.gravedad, semanas: estado.lesion.semanasRestantes },
  opciones: () => ({
    zonas: Object.entries(ZONAS_LESION).map(([clave, z]) => ({ clave, texto: z.nombre })),
    gravedades: Object.entries(GRAVEDADES_LESION).map(([clave, g]) => ({ clave, texto: clave[0].toUpperCase() + clave.slice(1), min: 1, max: g.semanas[1] })),
  }),
  revisar(partida, pedida) {
    if (pedida === null) return null;
    const maximo = GRAVEDADES_LESION[pedida?.gravedad]?.semanas[1];
    if (!maximo || !ZONAS_LESION[pedida.zona]) return M.opcion;
    return Number.isInteger(pedida.semanas) && pedida.semanas >= 1 && pedida.semanas <= maximo ? null : llenar(M.semanas, { gravedad: pedida.gravedad, min: 1, max: maximo });
  },
  poner({ usuario }, pedida) {
    if (pedida) aplicarLesion(usuario, { zona: pedida.zona, gravedad: pedida.gravedad, semanasRestantes: pedida.semanas, recaida: false }, null);
    else Object.assign(usuario.estado, { lesion: null, volviendo: null });
  },
};

const nivel = {
  valor: ({ usuario }) => Math.round(nivelGeneral(usuario)),
  poner({ usuario }, valor) {
    for (let vuelta = 0; vuelta < 4 && Math.round(nivelGeneral(usuario)) !== valor; vuelta++) llevarANivel(usuario, valor, E.atributo.max); // los que llegan al tope no suman: lo ponen los demás
  },
};

const atributo = (clave) => ({
  valor: ({ usuario }) => Math.round(usuario.atributos[clave]),
  poner({ usuario }, valor) { usuario.atributos[clave] = valor; usuario.techos[clave] = Math.max(usuario.techos[clave], valor); },
});

const relacionProfe = { valor: ({ usuario }) => Math.round(relacionActual(usuario)), poner: ({ usuario }, valor) => cambiarRelacion(usuario, valor - relacionActual(usuario)) };

const club = {
  motivo: ({ usuario }) => (usuario.residencia ? M.viveAfuera : null),
  valor: ({ usuario }) => usuario.clubId,
  opciones: ({ mundo }) => mundo.clubes.filter((c) => !c.cerrado).map((c) => ({ clave: c.id, texto: c.nombre })),
  poner: (partida, clubId) => mudarseDeClub(partida, clubId),
};

// ---------------------------------------------------------------------------------------------------
// Los rankings

/** El ranking de FeTeMBA de hoy sin él, del primero al último. */
const losDemasDeFetemba = ({ mundo }) => mundo.jugadores.filter((j) => !j.retirado && !j.federacion.inactivo).sort((a, b) => a.federacion.posicion - b.federacion.posicion);

/** Los puntos con que se queda en un puesto: entre los del que queda adelante y los del que queda atrás. */
function puntosParaElPuesto(puntosDeLosDemas, puesto) {
  const [adelante, atras] = [puntosDeLosDemas[puesto - 2], puntosDeLosDemas[puesto - 1]];
  if (atras === undefined) return (adelante ?? 2) / 2;
  return adelante === undefined ? atras + 1 : (adelante + atras) / 2;
}

const puestoFetemba = {
  valor: ({ usuario }) => (juegaFederacion(usuario) ? usuario.federacion.posicion : null),
  limites: (partida) => ({ min: 1, max: losDemasDeFetemba(partida).length + 1 }),
  poner(partida, puesto) {
    const { usuario, mundo } = partida;
    if (!juegaFederacion(usuario)) { usuario.tmt.rating ??= ratingPorNivel(nivelGeneral(usuario)); pasarAFetemba(partida, { sigueEnTmt: true }); }
    Object.assign(usuario.federacion, { puntos: puntosParaElPuesto(losDemasDeFetemba(partida).map((j) => j.federacion.puntosPublicados), puesto), inactivo: false, fechasSinJugar: 0 });
    recalcularRanking([...mundo.jugadores, usuario]);
  },
};

const division = {
  valor: ({ usuario }) => (juegaFederacion(usuario) ? usuario.federacion.division : null),
  opciones: () => DIVISIONES.map((clave) => ({ clave })),
  poner(partida, clave) {
    const rankeados = losDemasDeFetemba(partida).length + 1;
    const hasta = tamaniosDeDivision(rankeados).map((ultimo) => Math.min(ultimo, rankeados));
    const cual = DIVISIONES.indexOf(clave);
    puestoFetemba.poner(partida, Math.ceil(((hasta[cual - 1] ?? 0) + 1 + hasta[cual]) / 2));
  },
};

const puestoNacional = {
  motivo: (partida) => (losDemasDelNacional(partida).length ? null : M.sinTabla),
  valor: ({ mundo, usuario }) => puestoEnElRanking(mundo.rankingNacional, categoriaNacional(usuario), usuario.id)?.puesto ?? null,
  limites: (partida) => ({ min: 1, max: losDemasDelNacional(partida).length + 1 }),
  poner(partida, puesto) {
    const { mundo, usuario } = partida;
    const puntos = puntosParaElPuesto(losDemasDelNacional(partida).map((f) => f.total), puesto);
    ponerPuestoNacional(mundo.rankingNacional, categoriaNacional(usuario), usuario.id, { puntos, anio: mundo.anio, semana: mundo.semana });
  },
};
const losDemasDelNacional = ({ mundo, usuario }) => tablaDelRanking(mundo.rankingNacional, categoriaNacional(usuario)).filter((f) => f.participante !== usuario.id);

const losDemasDelMundial = ({ mundo, usuario }) => tablaMundial(mundo.internacional.ranking, LISTA_MUNDIAL, usuario.sexo).filter((f) => f.id !== usuario.id);
const puestoEnElMundial = {
  valor: ({ mundo, usuario }) => puestoMundial(mundo.internacional.ranking, LISTA_MUNDIAL, usuario.id),
  limites: (partida) => ({ min: 1, max: losDemasDelMundial(partida).length + 1 }),
  poner(partida, puesto) {
    const { mundo, usuario } = partida;
    const puntos = puntosParaElPuesto(losDemasDelMundial(partida).map((f) => f.puntos), puesto);
    ponerPuestoMundial(mundo.internacional.ranking, LISTA_MUNDIAL, usuario, { puntos, semana: mundo.anio * SEMANAS_POR_ANIO + mundo.semana });
  },
};

// ---------------------------------------------------------------------------------------------------
// De entrenador

const prestigio = { valor: ({ entrenador }) => Math.round(entrenador.prestigio), poner: ({ entrenador }, valor) => ponerPrestigio(entrenador, valor) };

const curso = {
  valor: ({ entrenador }) => entrenador.formacion.nivel,
  poner({ mundo, entrenador }, valor) { Object.assign(entrenador.formacion, { nivel: valor, modulos: {} }); sincronizarProfe(mundo, entrenador); },
};

const seguidores = { valor: ({ usuario }) => usuario.seguidores ?? 0, limites: () => ({ min: 0, max: E.seguidoresMaximos }), poner: ({ usuario }, valor) => { usuario.seguidores = valor; } };

const COMO = {
  edad, plata, seguidores, reputacionNacional: reputacion('nacional'), reputacionInternacional: reputacion('internacional'), estres: delEstado('estres'), cansancio: delEstado('cansancio'), lesion, nivel, relacionProfe, club, division, puestoFetemba, puestoNacional, puestoMundial: puestoEnElMundial,
  prestigio, curso, cajaDelClub,
};
const ATRIBUTO = 'atributo:';
const CAMPOS = {
  ...Object.fromEntries(Object.entries(E.campos).map(([clave, campo]) => [clave, { ...campo, como: COMO[clave] }])),
  ...Object.fromEntries(Object.entries(ATRIBUTOS).map(([clave, a]) => [`${ATRIBUTO}${clave}`, { texto: a.nombre, grupo: 'atributos', etapas: ['jugador'], ...E.atributo, como: atributo(clave) }])),
};

const limitesDe = (partida, { min, max, como }) => como.limites?.(partida) ?? { min, max };
const motivoDe = (partida, { etapas, como }) => (etapas.includes(partida.etapa) ? como.motivo?.(partida) ?? null : M.deOtraEtapa);

/**
 * Lo que se puede cambiar en esta etapa, con su valor de hoy.
 * @returns {Array<{ clave, texto, grupo, tipo: 'numero'|'opcion'|'lesion', valor, min?, max?, opciones?, nota: string|null, puede: boolean, motivo: string|null }>}
 */
export function loQueSePuedeCambiar(partida) {
  return Object.entries(CAMPOS).filter(([, campo]) => campo.etapas.includes(partida.etapa)).map(([clave, campo]) => {
    const { texto, grupo, nota = null, como } = campo;
    const motivo = motivoDe(partida, campo);
    const base = { clave, texto, grupo, nota, puede: !motivo, motivo, tipo: clave === 'lesion' ? 'lesion' : como.opciones ? 'opcion' : 'numero', valor: null };
    if (motivo) return base;
    return { ...base, valor: como.valor(partida), ...(como.opciones ? { opciones: como.opciones(partida) } : limitesDe(partida, campo)) };
  });
}

/** Por qué no sirve ese valor, o null si sirve. */
function motivoDelValor(partida, campo, valor) {
  const { como } = campo;
  if (como.revisar) return como.revisar(partida, valor);
  if (como.opciones) return como.opciones(partida).some((o) => o.clave === valor) ? null : M.opcion;
  const { min, max } = limitesDe(partida, campo);
  return Number.isInteger(valor) && valor >= min && valor <= max ? null : llenar(M.numero, { min, max });
}

/** Cambia una cosa. @returns {{ ok: boolean, motivo?: string }} */
export function cambiar(partida, que, valor) {
  const campo = Object.hasOwn(CAMPOS, que) ? CAMPOS[que] : null;
  if (!campo) return { ok: false, motivo: `No se puede cambiar "${que}". Lo que hay: ${Object.keys(CAMPOS).join(', ')}` };
  const motivo = motivoDe(partida, campo) ?? motivoDelValor(partida, campo, valor);
  if (motivo) return { ok: false, motivo };
  campo.como.poner(partida, valor);
  return { ok: true };
}
