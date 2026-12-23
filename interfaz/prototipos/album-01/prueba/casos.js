// Los casos para probar el álbum. `archivo` es una carrera ya jugada (ver armar.mjs y, las del placard, su propio armar.mjs); sin él, es una carrera nueva.
// Estas carreras son de antes de que se guardara el álbum, así que lo ganado llega pegado: `sinPegar` lo pone en el sobre.

/** @param {string[]} [ids] sin decir cuáles, todas */
const sinPegar = (ids) => ({ metas, logros }) => { for (const x of [...metas.cumplidas, ...logros]) if (!ids || ids.includes(x.id)) x.album = 'sobre'; };
const DEL_PLACARD = '../../../placard-01/prueba/partidas/';

export const CASOS = [
  { clave: 'sobre', nombre: 'Con un sobre para abrir', texto: 'A los 21, con cinco figuritas ganadas: dos sin pegar.', archivo: `${DEL_PLACARD}adulto`, preparar: sinPegar(['campeonNacional', 'unaVidaConHistorias']) },
  { clave: 'nueva', nombre: 'Carrera nueva', texto: 'El álbum vacío.' },
  { clave: 'cumple', nombre: 'Última semana del año', texto: 'Una promesa del club. Al avanzar la semana llega un sobre.', archivo: 'cumple' },
  { clave: 'estrella', nombre: 'Una estrella', texto: 'Recién retirado, con muchos títulos y dos clubes. Todas las figuritas en el sobre.', archivo: 'estrella', preparar: sinPegar() },
  { clave: 'profe', nombre: 'Entrenador', texto: 'El mismo, con cinco años de entrenador.', archivo: 'profe' },
];
