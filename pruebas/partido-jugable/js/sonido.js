// Los sonidos del cuaderno: grabaciones reales, las que Román eligió en `pruebas/sonidos-del-partido/`. Lo que falta elegir no suena. Arrancan con el primer toque, porque antes el navegador no deja.

import * as caja from '../../sonidos-del-partido/js/sonidos.js';

const USA = ['pelota', 'lapiz', 'fondo', 'gano', 'pierdo', 'corazon', 'hoja', 'papel']; let arrancado = false; let prendido = true;
const avisar = (error) => console.warn('No se pudo oír:', error.message); // el partido se juega igual

export function arrancar() { caja.arrancar(); arrancado = true; for (const g of USA) if (caja.elegida(g)) caja.cargar(g, caja.elegida(g)).catch(avisar); }
export const prender = (si) => { prendido = si; };
const suena = async (grupo, como) => { const clave = caja.elegida(grupo); return arrancado && prendido && clave ? caja.tocar(grupo, clave, como).catch(avisar) : null; };

export const enLaPaleta = (fuerza = 0.5) => suena('pelota', { tipo: 'paleta', fuerza });
/** @param {number} dura segundos @param {number} fuerza de 0 a 1: con cuánta fuerza raya */
export const lapiz = (dura, fuerza = 0.5) => suena('lapiz', { dura, fuerza: 0.6 + 0.7 * fuerza });
export const gente = (contenta) => suena(contenta ? 'gano' : 'pierdo', { fuerza: 0.9 });
export const hoja = () => suena('hoja');
export const papel = () => suena('papel');

/** Lo que se oye de fondo según lo que aprieta el punto: la gente que se va callando y el corazón, cada vez más fuerte y más seguido. */
const FONDO = [{ gente: 0.6 }, { gente: 0.3, corazon: 0.4, cada: 1350 }, { gente: 0.1, corazon: 0.65, cada: 1000 }, { gente: 0, corazon: 0.9, cada: 720 }];
let murmullo = null; let corazon = null; let sonando = null;
/** @param {number|null} tension la de momentos.js, o null para que no se oiga nada */
export async function fondo(tension) {
  if (tension === sonando) return; sonando = tension; const como = FONDO[tension] ?? { gente: 0 };
  clearInterval(corazon); if (como.cada) { const latir = () => suena('corazon', { fuerza: como.corazon }); latir(); corazon = setInterval(latir, como.cada); }
  murmullo ??= suena('fondo', { repite: true, fuerza: 0 }); const m = await murmullo; if (!m) murmullo = null; else if (tension === sonando) m.volumen(prendido ? como.gente : 0);
}
