// Los resultados de la semana, juntos por torneo: cada categoría es un renglón de su torneo y las series del equipo, de su liga o copa. No sabe cómo se ve.

import { jugadoALaVista } from '../../torneos-01/datos.js';

const DE_EQUIPO = { liga: ['liga', 'Liga de equipos'], ligaSerie: ['liga', 'Liga de equipos'], copa: ['copa', 'Copa de clubes'], copaSerie: ['copa', 'Copa de clubes'], ligaEuropa: ['europa', 'Liga de Europa'] };
const PODIO_DEL_EQUIPO = new Set(['liga', 'copa']);
const YA_LO_DICE = /^(Individual|Dobles mixto|Dobles|Equipos) /;

/** Cómo se jugó, por sus partidos: una competencia de equipos tiene individuales y dobles. */
function modalidadDe({ categoria, serie, partidos }) {
  const cuales = new Set((partidos ?? []).map((p) => p.modalidad)); if (serie || YA_LO_DICE.test(categoria) || !cuales.size) return null;
  if (cuales.size > 1) return 'Equipos';
  return cuales.has('mixto') ? 'Dobles mixto' : cuales.has('dobles') ? 'Dobles' : 'Individual';
}

/** La categoría sin la rama, que es siempre la suya: "Equipos Sub-19 Damas" queda "Equipos · Sub-19". */
const corta = (categoria) => (categoria ?? '').replace(/ (Damas|Varones)$/, '').replace(YA_LO_DICE, '$1 · ');
const TODO_COMPETIDOR = 'Todo Competidor'; // si ya está en el nombre del torneo, de la categoría alcanza con la división
const sinPartir = (texto) => texto.replace(/Sub-/g, 'Sub-\u2060'); // que "Sub-19" no quede en dos líneas

function renglon(t, i) {
  const partidos = t.wo ? [] : t.partidos ?? [];
  return { i, torneo: t, modalidad: modalidadDe(t), categoria: t.serie ? `Contra ${t.serie.rival}` : corta(t.categoria), ganados: partidos.length ? `${partidos.filter((p) => p.gano).length} de ${partidos.length}` : '', resultado: t.wo ? 'No jugado' : t.resultado };
}

/** @returns {{ nombre: string, detalle: string, general: object|null, renglones: object[] }[]} `general`: cómo terminó el equipo en su liga o copa; `i` de cada renglón es el lugar del torneo en `torneos` */
export function porTorneo(torneos) {
  const grupos = new Map();
  torneos.forEach((t, i) => {
    const [clave, nombre] = DE_EQUIPO[t.tipo] ?? [`${t.tipo} ${jugadoALaVista(t).nombre}`, jugadoALaVista(t).nombre];
    if (!grupos.has(clave)) grupos.set(clave, { nombre, detalle: t.tipo in DE_EQUIPO ? t.categoria ?? '' : '', general: null, renglones: [] });
    const g = grupos.get(clave); if (PODIO_DEL_EQUIPO.has(t.tipo)) g.general = renglon(t, i); else g.renglones.push(renglon(t, i));
  });
  return [...grupos.values()].map((g) => {
    const seMezclan = g.renglones.some((r) => r.modalidad && r.modalidad !== 'Individual'); // si todo es individual no hace falta decirlo
    return { ...g, renglones: g.renglones.map(({ modalidad, categoria, ...r }) => ({ ...r, que: [seMezclan || modalidad !== 'Individual' ? modalidad : null, g.nombre.endsWith(TODO_COMPETIDOR) ? categoria.replace(`${TODO_COMPETIDOR} `, '').replace(/^\d+[a-z]+$/, '$& división') : categoria].filter(Boolean).map(sinPartir).join(' · ') })) };
  });
}

/** Un selectivo no se gana: se clasifica. `selecciones`: en las que está el jugador, este año y el que viene. */
export function conSuClasificacion(t, selecciones) {
  if (t.tipo !== 'selectivo' || t.wo) return t;
  const lugar = selecciones.find((s) => s.anio === t.anio + 1 && t.categoria?.startsWith(s.categoria.nombre));
  return { ...t, resultado: lugar ? (lugar.titular ? 'Clasifiqué' : 'Suplente') : 'No clasifiqué' };
}
