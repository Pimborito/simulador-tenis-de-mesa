// Qué piezas del dibujo tiene un club y en qué orden van. Función pura: las medidas de cada una están en `medidas.js`.

const AMBIENTES = ['vestuario', 'video', 'cantina', 'visitantes', 'kine', 'gimnasio', 'lanzabolas'];
/** En qué mesas van las de torneo: primero la fila del fondo y después de la última para atrás. */
const DE_TORNEO = [8, 9, 10, 11, 15, 14, 13, 12, 7, 6, 5, 4, 3, 2, 1, 0];

/** La gente, en cuatro escalones según los socios: cada uno suma sus grupos. Los de las mesas salen solo si la mesa está. */
const ESCALONES = [
  { desde: 1, mesas: [[0, 'gente-mesa'], [1, 'clase']] },
  { desde: 18, mesas: [[3, 'gente-mesa'], [4, 'gente-mesa']], ambientes: true },
  { desde: 36, mesas: [[5, 'clase'], [6, 'gente-mesa'], [9, 'gente-mesa'], [12, 'gente-mesa']], entrada: true },
  { desde: 60, mesas: [[2, 'clase'], [7, 'gente-mesa'], [8, 'gente-mesa'], [10, 'clase'], [13, 'gente-mesa'], [14, 'gente-mesa']] },
];

/** @param {ReturnType<import('./datos.js').salonALaVista>} salon @returns {{ base: string, sueltas: string[], vieja: boolean }} */
export function piezasDe({ lugares, mesas, centro }) {
  const estado = Object.fromEntries(lugares.map((l) => [l.zona, l.estado]));
  const vieja = estado.piso !== 'puesta'; const enObra = (zona) => estado[zona] === 'obra'; const ocupado = (zona) => estado[zona] === 'puesta' || enObra(zona);
  const escalones = ESCALONES.filter((e) => mesas.socios >= e.desde);
  const piezas = [estado.calle === 'puesta' ? 'calle-asfalto' : 'calle-tierra', 'perro'];
  if (enObra('calle')) piezas.push('obra-calle', 'gente-obra-calle');
  if (vieja) piezas.push('afiches', 'bombita', 'gotera', 'secretaria', 'banco', ...(escalones.length ? ['gente-secretaria', 'gente-banco'] : []));

  for (let k = 0; k < mesas.hay; k += 1) piezas.push(`mesa-${k}-${DE_TORNEO.filter((i) => i < mesas.hay).slice(0, mesas.deTorneo).includes(k) ? 'torneo' : mesas.gastadas ? 'gastada' : 'comun'}`);
  for (const e of escalones) for (const [k, grupo] of e.mesas) if (k < mesas.hay) piezas.push(`${grupo}-${k}`);

  const conGente = escalones.some((e) => e.ambientes);
  // el piso a medio poner va donde están visitantes y kinesiología: si alguna ya está, solo queda el cartel
  const pisoALaVista = enObra('piso') && !ocupado('visitantes') && !ocupado('kine');
  if (pisoALaVista) piezas.push('obra-piso', 'gente-obra-piso');
  for (const z of AMBIENTES) {
    if (estado[z] === 'puesta') piezas.push(z, ...(conGente ? [`gente-${z}`] : []));
    else if (enObra(z)) piezas.push(`obra-${z}`, `gente-obra-${z}`);
    else if (!(pisoALaVista && (z === 'visitantes' || z === 'kine'))) piezas.push(`vacio-${z}`);
  }
  if (centro.estado === 'puesta') piezas.push('centro-piso', 'centro', 'gente-centro');
  if (centro.estado === 'obra') piezas.push('obra-centro', 'gente-obra-centro');
  if (escalones.some((e) => e.entrada)) piezas.push('gente-entrada');
  return { base: vieja ? 'base-vieja' : 'base-nueva', sueltas: piezas, vieja };
}
