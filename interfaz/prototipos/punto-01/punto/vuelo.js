// El vuelo de la pelota: tramos con gravedad. El top cae antes; el corte flota. Funciones puras, sin nada de la pantalla.
import { MESA, PELOTA } from '../escena/medidas.js';

const EN_LA_MESA = MESA.alto + PELOTA;
const SOBRE_LA_RED = MESA.alto + MESA.red + PELOTA + 0.03;
/** Cuánto tira hacia abajo cada efecto, y cuánta velocidad conserva al picar. */
export const EFECTOS = { top: { caida: 23, pique: 0.86, giro: 42 }, corte: { caida: 13, pique: 0.6, giro: 30 }, plano: { caida: 17, pique: 0.8, giro: 9 } };

const largoDe = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);

/** Un tramo de `desde` a `hasta`. Si cruza la red, tarda lo que haga falta para pasarla. */
export function tramo(desde, hasta, inicio, velocidad, efecto, detalles = {}) {
  const { caida, giro } = EFECTOS[efecto];
  let dura = detalles.dura ?? largoDe(desde, hasta) / velocidad;
  if (desde.y * hasta.y < 0 && !detalles.enLaRed) {
    const k = desde.y / (desde.y - hasta.y);
    const falta = SOBRE_LA_RED - (desde.z + (hasta.z - desde.z) * k);
    dura = Math.max(dura, Math.sqrt(Math.max(0, falta) / (0.5 * caida * k * (1 - k))));
  }
  return { desde, hasta, inicio, dura, fin: inicio + dura, caida: detalles.caida ?? caida, efecto, giro: detalles.giro ?? giro, sentido: Math.sign(hasta.y - desde.y) || 1, suena: detalles.suena ?? null };
}

export function lugarEn(tramos, t) {
  let i = tramos.findIndex((x) => t < x.fin);
  if (i < 0) i = tramos.length - 1;
  const x = tramos[i];
  const s = Math.min(Math.max(t - x.inicio, 0), x.dura);
  const k = x.dura ? s / x.dura : 1;
  return { x: x.desde.x + (x.hasta.x - x.desde.x) * k, y: x.desde.y + (x.hasta.y - x.desde.y) * k, z: x.desde.z + (x.hasta.z - x.desde.z) * k + 0.5 * x.caida * s * (x.dura - s), tramo: x };
}

const enLaMesa = ({ x, y }) => ({ x, y, z: EN_LA_MESA });
const enElPiso = (x, y) => ({ x, y, z: PELOTA });

/** Los tramos desde que alguien le pega hasta que llega al otro (`sigue`) o hasta que muere el punto (`golpe.final`). */
export function tramosDelGolpe(golpe, desde, sigue, inicio) {
  const lado = golpe.quien === 'usuario' ? 1 : -1;
  const lista = [];
  const sumar = (hasta, velocidad, efecto, detalles) => {
    const ultimo = lista.at(-1);
    lista.push(tramo(ultimo?.hasta ?? desde, hasta, ultimo?.fin ?? inicio, velocidad, efecto, detalles));
  };
  const { velocidad: v, efecto } = golpe;
  if (golpe.final === 'red') {
    const x = desde.x + (golpe.pica.x - desde.x) * 0.5;
    sumar({ x, y: -lado * 0.07, z: MESA.alto + 0.17 }, v, efecto, { enLaRed: true, suena: 'red' });
    sumar(enLaMesa({ x: x * 0.98, y: -lado * 0.2 }), 1, 'plano', { dura: 0.2, caida: 9, giro: 6, suena: 'pique' });
    sumar(enLaMesa({ x: x * 0.96, y: -lado * 0.42 }), 1, 'plano', { dura: 0.24, giro: 5, suena: 'pique' });
    sumar(enLaMesa({ x: x * 0.95, y: -lado * 0.7 }), 1, 'plano', { dura: 0.8, caida: 0, giro: 5 });
    return lista;
  }
  if (golpe.final === 'larga') {
    sumar(enElPiso(golpe.pica.x, lado * 3.1), v, 'plano', { suena: 'piso' });
    sumar(enElPiso(golpe.pica.x * 1.2, lado * 4.3), v * 0.6, 'plano', { suena: 'piso' });
    return lista;
  }
  if (golpe.propio) sumar(enLaMesa(golpe.propio), v, 'plano', { suena: 'pique' });
  sumar(enLaMesa(golpe.pica), v, efecto, { suena: 'pique' });
  const despues = v * EFECTOS[efecto].pique;
  if (golpe.final === 'pasa' || !sigue) { // nadie la toca, o todavía no se decidió quién
    const ultimo = lista.at(-1);
    const rumbo = (ultimo.hasta.x - ultimo.desde.x) / Math.abs(ultimo.hasta.y - ultimo.desde.y);
    const alLlegar = lado * 3.9;
    sumar(enElPiso(golpe.pica.x + rumbo * Math.abs(alLlegar - golpe.pica.y), alLlegar), despues, 'plano', { suena: 'piso' });
    sumar(enElPiso(golpe.pica.x + rumbo * Math.abs(alLlegar - golpe.pica.y) * 1.2, lado * 4.5), despues * 0.5, 'plano', { suena: 'piso' });
  } else sumar(sigue, despues, efecto === 'plano' ? 'top' : efecto);
  return lista;
}
