// Los casos para probar la lata. `archivo` es una carrera ya jugada (las del placard); sin él, es una carrera nueva.

export { NICO } from '../../placard-01/prueba/casos.js';

export const CASOS = [
  { clave: 'justo', nombre: 'Llegando justo', texto: 'Tercer año: entra y sale casi lo mismo.', archivo: 'carrera' },
  { clave: 'nueva', nombre: 'Carrera nueva', texto: 'La lata vacía y la libreta en blanco.' },
  { clave: 'prestamo', nombre: 'Con un préstamo', texto: 'Tu familia te prestó $ 200.000.', archivo: 'carrera', mensajes: [{ tipo: 'prestamo', origen: 'familia', monto: 200000 }, { tipo: 'jugarSemana' }] },
  { clave: 'rojo', nombre: 'En rojo', texto: 'A los 21, con el saldo en contra.', archivo: 'adulto' },
  { clave: 'ahorro', nombre: 'Buenos ahorros', texto: 'Una lata bien cargada.', archivo: 'pases', saldo: 1100000 },
  { clave: 'rebalsa', nombre: 'La lata rebalsa', texto: 'Más plata de la que entra.', archivo: 'adulto', saldo: 6400000 },
];
