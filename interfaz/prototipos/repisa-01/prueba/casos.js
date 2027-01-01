// Los casos para probar la repisa: familias armadas a mano sobre partidas ya jugadas o situaciones del motor.

export { NICO } from '../../comun/prueba/nico.js';

/** Hace cuántos años nació, en semanas del mundo. */
const naceHace = (partida, anios) => (partida.mundo.anio - anios) * 52 + partida.mundo.semana - 1;
const hijo = (partida, nombre, sexo, anios, relacion) => ({ nombre, sexo, nacio: naceHace(partida, anios), relacion });
const hogar = (armar) => (partida) => { Object.assign(partida.hogar, armar(partida)); };

const DE_NOVIOS = hogar(() => ({ pareja: { nombre: 'Marina', sexo: 'f', relacion: 82, conviven: false }, hijos: [] }));
const EN_CAMINO = hogar((p) => ({ pareja: { nombre: 'Marina', sexo: 'f', relacion: 68, conviven: true }, hijos: [hijo(p, 'Lola', 'f', 3, 80)], embarazo: { llega: p.mundo.anio * 52 + p.mundo.semana + 18 } }));
export const TRES = (partida) => {
  hogar((p) => ({ pareja: { nombre: 'Marina', sexo: 'f', relacion: 24, conviven: true }, hijos: [hijo(p, 'Santiago', 'm', 16, 44), hijo(p, 'Lola', 'f', 9, 63), hijo(p, 'Bruno', 'm', 4, 91)] }))(partida);
  partida.usuario.bienes = { vivienda: 'departamento', arreglo: { toca: 0, pendiente: true } }; partida.economia.saldo = Math.max(partida.economia.saldo, 20000000);
};

export const CASOS = [
  { clave: 'novios', etapa: 'jugador', nombre: 'De novios', texto: 'Solo la pareja.', archivo: 'adulto', preparar: DE_NOVIOS },
  { clave: 'camino', etapa: 'jugador', nombre: 'Un hijo en camino', texto: 'Conviven, con una hija de 3 y otro por llegar.', archivo: 'adulto', preparar: EN_CAMINO },
  { clave: 'tres', etapa: 'jugador', nombre: 'Tres hijos', texto: 'La pareja en crisis, falta lugar y hay un arreglo.', archivo: 'adulto', preparar: TRES },
  { clave: 'nadie', etapa: 'jugador', nombre: 'Sin familia', texto: 'Todavía no hay fotos.', archivo: 'adulto' },
  { clave: 'entrenador', etapa: 'entrenador', nombre: 'De entrenador', texto: 'Tres hijos, para darles tiempo con una acción.', situacion: 'principal', preparar: TRES },
  { clave: 'entrenadorCamino', etapa: 'entrenador', nombre: 'De entrenador, esperando', texto: 'Con una hija y otro en camino.', situacion: 'principal', preparar: EN_CAMINO },
];
