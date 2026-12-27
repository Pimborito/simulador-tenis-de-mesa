// Cómo va la Copa de Clubes (v0.150.0), la de hoy o la última terminada. Solo mira; las etapas tienen la forma de engine/equipos/comoVa.js.

import { FORMATO_COPA, LLAVES_COPA } from '../../data/copa.js';
import { cruceJugado, cruceQueFalta, zonaCerrada, zonaEnJuego } from '../equipos/comoVa.js';
import { fechasQueQuedan } from '../equipos/fixture.js';
import { crucesDeLaReclasificacion, primeraRondaDelPlayoff } from './copa.js';

const tipo = 'copaClubes';
const RECLASIFICACION = 'Reclasificación';
const ETAPAS = ['etapa1', 'etapa2', 'reclasificacion', 'playoff'];

/**
 * Las cuatro etapas de una edición.
 * @param {object} copa mundo.copa o su `anterior`
 * @param {number} semana la de hoy
 */
export function etapasDeLaCopa(copa, semana) {
  const enJuego = ETAPAS.indexOf(copa.etapa); // -1 si terminó
  const estadoDe = (etapa) => (enJuego < 0 || ETAPAS.indexOf(etapa) < enJuego ? 'jugada' : etapa === copa.etapa ? 'enJuego' : 'porJugar');
  const deZonas = (etapa, zonas) => {
    const orden = copa.resultados[etapa]; // al cerrar la etapa
    const fechas = fechasQueQuedan({ tipo, etapa, semana });
    return { clave: etapa, estado: estadoDe(etapa), zonas: Object.entries(zonas).map(([clave, z]) => (orden ? zonaCerrada(clave, orden[clave], z.series) : zonaEnJuego(clave, z, fechas))), llaves: [] };
  };
  const deLlaves = (etapa, crucesDe) => ({
    clave: etapa, estado: estadoDe(etapa), zonas: [], llaves: LLAVES_COPA.map((clave) => ({ clave, equipoIds: (etapa === 'playoff' && copa.llaves[clave]) || [], cruces: crucesDe(clave) })),
  });
  return [
    deZonas('etapa1', copa.zonas1), deZonas('etapa2', copa.zonas2),
    deLlaves('reclasificacion', (llave) => crucesDeReclasificacion(copa, llave, semana)), deLlaves('playoff', (llave) => crucesDelPlayoff(copa, llave, semana)),
  ];
}

/** Los cruces por un lugar en el play-off de una llave. */
function crucesDeReclasificacion({ etapa, resultados }, llave, semana) {
  const jugados = resultados.reclasificacion?.filter((c) => c.arriba === llave);
  if (jugados) return jugados.map(({ arriba, abajo, ...serie }) => cruceJugado({ ronda: RECLASIFICACION, ...serie }));
  if (etapa !== 'reclasificacion') return [];
  return crucesDeLaReclasificacion(resultados.etapa2).filter((c) => c.arriba === llave && c.ids.some(Boolean)).map((c) => cruceQueFalta(RECLASIFICACION, c.ids, { tipo, etapa, semana }));
}

/** El play-off de una llave: lo jugado o, con los lugares ya definidos, la primera ronda (con 3 equipos, el 1ro espera en la final). */
function crucesDelPlayoff({ etapa, llaves, playoff }, llave, semana) {
  if (etapa !== 'playoff') return (playoff[llave] ?? []).map(cruceJugado);
  const lugares = llaves[llave] ?? [];
  const { ronda, cruces } = primeraRondaDelPlayoff(lugares);
  const espera = lugares.length === 3 ? [cruceQueFalta('Final', [lugares[0], null], { tipo, etapa, semana })] : [];
  return [...cruces.map((ids) => cruceQueFalta(ronda, ids, { tipo, etapa, semana })), ...espera];
}

/**
 * Adónde manda cada puesto de una zona: { clave: 'zona'|'playoff'|'reclasifica'|'afuera', llave } (la zona de la Etapa 2 o la llave del play-off).
 * @param {'etapa1'|'etapa2'} etapa
 * @param {string} zona su clave ('A', 'B' o 'C' en la Etapa 2)
 */
export function destinoDelPuesto(etapa, zona, puesto) {
  const afuera = { clave: 'afuera', llave: null };
  if (etapa === 'etapa1') {
    const llave = LLAVES_COPA[Math.floor((puesto - 1) / FORMATO_COPA.porLlaveDesdeCadaZona)];
    return llave ? { clave: 'zona', llave } : afuera;
  }
  const k = LLAVES_COPA.indexOf(zona);
  const [losDeArriba, losDeAbajo] = [0, 1].map((lado) => FORMATO_COPA.cruces.some((cruce) => cruce[lado] === puesto));
  if (losDeArriba) return k < LLAVES_COPA.length - 1 ? { clave: 'reclasifica', llave: zona } : { clave: 'playoff', llave: zona }; // la última llave no tiene con quién cruzar abajo
  if (losDeAbajo) return k > 0 ? { clave: 'reclasifica', llave: LLAVES_COPA[k - 1] } : { clave: 'playoff', llave: zona };
  return afuera;
}
