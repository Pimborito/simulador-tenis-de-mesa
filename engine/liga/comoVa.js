// Cómo va una categoría de la Liga de Equipos (v0.150.0), de la edición de hoy o de la última terminada. Solo mira; las etapas tienen la forma de engine/equipos/comoVa.js.

import { cruceJugado, cruceQueFalta, zonaCerrada, zonaEnJuego } from '../equipos/comoVa.js';
import { fechasQueQuedan } from '../equipos/fixture.js';
import { nombreDeRonda } from '../torneos.js';
import { armarLlaveLiga } from './liga.js';

const tipo = 'ligaEquipos';

/**
 * Las etapas de una categoría, de la primera al play-off. Con una sola zona no hay zonas campeonato: se pasa directo al play-off.
 * @param {object} estado el de la categoría (mundo.liga.categorias[categoria] o el de `anterior`)
 * @param {number} semana la de hoy
 */
export function etapasDeLaLiga(estado, semana) {
  const cerradas = estado.cerradas.map(({ etapa, zonas }) => ({ clave: etapa, estado: 'jugada', zonas: zonas.map((z, i) => zonaCerrada(i + 1, z.equipoIds, z.series)), llaves: [] }));
  const fechas = fechasQueQuedan({ tipo, etapa: estado.etapa, semana }, true);
  const enJuego = estado.zonas.length ? [{ clave: estado.etapa, estado: 'enJuego', zonas: estado.zonas.map((z, i) => zonaEnJuego(i + 1, z, fechas)), llaves: [] }] : [];
  const faltaElCampeonato = estado.etapa === 'clasificacion' && estado.zonas.length > 1;
  return [
    ...cerradas, ...enJuego, ...(faltaElCampeonato ? [{ clave: 'campeonato', estado: 'porJugar', zonas: [], llaves: [] }] : []),
    { clave: 'playoff', estado: { playoff: 'enJuego', terminada: 'jugada' }[estado.etapa] ?? 'porJugar', zonas: [], llaves: [{ clave: null, equipoIds: estado.clasificados?.flat() ?? [], cruces: crucesDelPlayoff(estado, semana) }] },
  ];
}

/** Los del play-off: los jugados o, con los clasificados ya definidos, los de la primera ronda. */
function crucesDelPlayoff({ playoff, clasificados, etapa }, semana) {
  if (etapa !== 'playoff') return playoff.map(cruceJugado);
  const lugares = armarLlaveLiga(clasificados);
  return Array.from({ length: lugares.length / 2 }, (_, i) => cruceQueFalta(nombreDeRonda(lugares.length), lugares.slice(i * 2, i * 2 + 2), { tipo, etapa, semana }));
}
