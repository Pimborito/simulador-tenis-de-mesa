// Los casos para probar el placard. `archivo` es una carrera ya jugada (ver armar.mjs); sin él, es una carrera nueva.

export const NICO = { semilla: 3, zona: 'berazategui', estilo: 'atacante', arranque: 'deAdolescente', nombre: 'Nico', familia: 'media', sexo: 'm' };

export const CASOS = [
  { clave: 'carrera', nombre: 'Tercer año', texto: 'Una carrera en marcha, con profe y federado.', archivo: 'carrera' },
  { clave: 'nueva', nombre: 'Carrera nueva', texto: 'Recién empezás: todavía sin federarte.' },
  { clave: 'lesionado', nombre: 'Lesionado', texto: 'Con una lesión y semanas de parate.', archivo: 'lesionado' },
  { clave: 'volviendo', nombre: 'Volviendo de una lesión', texto: 'Ya entrena, pero con cuidado.', archivo: 'volviendo' },
  { clave: 'pases', nombre: 'Libro de pases abierto', texto: 'Podés pedir el pase a otro club.', archivo: 'pases' },
  { clave: 'adulto', nombre: 'A los 21', texto: 'Varios años de carrera y plata ahorrada.', archivo: 'adulto', saldo: 1200000 },
];
