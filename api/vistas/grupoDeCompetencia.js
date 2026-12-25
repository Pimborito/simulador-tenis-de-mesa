// El grupo de competencia (v0.120.0) y los clubes a los que se puede ir: cómo está el jugador con los mejores de un club, el tamaño del club y lo que le saldría.
// Solo lee; las reglas están en engine/carrera/grupoDeCompetencia.js.

import { EMPEZAR } from '../../data/carrera.js';
import { GRUPO_DE_COMPETENCIA as G } from '../../data/grupoDeCompetencia.js';
import { comoEstaConElGrupo, estaAdentro } from '../../engine/carrera/grupoDeCompetencia.js';
import { tamanoDelClub } from '../../engine/carrera/dondeEmpieza.js';
import { cuotaDelClub } from '../../engine/economia/costos.js';
import { llenar } from '../../engine/textos.js';
import { cantidad } from '../formato.js';
import { pesosEnPantalla } from './comun.js';

/** Cómo está con el grupo de un club: `adentro` (solo en el suyo), `entraria` o `afuera`, con los puntos que le faltan. null viviendo afuera o si no hay nadie. */
export function vistaDelGrupo(partida, clubId = partida.usuario.clubId) {
  const { usuario } = partida;
  const grupo = usuario.residencia ? null : comoEstaConElGrupo(partida, clubId);
  if (!grupo) return null;
  const clave = clubId === usuario.clubId && estaAdentro(usuario) ? 'adentro' : grupo.adentro ? 'entraria' : 'afuera';
  const faltan = clave === 'afuera' ? Math.max(1, Math.ceil(grupo.faltan)) : 0;
  return { clave, faltan, texto: llenar(G.textos[clave], { integrantes: G.integrantes, puntos: cantidad(faltan, 'punto') }) };
}

/** Lo que conviene saber de un club antes de ir: su tamaño, la cuota de hoy (con beca, nada) y si entraría al grupo de competencia. */
export function clubDeDestino(partida, club, { beca = false } = {}) {
  const tamano = tamanoDelClub(club);
  const cuota = cuotaDelClub(partida.economia, club, { ...partida.usuario, beca: beca ? { clubId: club.id } : null });
  return {
    tamano: { clave: tamano, texto: EMPEZAR.tamanos.find((t) => t.clave === tamano).nombre }, cuota: { valor: Math.round(cuota), texto: pesosEnPantalla(cuota) },
    grupoDeCompetencia: vistaDelGrupo(partida, club.id),
  };
}
