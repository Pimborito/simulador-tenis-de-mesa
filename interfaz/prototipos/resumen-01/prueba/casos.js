// Los casos para probar el resumen: quien deja de jugar con poco y con mucho para contar.
const LAS_DE_TODOS = '../../../comun/prueba/partidas/';
const retirarse = { tipo: 'accion', id: 'retirarse' };

export const CASOS = [
  { clave: 'comun', nombre: 'Una carrera corta', texto: 'Se retira a los 21, en cuarta división.', archivo: `${LAS_DE_TODOS}adulto`, mensajes: [retirarse] },
  { clave: 'estrella', nombre: 'Una estrella', texto: 'Muchos años, muchos títulos y medallas.', archivo: '../../../album-01/prueba/partidas/estrella' },
  { clave: 'corta', nombre: 'Casi sin títulos', texto: 'Dejó enseguida.', archivo: `${LAS_DE_TODOS}lesionado`, mensajes: [retirarse] },
];
