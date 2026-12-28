// Los casos para probar Mi club. `archivo` es una carrera ya jugada; sin él, es una carrera nueva.

export { NICO } from '../../comun/prueba/nico.js';

/** Pasa a Nico a otro club, sin las vueltas del libro de pases. */
const mudarA = (clubId) => ({ usuario }) => { usuario.clubId = clubId; };
/** Un club que no estaba al empezar el mundo: no tiene diseño propio. */
function mudarAUnoNuevo({ mundo, usuario }) {
  mundo.clubes.push({ ...mundo.clubes.find((c) => c.id === usuario.clubId), id: 'club-de-prueba', nombre: 'Saque y Remate' });
  usuario.clubId = 'club-de-prueba';
}

export const CASOS = [
  { clave: 'carrera', nombre: 'Tercer año', texto: 'Una carrera en marcha, con profe y federado.', archivo: 'carrera' },
  { clave: 'nueva', nombre: 'Carrera nueva', texto: 'Recién empezás: todavía sin federarte.' },
  { clave: 'pases', nombre: 'Libro de pases abierto', texto: 'Podés pedir el pase a otro club.', archivo: 'pases' },
  { clave: 'paseConPedido', nombre: 'Pase con la semana decidida', texto: 'Ya puso una clase y le pidió un ejercicio al profe: al cambiar de club se pierden.', archivo: 'pases', mensajes: [{ tipo: 'poner', dia: 'domingo', franja: 'manana', actividad: { tipo: 'clase', ejercicios: ['multibolaReves'] } }, { tipo: 'pedirEjercicio', ejercicio: 'multibolaReves' }] },
  { clave: 'entreLosMejores', nombre: 'Entre los mejores del club', texto: 'Se ganó el lugar en el grupo de los 8 y viene entrenando muy bien.', archivo: 'pases', preparar: ({ usuario }) => { for (const a of Object.keys(usuario.atributos)) usuario.atributos[a] = Math.min(99, usuario.atributos[a] + 18); usuario.grupoDeCompetencia = usuario.clubId; usuario.calidadDeEntrenamiento = 1.35; } },
  { clave: 'flojo', nombre: 'Entrenando flojo', texto: 'El club le queda chico: el entrenamiento está por debajo de lo que necesita.', archivo: 'carrera', preparar: ({ usuario }) => { usuario.calidadDeEntrenamiento = 0.95; } },
  { clave: 'adulto', nombre: 'A los 21', texto: 'Varios años de carrera y plata ahorrada.', archivo: 'adulto', saldo: 1200000 },
  { clave: 'conPlata', nombre: 'Para contratar un equipo', texto: 'Le alcanza para dos de los tres equipos personales.', archivo: 'adulto', saldo: 6000000 },
  { clave: 'conEquipo', nombre: 'Con equipo personal', texto: 'Entrena con su entrenador y su sparring hace un año.', archivo: 'adulto', saldo: 9000000, preparar: ({ usuario, mundo }) => { usuario.equipoPersonal = { nivel: 'enFormacion', desde: { anio: mundo.anio - 1, semana: 20 } }; usuario.techoGanado = 0.006; } },
  { clave: 'otroClub', nombre: 'En otro club', texto: 'Juega en Espiral: cambian la camiseta y el escudo.', archivo: 'carrera', preparar: mudarA('spin') },
  { clave: 'otroProfe', nombre: 'Con otro profe', texto: 'Juega en Faro, con un profe de 33 y barba.', archivo: 'carrera', preparar: mudarA('bar-nte') },
  { clave: 'europa', nombre: 'Viviendo en Europa', texto: 'Con contrato en Portugal y plata para volverse antes.', archivo: 'europa', saldo: 4000000 },
  { clave: 'europaSinPlata', nombre: 'En Europa, sin plata', texto: 'No le alcanza para el pasaje de vuelta.', archivo: 'europa' },
  { clave: 'clubNuevo', nombre: 'En un club nuevo', texto: 'Un club que nació en la partida: camiseta lisa y escudo con iniciales.', archivo: 'carrera', preparar: mudarAUnoNuevo },
];
