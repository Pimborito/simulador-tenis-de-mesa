// Los casos para probar el plan del profe. Cada uno arma una partida nueva y, si hace falta, toca el estado del jugador para llegar a una
// situación que en el juego lleva semanas. Es solo de la prueba: la interfaz del juego nunca hace esto.

const club = (intensidad = 'normal') => ({ tipo: 'club', intensidad });
const hobby = (cual) => ({ tipo: 'hobby', hobby: cual });
const libre = { tipo: 'libre' };
const descanso = { tipo: 'descanso' };
const escuela = { tipo: 'escuela' };

const SEMANA_PROPIA = {
  lunes: { manana: escuela, tarde: club(), noche: { tipo: 'charlaProfe' } },
  martes: { manana: escuela, tarde: hobby('videojuegos'), noche: hobby('redes') },
  miercoles: { manana: escuela, tarde: club('fuerte'), noche: descanso },
  jueves: { manana: escuela, tarde: { tipo: 'fisico', intensidad: 'normal', ejercicios: ['fisicoVelocidad'] }, noche: hobby('series') },
  viernes: { manana: escuela, tarde: club(), noche: { tipo: 'publicar' } },
  sabado: { manana: descanso, tarde: hobby('videojuegos'), noche: libre },
  domingo: { manana: descanso, tarde: hobby('series'), noche: descanso },
};

const conSemanaPropia = (partida) => { partida.usuario.plantilla = structuredClone(SEMANA_PROPIA); };

export const CASOS = [
  { clave: 'propia', nombre: 'Semana propia', texto: 'Tenés tu semana armada y el profe propone otra.', preparar: conSemanaPropia },
  { clave: 'vacia', nombre: 'Carrera nueva', texto: 'Todavía no armaste nada.', preparar: () => {} },
  { clave: 'cansado', nombre: 'Cansado y con estrés', texto: 'Baja la carga y sugiere psicólogo.', preparar(partida) { conSemanaPropia(partida); Object.assign(partida.usuario.estado, { cansancio: 66, estres: 72 }); partida.economia.saldo = 90000; } },
  { clave: 'volviendo', nombre: 'Volviendo de una lesión', texto: 'Sugiere kinesiología y no alcanza la plata.', preparar(partida) { conSemanaPropia(partida); partida.usuario.estado.volviendo = { zona: 'hombro', semanasRestantes: 2 }; partida.economia.saldo = 12000; } },
  { clave: 'aviso', nombre: 'El plan quedó viejo', texto: 'Lo usaste cansado y ya te recuperaste.', preparar(partida, { planDelProfe }) { partida.usuario.estado.cansancio = 66; const plan = planDelProfe(partida); Object.assign(partida.usuario, { plantilla: plan.plantilla, modoDelPlan: plan.modo }); partida.usuario.estado.cansancio = 8; } },
  { clave: 'sinProfe', nombre: 'Club sin profe', texto: 'No hay quien la arme.', preparar(partida) { conSemanaPropia(partida); partida.mundo.clubes.find((c) => c.id === partida.usuario.clubId).profes = []; } },
];
