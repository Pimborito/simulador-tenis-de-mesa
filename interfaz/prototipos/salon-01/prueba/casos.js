// Los casos para probar el salón: el club recién abierto, a medio hacer y completo.

export { NICO } from '../../comun/prueba/nico.js';

export const CASOS = [
  { clave: 'vacio', nombre: 'Recién abierto', texto: 'Las mesas y nada más.' },
  { clave: 'aMedias', nombre: 'A medio hacer', texto: 'Algunas mejoras, una obra y mesas gastadas.', mesas: 10, deTorneo: 2, socios: 30, condicion: 0.5, mejoras: ['vestuario', 'cantina', 'salaDeVideo'], obra: { id: 'gimnasio', semanas: 6, quedan: 4 } },
  { clave: 'completo', nombre: 'Completo', texto: 'Todo puesto, 16 mesas y alto rendimiento.', mesas: 16, deTorneo: 4, socios: 80, condicion: 1, centro: true, mejoras: ['vestuario', 'cantina', 'salaDeVideo', 'salaDeVisitantes', 'salaDeKinesiologia', 'gimnasio', 'lanzabolas', 'pisoYLuces', 'estacionamiento'] },
];
