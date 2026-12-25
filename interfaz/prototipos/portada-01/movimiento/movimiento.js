// Lo que se mueve en la pantalla principal. Cada mesa tiene lo suyo; la profundidad es de las tres. Con "reducir movimiento" queda todo quieto.
import * as club from './club.js';
import * as comedor from './comedor.js';
import { lienzo } from './pelota.js';
import { profundidad } from './profundidad.js';
import * as torneo from './torneo.js';

const MESAS = { comedor, club, torneo };

/** Pone en marcha la mesa hasta que se deja la pantalla (`senal`). @returns {() => void} lo que hay que llamar cuando cambia el tamaño de la pantalla */
export function mover(escena, mesa, senal) {
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, tablero = lienzo(escena.querySelector('.pelotas'), escena), ambiente = escena.querySelector('.ambiente');
  if (!quieto) profundidad(escena, senal);
  const acomodar = MESAS[mesa].armar({ escena, ambiente, tablero, quieto, senal });
  return () => { tablero.ajustar(MESAS[mesa].zona?.()); acomodar?.(); };
}

export const alAzar = (desde, hasta) => desde + Math.random() * (hasta - desde);
/** Repite `hacer` cada tantos segundos, al azar entre los dos, salvo con la página tapada, hasta que se deja la pantalla. */
export function cadaTanto(desde, hasta, hacer, senal) { setTimeout(() => { if (senal.aborted) return; if (!document.hidden) hacer(); cadaTanto(desde, hasta, hacer, senal); }, alAzar(desde, hasta) * 1000); }
