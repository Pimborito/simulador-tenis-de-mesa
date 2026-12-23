// La pareja de dobles del jugador (v0.88.0): con quién juega, o a quiénes puede invitar. Las reglas están en engine/carrera/parejaDeDobles.js.

import { delClub } from './clubes.js';
import { AFILIADAS, AFILIADA_DEL_MUNDO } from '../../data/nacional.js';
import { DOBLES } from '../../data/dobles.js';
import { partidosJuntos, entendimiento } from '../../engine/dobles.js';
import { manoDe } from '../../engine/partido/mesa.js';
import { companeroDelUsuario, puedeTenerPareja, candidatosAPareja } from '../../engine/carrera/parejaDeDobles.js';

/** Lo que se muestra de un compañero o de un candidato. `entendimiento` va de 0 (nunca jugaron) a 1 (lo máximo). */
function ficha(partida, j) {
  const { usuario } = partida;
  return {
    id: j.id, nombre: j.nombre, edad: j.edad, estilo: j.estilo, nivel: Math.round(j.elo ?? 0), mano: manoDe(j), manosOpuestas: manoDe(j) !== manoDe(usuario),
    ...delClub(partida, j.clubId), afiliada: AFILIADAS[j.afiliada ?? AFILIADA_DEL_MUNDO].sigla, esDeTuClub: Boolean(j.clubId) && j.clubId === usuario.clubId,
    partidosJuntos: partidosJuntos(usuario, j), entendimiento: Math.round((entendimiento(usuario, j) / DOBLES.entendimientoMaximo) * 100) / 100,
  };
}

export function vistaDeLaPareja(partida) {
  const { usuario } = partida;
  const { ok, motivo = null } = puedeTenerPareja(partida);
  const companero = companeroDelUsuario(partida);
  const { desde, torneos } = usuario.dobles?.pareja ?? {};
  return {
    disponible: ok, motivo,
    vos: { nivel: Math.round(usuario.elo ?? 0), mano: manoDe(usuario) },
    pareja: companero && { ...ficha(partida, companero), desde, torneosJuntos: torneos, lesionado: Boolean(companero.estado.lesion) },
    candidatos: ok && !companero
      ? candidatosAPareja(partida).map((c) => ({ ...ficha(partida, c.jugador), ventaja: Math.round(c.ventaja * 10) / 10, probabilidad: c.probabilidad, puedeInvitarse: !c.motivo, motivo: c.motivo }))
      : [],
  };
}
