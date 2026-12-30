// A qué velocidad se ven los puntos que se juegan solos. Los del usuario van siempre en `normal`.

export const RITMOS = {
  rapido: { nombre: 'Rápido', vuelo: 0.26, entre: 0, arranque: 60, cierre: 420 },
  normal: { nombre: 'Normal', vuelo: 1, entre: 120, arranque: 350, cierre: 1350 },
  lento: { nombre: 'Lento', vuelo: 2, entre: 650, arranque: 500, cierre: 2100, nombra: true }, // además dice cada golpe
};
const DONDE = 'una-vida-de-mesa:ritmo-del-partido';

/** La velocidad elegida: queda para el próximo partido, si el navegador deja guardarla. */
export function crearRitmo() {
  let clave = 'rapido'; try { clave = RITMOS[localStorage.getItem(DONDE)] ? localStorage.getItem(DONDE) : clave; } catch { /* sin guardado arranca rápido */ }
  return {
    get clave() { return clave; },
    get actual() { return RITMOS[clave]; },
    poner(nueva) { clave = nueva; try { localStorage.setItem(DONDE, nueva); } catch { /* vale igual para este partido */ } },
  };
}
