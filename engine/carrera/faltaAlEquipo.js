// Faltar a la fecha del equipo para ir a un torneo abierto (v0.95.0). La Liga y el play-off de la Copa tienen prioridad: el usuario los juega salvo que lo decida a
// propósito (`decisiones.faltaAlEquipo`), y solo vale si está anotado en un torneo abierto de ese fin de semana y lo puede jugar. El equipo juega sin él y la relación
// con el profe baja, más en un play-off y más si falta seguido.
//
// `usuario.faltasAlEquipo` (opcional): las semanas absolutas de las faltas que el club todavía recuerda.

import { FALTA_AL_EQUIPO as F } from '../../data/faltaAlEquipo.js';
import { TORNEOS_ABIERTOS } from '../../data/torneosAbiertos.js';
import { TIPOS_EVENTO } from '../../data/calendario.js';
import { eventosDeLaSemana } from '../mundo.js';
import { estaEnElPais } from '../jugador.js';
import { juegaFederacion } from '../tmt.js';
import { equiposDelFinDeSemana } from '../equipos/convocados.js';
import { semanaAbsoluta } from '../internacional/mundoExterior.js';
import { llenar } from '../textos.js';
import { cambiarRelacion } from './profe.js';

const OTRO_TORNEO = 'otroTorneo'; // el motivo de la ausencia
const anotadoEnUnAbierto = (inscripciones) => Object.entries(inscripciones ?? {}).some(([tipo, valor]) => valor && TORNEOS_ABIERTOS[tipo]);

/** Si el usuario puede faltar esta semana a la fecha de su equipo: `{ ok, competencias: [nombres], motivo? }`. */
export function puedeFaltarAlEquipo({ mundo, usuario }, decisiones) {
  const competencias = estaEnElPais(usuario) && juegaFederacion(usuario) ? equiposDelFinDeSemana(mundo, usuario) : [];
  const motivo = !competencias.length ? F.motivos.sinEquipo : !anotadoEnUnAbierto(decisiones.inscripciones) ? F.motivos.sinTorneo : null;
  return { ok: !motivo, competencias, ...(motivo ? { motivo } : {}) };
}

/** Las faltas que el club recuerda hoy. */
export const faltasRecordadas = ({ mundo, usuario }) => (usuario.faltasAlEquipo ?? []).filter((s) => semanaAbsoluta(mundo.anio, mundo.semana) - s < F.memoriaEnSemanas);

/**
 * Las inscripciones con la ausencia a la fecha de su equipo, si decidió faltar y va a poder jugar el torneo (lo pagó y está sano); si no, las mismas: juega con su equipo.
 * @param {object} inscripciones las que pudo pagar
 */
export function conLaFalta({ mundo, usuario }, decisiones, inscripciones) {
  if (!decisiones.faltaAlEquipo || usuario.estado.lesion || !puedeFaltarAlEquipo({ mundo, usuario }, { inscripciones }).ok) return inscripciones;
  const fechas = eventosDeLaSemana(mundo).filter((e) => ['ligaEquipos', 'copaClubes'].includes(e.tipo) && !e.entreSemana);
  return { ...inscripciones, ...Object.fromEntries(fechas.map((e) => [e.tipo, { ...inscripciones[e.tipo], ausencia: { motivo: OTRO_TORNEO, certificado: false, avisado: true } }])) };
}

/** Las series que jugó su equipo sin él, por ese motivo: [{ competencia, equipo, gano, playoff }]. */
function seriesSinEl({ mundo, usuario }, r, inscripciones, motivo) {
  const faltoA = (inscripcion) => inscripcion?.ausencia?.motivo === motivo;
  const enLaLiga = () => Object.values(mundo.liga.categorias).flatMap((c) => c.equipos).filter((e) => e.jugadorIds.includes(usuario.id)).map((e) => e.id);
  const jugadas = [
    ...(faltoA(inscripciones.ligaEquipos) ? [{ competencia: TIPOS_EVENTO.ligaEquipos.nombre, suyos: enLaLiga(), series: r.liga?.series ?? [] }] : []),
    ...(faltoA(inscripciones.copaClubes) ? [{ competencia: TIPOS_EVENTO.copaClubes.nombre, suyos: [usuario.clubId], series: r.copa?.series ?? [] }] : []),
    ...(faltoA(inscripciones.europa?.jornada) && usuario.residencia?.equipoId ? r.europa.ligas.map((l) => ({ competencia: l.nombre, suyos: [usuario.residencia.equipoId], series: l.series })) : []),
  ];
  return jugadas.flatMap(({ competencia, suyos, series }) => series.flatMap((s) => {
    const lado = s.ids.findIndex((id) => suyos.includes(id));
    return lado < 0 ? [] : [{ competencia, equipo: s.nombres[lado], gano: s.ganador === lado, playoff: s.etapa === 'playoff' }];
  }));
}

/** Cómo le fue a su equipo sin él, por competencia: [{ clave: la del aviso, competencia, equipo, ganadas, perdidas, playoff }]. */
export function contarSeriesSinEl(partida, r, inscripciones, motivo) {
  const series = seriesSinEl(partida, r, inscripciones, motivo);
  return [...new Set(series.map((s) => s.competencia))].map((competencia) => {
    const suyas = series.filter((s) => s.competencia === competencia);
    const ganadas = suyas.filter((s) => s.gano).length;
    return { clave: suyas.length > 1 ? 'variasSeries' : ganadas ? 'gano' : 'perdio', competencia, equipo: suyas[0].equipo, ganadas, perdidas: suyas.length - ganadas, playoff: suyas.some((s) => s.playoff) };
  });
}

/**
 * Después de jugar la semana: si su equipo jugó sin él, baja la relación con el profe y se le cuenta cómo le fue.
 * @param {object} inscripciones las de `conLaFalta`
 * @param {number} hoy la semana absoluta que se jugó
 * @returns {Array<{ competencia, equipo, ganadas, perdidas, playoff, faltas, texto }>} un aviso por competencia; vacío si no faltó o su equipo no jugaba
 */
export function cerrarFalta(partida, { r, inscripciones, hoy }) {
  const sinEl = contarSeriesSinEl(partida, r, inscripciones, OTRO_TORNEO);
  if (!sinEl.length) return [];
  const { usuario } = partida;
  const anteriores = (usuario.faltasAlEquipo ?? []).filter((s) => hoy - s < F.memoriaEnSemanas);
  cambiarRelacion(usuario, F.relacion[sinEl.some((c) => c.playoff) ? 'playoff' : 'fecha'] + F.relacion.porCadaAnterior * anteriores.length);
  usuario.faltasAlEquipo = [...anteriores, hoy];
  const faltas = usuario.faltasAlEquipo.length;
  const delProfe = faltas > 1 ? llenar(F.avisos.deNuevo, { faltas }) : F.avisos.primera;
  return sinEl.map(({ clave, ...datos }) => ({ ...datos, faltas, texto: `${llenar(F.avisos[clave], datos)} ${delProfe}` }));
}
