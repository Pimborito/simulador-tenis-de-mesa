// Cómo sale un club en cualquier parte de la API (v0.107.0): con su id, su nombre y su identidad, para que la interfaz pueda dibujar siempre su escudo y su camiseta.
// `identidad` es null en los del catálogo (se dibujan por su id). Ver engine/club/identidad.js.

const buscar = ({ mundo }, id) => (id ? mundo.clubes.find((c) => c.id === id) ?? null : null);

/** El club como objeto: `{ id, nombre, identidad }`, o null si no hay o ya se borró del mundo. */
export function clubVisto(partida, id) {
  const club = buscar(partida, id);
  return club && { id: club.id, nombre: club.nombre, identidad: club.identidad ?? null };
}

/** El club al lado de otra cosa: `{ club, clubId, identidadDelClub }`, con el nombre en `club` (o `sinClub` si no tiene). */
export function delClub(partida, id, sinClub = null) {
  const club = buscar(partida, id);
  return { club: club?.nombre ?? sinClub, clubId: club?.id ?? null, identidadDelClub: club?.identidad ?? null };
}
