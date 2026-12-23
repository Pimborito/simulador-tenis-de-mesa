// El álbum de figuritas (v0.101.0): cada meta y cada logro que se cumple llega en un sobre cerrado; al romperlo queda suelta y recién después se pega.
// Se guarda en la misma meta o logro de la partida: `album: 'sobre'` o `'suelta'`; sin ese campo ya está pegada (también lo ganado antes de la v0.101.0).
// Es solo del álbum: que esté pegada o no, no cambia nada del juego. Las de los logros siguen al renacer; las de las metas empiezan de nuevo.

const deLaPartida = (partida) => [...partida.metas.cumplidas, ...partida.logros];

/** @returns {'pegada' | 'suelta' | 'sobre' | 'falta'} dónde está la figurita de una meta o un logro (null o undefined si todavía no se cumplió) */
export const lugarEnElAlbum = (cumplida) => (cumplida ? cumplida.album ?? 'pegada' : 'falta');

/** Rompe el sobre: las que venían adentro quedan sueltas. @returns {{ ok: boolean, motivo?: string, figuritas?: string[] }} */
export function romperElSobre(partida) {
  const nuevas = deLaPartida(partida).filter((x) => x.album === 'sobre');
  if (!nuevas.length) return { ok: false, motivo: 'No tenés ningún sobre para abrir' };
  for (const x of nuevas) x.album = 'suelta';
  return { ok: true, figuritas: nuevas.map((x) => x.id) };
}

/** Pega las figuritas sueltas que se piden o, sin decir cuáles, todas. @returns {{ ok: boolean, motivo?: string, figuritas?: string[] }} */
export function pegarFiguritas(partida, ids = null) {
  const sueltas = deLaPartida(partida).filter((x) => x.album === 'suelta');
  const pedidas = ids ? sueltas.filter((x) => ids.includes(x.id)) : sueltas;
  if (!pedidas.length || (ids && ids.some((id) => !pedidas.some((x) => x.id === id)))) return { ok: false, motivo: ids ? 'Alguna de esas figuritas no está suelta' : 'No tenés figuritas sueltas para pegar' };
  for (const x of pedidas) delete x.album;
  return { ok: true, figuritas: pedidas.map((x) => x.id) };
}
