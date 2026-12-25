// El grupo de competencia (v0.120.0; valores en data/grupoDeCompetencia.js): los mejores de cada club entrenan entre ellos, y el jugador del usuario se gana el
// lugar por su nivel. Adentro, sus sesiones del club son con el nivel de ese grupo y no con el de todo el club.
//
// `usuario.grupoDeCompetencia` (opcional): el id del club en cuyo grupo está. Si cambia de club deja de valer solo.

import { GRUPO_DE_COMPETENCIA as G } from '../../data/grupoDeCompetencia.js';
import { nivelGeneral } from '../jugador.js';
import { nivelGrupoClub } from '../mundo.js';

/** Los mejores del club, sin contar al usuario: el nivel medio (con el que se entrena) y el del último (el que hay que alcanzar). null si no tiene a nadie. */
export function grupoDelClub({ mundo, usuario }, clubId) {
  const niveles = mundo.jugadores.filter((j) => j.clubId === clubId && !j.retirado && j.id !== usuario.id).map(nivelGeneral).sort((a, b) => b - a).slice(0, G.integrantes);
  return niveles.length ? { nivel: niveles.reduce((s, n) => s + n, 0) / niveles.length, corte: niveles.at(-1) } : null;
}

/** Si tiene el lugar en el grupo de su club. */
export const estaAdentro = ({ grupoDeCompetencia, clubId }) => grupoDeCompetencia === clubId;

/** Cómo está respecto del grupo de un club: si tiene el lugar (o lo tendría) y cuántos puntos de nivel le faltan. */
export function comoEstaConElGrupo(partida, clubId = partida.usuario.clubId) {
  const { usuario } = partida;
  const grupo = grupoDelClub(partida, clubId);
  if (!grupo) return null;
  const faltan = grupo.corte - nivelGeneral(usuario);
  const margen = clubId === usuario.clubId && estaAdentro(usuario) ? G.margenParaSalir : 0;
  return { adentro: faltan <= margen, faltan: Math.max(0, faltan), nivel: grupo.nivel };
}

/**
 * Antes de entrenar: si se ganó o perdió el lugar (lo anota) y el nivel con que entrena en el club esta semana.
 * @returns {{ nivelSparring: number, freno: object|null }} freno: `grupoDeCompetencia { entra, clubId }`
 */
export function entrenarConElGrupo(partida) {
  const { mundo, usuario } = partida;
  const { clubId } = usuario;
  const grupo = comoEstaConElGrupo(partida);
  const antes = estaAdentro(usuario);
  if (grupo?.adentro) usuario.grupoDeCompetencia = clubId;
  else delete usuario.grupoDeCompetencia;
  return {
    nivelSparring: grupo?.adentro ? grupo.nivel : nivelGrupoClub(mundo, clubId),
    freno: Boolean(grupo?.adentro) === antes ? null : { tipo: 'grupoDeCompetencia', entra: !antes, clubId },
  };
}
