// Los casos para probar la lata. `archivo` es una carrera ya jugada (las del placard); sin él, es una carrera nueva.

export { NICO } from '../../placard-01/prueba/casos.js';

export const CASOS = [
  { clave: 'justo', nombre: 'Llegando justo', texto: 'Tercer año: entra y sale casi lo mismo.', archivo: 'carrera' },
  { clave: 'nueva', nombre: 'Carrera nueva', texto: 'La lata vacía y la libreta en blanco.' },
  { clave: 'prestamo', nombre: 'Con un préstamo', texto: 'Tu familia te prestó $ 200.000.', archivo: 'carrera', mensajes: [{ tipo: 'prestamo', origen: 'familia', monto: 200000 }, { tipo: 'jugarSemana' }] },
  { clave: 'rojo', nombre: 'En rojo', texto: 'A los 21, con el saldo en contra.', archivo: 'adulto' },
  { clave: 'ahorro', nombre: 'Buenos ahorros', texto: 'Una lata bien cargada.', archivo: 'pases', saldo: 1100000 },
  { clave: 'rebalsa', nombre: 'La lata rebalsa', texto: 'Más plata de la que entra.', archivo: 'adulto', saldo: 6400000 },
  { clave: 'comprar', nombre: 'Para comprarse el auto', texto: 'Le alcanza para el auto, pero no para la casa.', archivo: 'adulto', saldo: 41000000 },
  { clave: 'viajando', nombre: 'Viajó mucho', texto: 'El año pasado gastó en viajes: el auto le ahorra más de lo que gasta.', archivo: 'adulto', saldo: 41000000, preparar: ({ economia }) => { economia.anios.at(-1).gastos.viajes = 5200000; } },
  { clave: 'conDepartamento', nombre: 'Con departamento propio', texto: 'Lo puede entregar para comprarse la casa.', archivo: 'adulto', saldo: 98000000, preparar: ({ usuario }) => { usuario.bienes = { vivienda: 'departamento' }; } },
];
