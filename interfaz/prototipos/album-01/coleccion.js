// Qué figuritas ya se pegaron. La API dice qué metas se cumplieron, pero no cuáles se abrieron y pegaron (pedido al motor del 23/12/2026): mientras tanto se recuerda acá.
// Una figurita ganada llega en un sobre cerrado, al romperlo queda suelta, y recién después se pega.

const enSobre = new Set(); const sueltas = new Set(); const pegadas = new Set();

/** Al abrir una partida: todo lo ganado ya está pegado, salvo `sinPegar`. */
export function empezar(ganadas, sinPegar = []) {
  for (const conjunto of [enSobre, sueltas, pegadas]) conjunto.clear();
  for (const id of ganadas) (sinPegar.includes(id) ? enSobre : pegadas).add(id);
}
/** Lo que se ganó desde la última vez llega en el sobre. */
export function sumar(ganadas) { for (const id of ganadas) if (!pegadas.has(id) && !sueltas.has(id)) enSobre.add(id); }
export function romperElSobre() { for (const id of enSobre) sueltas.add(id); enSobre.clear(); }
export function pegar(ids) { for (const id of ids) if (sueltas.delete(id)) pegadas.add(id); }

/** @returns {'pegada' | 'suelta' | 'sobre' | 'falta'} */
export const lugarDe = (id) => (pegadas.has(id) ? 'pegada' : sueltas.has(id) ? 'suelta' : enSobre.has(id) ? 'sobre' : 'falta');
export const porAbrir = () => [...enSobre];
export const porPegar = () => [...sueltas];
export const cuantasPegadas = () => pegadas.size;
