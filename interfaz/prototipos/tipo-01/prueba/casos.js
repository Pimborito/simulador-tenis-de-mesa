// Los casos: quien deja de jugar y le toca elegir qué tipo de entrenador ser.
const LAS_DE_TODOS = '../../../comun/prueba/partidas/';
const retirarse = { tipo: 'accion', id: 'retirarse' };

export const CASOS = [
  { clave: 'comun', nombre: 'Una carrera corta', texto: 'Se retira a los 21.', archivo: `${LAS_DE_TODOS}adulto`, mensajes: [retirarse] },
  { clave: 'estrella', nombre: 'Una estrella', texto: 'Muchos años, muchos títulos y medallas.', archivo: '../../../album-01/prueba/partidas/estrella', mensajes: [retirarse] },
  { clave: 'entrenadora', nombre: 'Una entrenadora', texto: 'Los nombres, en femenino.', archivo: `${LAS_DE_TODOS}adulto`, preparar: ({ usuario }) => { usuario.sexo = 'f'; }, mensajes: [retirarse] },
];
