// La Selección del lado del jugador del usuario (v0.109.0; textos en data/seleccionDelJugador.js): en qué está con cada selectivo, a qué torneos lo puede
// llevar la federación y los avisos de la semana. Las reglas son las de engine/internacional/seleccion.js: acá solo se miran, sin gastar azar ni cambiar nada.
//
// Un aviso es { clave, titulo, texto, categoria, ... }; todos los de una semana van en un solo freno `seleccion`.

import { SELECCION_DEL_JUGADOR as T } from '../../data/seleccionDelJugador.js';
import { CATEGORIAS_SELECCION, SELECTIVOS } from '../../data/internacional/seleccion.js';
import { TORNEOS_CONTINENTALES } from '../../data/internacional/continentales.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';
import {
  avisoQueNoVa, CATEGORIAS, categoriaDeSeleccionDeLista, claveSeleccion, convocatoriaDe, delegacionParaElTorneo, entraEnCategoria, rankingQueConvoca, seleccionDe, semanaDeLaConvocatoria,
  semanaDelSelectivo,
} from '../internacional/seleccion.js';
import { torneosContinentalesDelAnio } from '../internacional/continental.js';
import { puedeEntrarAlTorneo, tipoDe, torneosPorSeleccion } from '../internacional/mundoExterior.js';
import { puestoMundial } from '../internacional/rankingMundial.js';
import { categoriasDelUsuario } from '../internacional/entrada.js';
import { concordancia, llenar } from '../textos.js';

const nombreDe = (categoria) => CATEGORIAS_SELECCION[categoria].nombre;
const cuando = (faltan) => (faltan === 0 ? T.cuando.hoy : faltan === 1 ? T.cuando.una : llenar(T.cuando.varias, { n: faltan }));
const escribir = ({ titulo, texto }, vars) => ({ titulo, texto: llenar(texto, vars).trim() });

/**
 * En qué quedó con la lista de un selectivo ya cerrada.
 * @returns {{ estado: 'porRanking'|'elegido'|'paseDirecto'|'reserva'|'afuera', puesto: number|null, corte: number|null, lugar: number|null }} puesto: el suyo en el
 *   ranking que convocó; corte: hasta qué puesto se entró por ranking (null si nadie); lugar: cuál es de las reservas
 */
function enLaLista(convocatoria, id) {
  const { ranking, convocados, porRanking, reservas, directos } = convocatoria;
  const puestoDe = (x) => ranking.indexOf(x) + 1 || null;
  const lugarEn = convocados.indexOf(id);
  const estado = directos.includes(id) ? 'paseDirecto' : lugarEn >= 0 ? (lugarEn < porRanking ? 'porRanking' : 'elegido') : reservas.includes(id) ? 'reserva' : 'afuera';
  return { estado, puesto: puestoDe(id), corte: porRanking ? puestoDe(convocados[porRanking - 1]) : null, lugar: estado === 'reserva' ? reservas.indexOf(id) + 1 : null };
}

/** Lo de la lista ya cerrada, escrito. */
function escribirLaLista(mundo, categoria, lista) {
  const { estado, puesto, corte } = lista;
  const ranking = corte === null ? '' : llenar(puesto ? T.ranking.conPuesto : T.ranking.sinPuesto, { puesto, corte });
  return escribir(T.lista[estado], { ...lista, ranking, categoria: nombreDe(categoria), anio: mundo.anio + 1, cuando: cuando(semanaDelSelectivo(categoria) - mundo.semana) });
}

/** Los estados en los que puede tocarle jugar un selectivo: ahí tiene sentido avisar que no va. */
const PUEDE_JUGARLO = ['porRanking', 'elegido', 'reserva'];

/**
 * Si avisó que no va, la semana en que se juega: true o false, o null si no es algo que se pueda avisar.
 * @param {boolean} seAvisa si esta semana se puede
 * @param {boolean} aviso si ya lo hizo
 */
const siNoVa = (seAvisa, aviso) => (seAvisa ? Boolean(aviso) : null);

/**
 * Cómo viene con los selectivos que todavía no se jugaron este año, en las categorías donde entra por su edad, por orden de fecha.
 * @param {object} [decisiones] las de la semana: ahí está lo que avisó (`inscripciones.selectivo`)
 * @returns {Array<{ clave, categoria, semana, faltan, cierra: number (semanas para que se cierre la lista, 0 es esta), estado: 'abierta' | los de enLaLista, puesto, corte, lugar, noVa: ver siNoVa, texto }>}
 *   con la lista abierta, `puesto` es el de hoy
 */
export function selectivosQueVienen({ mundo, usuario }, decisiones = {}) {
  return CATEGORIAS
    .filter((categoria) => entraEnCategoria(usuario.edad + 1, categoria) && semanaDelSelectivo(categoria) >= mundo.semana)
    .map((categoria) => {
      const semana = semanaDelSelectivo(categoria);
      const comun = { clave: `selectivo-${categoria}`, categoria, semana, faltan: semana - mundo.semana, noVa: null };
      const convocatoria = convocatoriaDe(mundo, categoria, usuario.sexo);
      if (convocatoria) {
        const lista = enLaLista(convocatoria, usuario.id);
        const noVa = siNoVa(comun.faltan === 0 && PUEDE_JUGARLO.includes(lista.estado), avisoQueNoVa(decisiones.inscripciones?.selectivo, categoria));
        return { ...comun, cierra: null, ...lista, noVa, texto: noVa ? llenar(T.noVa.selectivo, { categoria: nombreDe(categoria) }) : escribirLaLista(mundo, categoria, lista).texto };
      }
      const cierra = Math.max(0, semanaDeLaConvocatoria(categoria) - mundo.semana);
      const puesto = rankingQueConvoca(mundo, categoria, usuario.sexo, usuario).indexOf(usuario.id) + 1 || null;
      return { ...comun, cierra, estado: 'abierta', puesto, corte: null, lugar: null, texto: llenar(T.abierta, { cuando: cuando(cierra), porRanking: SELECTIVOS.porRanking }) };
    })
    .sort((a, b) => a.semana - b.semana);
}

/** Si esta semana le toca jugar un selectivo y no avisó que no va (a una reserva la llaman recién ese día). */
export const juegaUnSelectivo = (partida, decisiones) => selectivosQueVienen(partida, decisiones).some((s) => s.faltan === 0 && ['porRanking', 'elegido'].includes(s.estado) && !s.noVa);

/** Las selecciones de este año y del que viene en las que está: [{ anio, categoria, titular: boolean, lugar }] (lugar: el suyo en el orden de la federación). */
export function susSelecciones({ mundo, usuario }) {
  return [mundo.anio, mundo.anio + 1].flatMap((anio) => CATEGORIAS.flatMap((categoria) => {
    const seleccion = seleccionDe(mundo, anio, categoria, usuario.sexo);
    const lista = ['titulares', 'suplentes'].find((x) => seleccion?.[x].includes(usuario.id));
    return lista ? [{ anio, categoria, titular: lista === 'titulares', lugar: seleccion[lista].indexOf(usuario.id) + 1 }] : [];
  }));
}

/**
 * Los torneos que vienen a los que lo puede llevar la federación, por orden de fecha: los continentales de sus selecciones y los de afuera por selección (van los titulares,
 * en su categoría o en Mayores si tiene ranking mundial).
 * @param {object} [decisiones] las de la semana: ahí está lo que avisó (`inscripciones.continental` o `.internacional`)
 * @returns {Array<{ torneo: string, clave, circuito: 'continental'|'internacional', anio, semana, faltan, categoria, estado: 'va'|'lesionado'|'suplente'|'candidato', noVa: ver siNoVa, titulo, texto }>}
 *   circuito: en qué parte de las inscripciones va su aviso
 */
export function torneosConLaSeleccion({ mundo, usuario }, decisiones = {}) {
  const torneos = [];
  const agregar = (t, estado, categoria, extra = {}) => {
    const faltan = (t.anio - mundo.anio) * SEMANAS_POR_ANIO + t.semana - mundo.semana;
    const noVa = siNoVa(faltan === 0, decisiones.inscripciones?.[t.circuito]?.noViaja);
    const { titulo, texto } = escribir(T.torneo[estado], { ...concordancia(usuario), ...extra, torneo: t.torneo, categoria: nombreDe(categoria), cuando: cuando(faltan) });
    torneos.push({ ...t, faltan, categoria, estado, noVa, titulo, texto: noVa ? llenar(T.noVa.torneo, { torneo: t.torneo }) : texto });
  };
  for (const anio of [mundo.anio, mundo.anio + 1]) {
    const viene = ({ semana }) => anio > mundo.anio || semana >= mundo.semana;
    const suyas = susSelecciones({ mundo, usuario }).filter((s) => s.anio === anio);
    if (!suyas.length) continue;
    for (const { clave, semana } of torneosContinentalesDelAnio(anio).filter(viene)) {
      const { nombre: torneo, categorias } = TORNEOS_CONTINENTALES[clave];
      const enEste = suyas.filter((s) => categorias.includes(s.categoria));
      if (!enEste.length) continue;
      // La delegación como iría hoy; a él se lo mira sano, para avisarle que lo esperan.
      const delegacion = delegacionParaElTorneo(mundo, { anio, categorias, jugadorUsuario: { ...usuario, estado: { ...usuario.estado, lesion: null } } });
      const va = enEste.find((s) => delegacion[claveSeleccion(s.categoria, usuario.sexo)].some((j) => j.id === usuario.id));
      agregar({ torneo, clave, circuito: 'continental', anio, semana }, !va ? 'suplente' : usuario.estado.lesion ? 'lesionado' : 'va', (va ?? enEste[0]).categoria);
    }
    if (!suyas.some((s) => s.titular)) continue;
    for (const t of torneosPorSeleccion(anio).filter(viene)) {
      const { nombre: torneo, id: clave, semana, maximoPorPais } = t;
      const lista = categoriasDelUsuario(usuario, t).map(categoriaDeSeleccionDeLista).find((c) => suyas.some((s) => s.titular && s.categoria === c) || puestoMundial(mundo.internacional.ranking, c, usuario.id));
      if (lista && puedeEntrarAlTorneo(mundo, tipoDe(t), anio)({ id: usuario.id, continente: 'america' })) agregar({ torneo, clave, circuito: 'internacional', anio, semana }, 'candidato', lista, { lugares: maximoPorPais });
    }
  }
  return torneos.sort((a, b) => a.faltan - b.faltan);
}

/** Si vale la pena avisarle que quedó afuera de una lista. */
const estabaCerca = ({ estado, puesto }) => estado !== 'afuera' || (puesto !== null && puesto <= T.cercaHastaElPuesto);

/**
 * Los avisos de la semana que terminó (con el mundo ya en la siguiente): la lista de un selectivo que se cerró, cómo salió el que se jugó y los torneos que se acercan.
 * @param {{ convocatorias: Array, selectivos: Array }} r lo que devolvió avanzarSemanaMundo
 * @param {object} [decisiones] las de esa semana
 * @returns {Array<{ clave, titulo, texto, categoria }>}
 */
export function avisosDeLaSeleccion(partida, r, decisiones = {}) {
  const { mundo, usuario } = partida;
  const avisos = [];
  for (const { categoria, sexo } of r.convocatorias) {
    if (sexo !== usuario.sexo || !entraEnCategoria(usuario.edad + 1, categoria)) continue;
    const lista = enLaLista(convocatoriaDe(mundo, categoria, sexo), usuario.id);
    if (estabaCerca(lista)) avisos.push({ clave: `lista:${lista.estado}`, categoria, ...escribirLaLista(mundo, categoria, lista) });
  }
  for (const s of r.selectivos) {
    if (s.sexo !== usuario.sexo) continue;
    const fue = s.convocados.includes(usuario.id) || s.directos.includes(usuario.id);
    const estabaEnLaLista = convocatoriaDe(mundo, s.categoria, s.sexo)?.convocados.includes(usuario.id);
    if (!fue && !estabaEnLaLista) continue;
    const como = !fue ? 'noJugo' : s.titulares.includes(usuario.id) ? 'titular' : s.suplentes.includes(usuario.id) ? 'suplente' : 'afuera';
    const texto = como === 'noJugo' && avisoQueNoVa(decisiones.inscripciones?.selectivo, s.categoria) ? 'noQuiso' : como;
    avisos.push({ clave: `selectivo:${como}`, categoria: s.categoria, ...escribir(T.resultado[texto], { ...concordancia(usuario), categoria: nombreDe(s.categoria), anio: s.anio }) });
  }
  for (const t of torneosConLaSeleccion(partida)) {
    if (t.faltan === T.semanasAntesDelTorneo) avisos.push({ clave: `torneo:${t.estado}`, categoria: t.categoria, titulo: t.titulo, texto: t.texto });
  }
  return avisos;
}
