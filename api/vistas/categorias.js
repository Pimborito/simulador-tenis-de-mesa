// Cómo se escriben las categorías en las pantallas (v0.94.0): el único lugar que pasa de la clave del motor ('sub17', 'tc', 'sub17-m', 'segunda') al texto.

import { CATEGORIAS, RAMAS } from '../../data/categorias.js';
import { LLAVES_GRAN_SLAM } from '../../data/grandSlam.js';
import { NOMBRES_DIVISION } from '../../data/ranking.js';
import { NOMBRES_DIVISION_TMT } from '../../data/tmt.js';
import { INTERESCUELAS } from '../../data/carrera.js';
import { CATEGORIAS_SELECCION } from '../../data/internacional/seleccion.js';
import { CATEGORIAS_WTT_JUVENILES } from '../../data/internacional/circuito.js';

const TODO_COMPETIDOR = 'Todo Competidor';
const PAREJAS = 'parejas-'; // los dobles Senior del Ranking Nacional

/** Una categoría del individual: 'sub17' → 'Sub-17', 'tc' → 'Todo Competidor' y, la de una dama que juega en la de varones, 'sub17@m' → 'Sub-17'; los dobles Senior del Ranking Nacional, 'parejas-maxi40' → 'Dobles Maxi-40'. */
export function nombreDeCategoria(clave) {
  const base = clave.replace(/@m$/, '');
  if (base.startsWith(PAREJAS)) return `Dobles ${nombreDeCategoria(base.slice(PAREJAS.length))}`;
  return base === 'tc' ? TODO_COMPETIDOR : CATEGORIAS[base]?.nombre ?? clave;
}

/** Una categoría con su rama, como en los rankings: 'sub17-f' → 'Sub-17 (damas)', 'tc-m' → 'Todo Competidor'. */
export const textoDeCategoriaNacional = (clave) => nombreDeCategoria(clave.slice(0, clave.lastIndexOf('-'))) + (clave.endsWith('-f') ? ' (damas)' : '');

/** Las listas del circuito de afuera: 'mayores' → 'Mayores', 'sub19' → 'Sub-19'. */
export const NOMBRE_DE_LISTA = { mayores: 'Mayores', ...Object.fromEntries(Object.entries(CATEGORIAS_WTT_JUVENILES).map(([clave, c]) => [clave, c.nombre])) };

const conRama = (clave, nombres) => {
  const [base, rama] = clave.split('-');
  return `${nombres[base]?.nombre ?? base} ${RAMAS[rama]}`;
};
const delNombre = ({ nombre }) => nombre.match(/ - (.+)$/)?.[1] ?? null; // las fechas de la federación y los TMT llevan la categoría al final del nombre

const sinElTorneo = (f) => f.categoria?.replace(`${f.nombre}, `, '') ?? null; // 'Sudamericano 2028, Dobles mixto Sub-19' → 'Dobles mixto Sub-19'

/** Cómo sale la categoría de una fila de `carrera.torneos` según su tipo; los que no están ya la guardan escrita. */
const POR_TIPO = {
  superSerie: delNombre,
  grandSlam: (f) => LLAVES_GRAN_SLAM[f.llave]?.nombre ?? delNombre(f),
  tmt: (f) => NOMBRES_DIVISION_TMT[f.categoria] ?? f.categoria,
  interescuelas: (f) => f.nombre.match(/^Interescuelas (.+) \d+\/\d+\/\d+$/)?.[1] ?? INTERESCUELAS.nombres[f.categoria] ?? f.categoria,
  wtt: (f) => { const cuadro = f.nombre.match(/, ([^,]+)$/)?.[1]; return !cuadro ? NOMBRE_DE_LISTA[f.categoria] ?? f.categoria : f.categoria === 'mayores' ? `Mayores ${cuadro}` : cuadro; }, // 'WTT Contender Lima, Sub-19 Caballeros'; el de mayores dice solo la rama
  selectivo: (f) => (f.categoria ? conRama(f.categoria, CATEGORIAS_SELECCION) : f.nombre.match(/^Selectivo (.+) \d{4}$/)?.[1] ?? null), // antes de la v0.94.0 no se guardaba
  liga: (f) => NOMBRES_DIVISION[f.categoria] ?? f.categoria,
  ligaSerie: (f) => NOMBRES_DIVISION[f.categoria] ?? f.categoria,
};

/** La categoría escrita de un torneo que jugó el usuario, o null si ese torneo no tiene (la Copa de Clubes y las ligas de Europa). */
export const categoriaDelTorneoJugado = (fila) => (POR_TIPO[fila.tipo] ?? sinElTorneo)(fila) ?? null;
