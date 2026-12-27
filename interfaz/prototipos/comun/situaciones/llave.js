// La llave del panel de pruebas: siete toques seguidos en el título de Ajustes y una clave. Una vez abierto en un equipo, ahí alcanza con un toque, hasta que se apague.
const ACTIVADAS = 'una-vida-de-mesa:pruebas'; const TOQUES = 7; const SEGUIDOS = 900; // milisegundos entre un toque y el otro
const HUELLA = 'dc747c808e24c99465ea5cc7d69a46d8b5f9d46df7df8578cffd94b398553814'; // de la clave, que no se escribe en ningún lado del proyecto

/** La clave se compara sin mayúsculas, acentos ni espacios. */
export async function huellaDe(clave) {
  const limpia = clave.normalize('NFD').replace(/[\u0300-\u036f\s]/g, '').toLowerCase(); const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`una-vida-de-mesa:${limpia}`));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
export const activadas = () => { try { return localStorage.getItem(ACTIVADAS) === HUELLA; } catch { return false; } };
/** Si la clave es la buena, las deja activadas en este equipo. */
export async function activar(clave) { if (await huellaDe(clave) !== HUELLA) return false; try { localStorage.setItem(ACTIVADAS, HUELLA); } catch { /* sin lugar donde guardarlo, hay que ponerla cada vez */ } return true; }
export function apagar() { try { localStorage.removeItem(ACTIVADAS); } catch { /* no estaban guardadas */ } }

/** @param {() => void} abrir */
export function escucharLaLlave(abrir) {
  let toques = 0; let ultimo = 0;
  addEventListener('click', ({ target, timeStamp }) => {
    if (!target.closest('[data-llave]')) { toques = 0; return; }
    toques = timeStamp - ultimo < SEGUIDOS ? toques + 1 : 1; ultimo = timeStamp;
    if (toques >= TOQUES || activadas()) { toques = 0; abrir(); }
  });
}
