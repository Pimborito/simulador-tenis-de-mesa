// Los casos para probar el recorrido. `archivo` es una carrera ya jugada, parada justo antes de la semana que muestra (ver armar.mjs).

/** El profe arma la semana: así siempre hay entrenamientos. */
const CON_PROFE = [{ tipo: 'repetirPlanDelProfe', activar: true }];
/** Deja un atributo a punto de cambiar de número. */
const casiLlega = (clave) => ({ usuario }) => { usuario.atributos[clave] = Math.floor(usuario.atributos[clave] + 0.5) + 0.493; };

export const CASOS = [
  { clave: 'comun', nombre: 'Una semana común', texto: 'Entrenamientos, escuela y amigos.', archivo: 'comun', mensajes: CON_PROFE },
  { clave: 'numero', nombre: 'Un atributo que cambia de número', texto: 'Recepción y juego corto están a punto de subir.', archivo: 'comun', mensajes: CON_PROFE, preparar(partida) { casiLlega('recepcion')(partida); casiLlega('juegoCorto')(partida); } },
  { clave: 'torneo', nombre: 'Semana con torneo', texto: 'La planilla con los partidos y, al final, un curso para anotarse.', archivo: 'torneo', mensajes: CON_PROFE },
  { clave: 'evento', nombre: 'Evento de vida', texto: 'Al terminar la semana hay que decidir algo.', archivo: 'eventoDeVida', mensajes: CON_PROFE },
  { clave: 'lesion', nombre: 'Una lesión', texto: 'La semana termina con el certificado del médico.', archivo: 'lesion', mensajes: CON_PROFE },
  { clave: 'finDeAnio', nombre: 'Fin de año', texto: 'El resumen del año y, a los 18, a qué te dedicás.', archivo: 'finDeAnio', mensajes: CON_PROFE },
  { clave: 'ofertaClub', nombre: 'Oferta de otro club', texto: 'Una carta con el escudo del club que te quiere.', archivo: 'ofertaClub', mensajes: CON_PROFE },
];
