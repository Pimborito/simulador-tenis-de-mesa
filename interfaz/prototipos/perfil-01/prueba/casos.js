// Los casos para probar el perfil. `archivo` es una carrera ya jugada; sin él, es una carrera nueva.

export { NICO } from '../../comun/prueba/nico.js';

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
  { clave: 'lesionadoDiestro', nombre: 'Lesionado y diestro', texto: 'La zona que duele cae en el brazo de la paleta.', archivo: 'lesionado', preparar: ({ usuario }) => { usuario.mano = 'diestra'; } },
  { clave: 'zurdaDePeloLargo', nombre: 'Zurda, de pelo largo', texto: 'Con trenzas y la paleta en la izquierda.', archivo: 'carrera', preparar: ({ usuario }) => { Object.assign(usuario, { mano: 'zurda', sexo: 'f', aspecto: { ...usuario.aspecto, pelo: 'trenzas' } }); } },
  { clave: 'nombreLargo', nombre: 'Con un nombre largo', texto: 'El nombre más largo que se puede escribir.', archivo: 'carrera', preparar: ({ usuario }) => { usuario.nombre = 'Maximiliano Etchegoyen'; } },
  { clave: 'dosRenglones', nombre: 'Nombre en dos renglones', texto: 'La medalla no tapa ningún dato.', archivo: 'carrera', preparar: ({ usuario }) => { usuario.nombre = 'Dana Prueba'; } },
  { clave: 'volviendo', nombre: 'Volviendo de una lesión', texto: 'Ya entrena, pero con cuidado.', archivo: 'volviendo' },
  { clave: 'adulto', nombre: 'A los 21', texto: 'Varios años de carrera y plata ahorrada.', archivo: 'adulto', saldo: 1200000 },
  { clave: 'estudia', nombre: 'Estudiando', texto: 'A los 21, a mitad de Kinesiología y sin trabajar. Su familia le baja el aporte si deja la carrera.', archivo: 'adulto', preparar: conVida({ estudio: 'completo', trabajo: 'nada', carrera: 'kinesiologia', avances: { kinesiologia: 640, administracion: 120 } }, [], 'pudiente') },
  { clave: 'recibido', nombre: 'Recibido y trabajando', texto: 'Con el título de Educación Física y trabajo completo.', archivo: 'adulto', preparar: conVida({ estudio: 'nada', trabajo: 'completo', carrera: null, avances: { educacionFisica: 1500 } }, ['educacionFisica']) },
  { clave: 'inactivo', nombre: 'Años sin jugar', texto: 'Puede pedir la recategorización.', archivo: 'adulto', preparar: ({ usuario }) => { usuario.federacion.inactivo = true; usuario.federacion.fechasSinJugar = 36; } },
  { clave: 'pocoInactivo', nombre: 'Dos años sin jugar', texto: 'Todavía no puede pedir la recategorización.', archivo: 'adulto', preparar: ({ usuario }) => { usuario.federacion.inactivo = true; usuario.federacion.fechasSinJugar = 14; } },
  { clave: 'otroClub', nombre: 'En otro club', texto: 'Juega en Espiral: cambian la remera y el carnet.', archivo: 'carrera', preparar: mudarA('spin') },
  { clave: 'europa', nombre: 'Viviendo en Europa', texto: 'Con contrato en Portugal y plata para volverse antes.', archivo: 'europa', saldo: 4000000 },
  { clave: 'clubNuevo', nombre: 'En un club nuevo', texto: 'Un club que nació en la partida: escudo con iniciales.', archivo: 'carrera', preparar: mudarAUnoNuevo },
];
