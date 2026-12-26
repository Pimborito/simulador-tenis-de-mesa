// Los casos para probar el placard. `archivo` es una carrera ya jugada (ver armar.mjs); sin él, es una carrera nueva.

export const NICO = { semilla: 3, zona: 'berazategui', estilo: 'atacante', arranque: 'deAdolescente', nombre: 'Nico', familia: 'media', sexo: 'm' };

/** Pasa a Nico a otro club, sin las vueltas del libro de pases. */
const mudarA = (clubId) => ({ usuario }) => { usuario.clubId = clubId; };
/** Un club que no estaba al empezar el mundo: no tiene diseño propio. */
function mudarAUnoNuevo({ mundo, usuario }) {
  mundo.clubes.push({ ...mundo.clubes.find((c) => c.id === usuario.clubId), id: 'club-de-prueba', nombre: 'Saque y Remate' });
  usuario.clubId = 'club-de-prueba';
}

/** Le pone un estudio, un trabajo y, si hace falta, un título. */
const conVida = (vida, titulos = [], familia = null) => ({ usuario }) => { usuario.vida = vida; if (familia) usuario.familia = familia; usuario.formacion = { ...usuario.formacion, titulos }; };

export const CASOS = [
  { clave: 'carrera', nombre: 'Tercer año', texto: 'Una carrera en marcha, con profe y federado.', archivo: 'carrera' },
  { clave: 'nueva', nombre: 'Carrera nueva', texto: 'Recién empezás: todavía sin federarte.' },
  { clave: 'lesionado', nombre: 'Lesionado', texto: 'Con una lesión y semanas de parate.', archivo: 'lesionado' },
  { clave: 'volviendo', nombre: 'Volviendo de una lesión', texto: 'Ya entrena, pero con cuidado.', archivo: 'volviendo' },
  { clave: 'pases', nombre: 'Libro de pases abierto', texto: 'Podés pedir el pase a otro club.', archivo: 'pases' },
  { clave: 'entreLosMejores', nombre: 'Entre los mejores del club', texto: 'Se ganó el lugar en el grupo de los 8 y viene entrenando muy bien.', archivo: 'pases', preparar: ({ usuario }) => { for (const a of Object.keys(usuario.atributos)) usuario.atributos[a] = Math.min(99, usuario.atributos[a] + 18); usuario.grupoDeCompetencia = usuario.clubId; usuario.calidadDeEntrenamiento = 1.35; } },
  { clave: 'flojo', nombre: 'Entrenando flojo', texto: 'El club le queda chico: el entrenamiento está por debajo de lo que necesita.', archivo: 'carrera', preparar: ({ usuario }) => { usuario.calidadDeEntrenamiento = 0.95; } },
  { clave: 'adulto', nombre: 'A los 21', texto: 'Varios años de carrera y plata ahorrada.', archivo: 'adulto', saldo: 1200000 },
  { clave: 'estudia', nombre: 'Estudiando', texto: 'A los 21, a mitad de Kinesiología y sin trabajar. Su familia le baja el aporte si deja la carrera.', archivo: 'adulto', preparar: conVida({ estudio: 'completo', trabajo: 'nada', carrera: 'kinesiologia', avances: { kinesiologia: 640, administracion: 120 } }, [], 'pudiente') },
  { clave: 'recibido', nombre: 'Recibido y trabajando', texto: 'Con el título de Educación Física y trabajo completo.', archivo: 'adulto', preparar: conVida({ estudio: 'nada', trabajo: 'completo', carrera: null, avances: { educacionFisica: 1500 } }, ['educacionFisica']) },
  { clave: 'conPlata', nombre: 'Para contratar un equipo', texto: 'Le alcanza para dos de los tres equipos personales.', archivo: 'adulto', saldo: 6000000 },
  { clave: 'conEquipo', nombre: 'Con equipo personal', texto: 'Entrena con su entrenador y su sparring hace un año.', archivo: 'adulto', saldo: 9000000, preparar: ({ usuario, mundo }) => { usuario.equipoPersonal = { nivel: 'enFormacion', desde: { anio: mundo.anio - 1, semana: 20 } }; usuario.techoGanado = 0.006; } },
  { clave: 'inactivo', nombre: 'Años sin jugar', texto: 'Puede pedir la recategorización.', archivo: 'adulto', preparar: ({ usuario }) => { usuario.federacion.inactivo = true; usuario.federacion.fechasSinJugar = 36; } },
  { clave: 'pocoInactivo', nombre: 'Dos años sin jugar', texto: 'Todavía no puede pedir la recategorización.', archivo: 'adulto', preparar: ({ usuario }) => { usuario.federacion.inactivo = true; usuario.federacion.fechasSinJugar = 14; } },
  { clave: 'otroClub', nombre: 'En otro club', texto: 'Juega en Espiral: cambian la camiseta, el bolso y el carnet.', archivo: 'carrera', preparar: mudarA('spin') },
  { clave: 'europa', nombre: 'Viviendo en Europa', texto: 'Con contrato en Portugal y plata para volverse antes.', archivo: 'europa', saldo: 4000000 },
  { clave: 'europaSinPlata', nombre: 'En Europa, sin plata', texto: 'No le alcanza para el pasaje de vuelta.', archivo: 'europa' },
  { clave: 'clubNuevo', nombre: 'En un club nuevo', texto: 'Un club que nació en la partida: camiseta lisa y escudo con iniciales.', archivo: 'carrera', preparar: mudarAUnoNuevo },
];
