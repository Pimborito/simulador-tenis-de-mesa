// Carga los sonidos y los hace sonar. Cada opción es un archivo con varios pedazos; se toca uno al azar y con el tono apenas corrido, para que no suene siempre igual. Lo usan esta página y el cuaderno.

import { GRUPOS } from './indice.js';

const DONDE = new URL('../sonidos/', import.meta.url); let audio = null; let salida = null; const cargados = new Map(); const ultimo = new Map();

/** Hay que llamarla desde un toque: antes el navegador no deja. */
export function arrancar() {
  if (audio) { audio.resume(); return; }
  audio = new AudioContext(); salida = audio.createDynamicsCompressor(); salida.threshold.value = -10; salida.connect(audio.destination);
}

/** La opción de un grupo ya elegido, o null si todavía falta elegir. */
export const elegida = (grupo) => (GRUPOS[grupo].opciones.length === 1 ? GRUPOS[grupo].opciones[0].clave : null);
const opcionDe = (grupo, clave) => GRUPOS[grupo].opciones.find((o) => o.clave === clave);
export function cargar(grupo, clave) {
  const { archivo } = opcionDe(grupo, clave);
  if (!cargados.has(archivo)) cargados.set(archivo, fetch(new URL(archivo, DONDE)).then((r) => { if (!r.ok) throw new Error(archivo); return r.arrayBuffer(); }).then((b) => audio.decodeAudioData(b)));
  return cargados.get(archivo);
}

/**
 * Toca un pedazo de una opción.
 * @param {{ tipo?: string, dura?: number, fuerza?: number, repite?: boolean }} op `tipo`: `mesa` o `paleta` en la pelota; `dura`: para el lápiz, lo que tarda el trazo; `repite`: el fondo, que no termina
 * @returns {Promise<{ parar: () => void, volumen: (cuanto: number) => void, dura: number }>}
 */
export async function tocar(grupo, clave, { tipo = 'todo', dura = null, fuerza = 1, repite = false } = {}) {
  const b = await cargar(grupo, clave); const lista = opcionDe(grupo, clave).pedazos[tipo]; const cuento = `${grupo}${clave}${tipo}`;
  let cual = Math.floor(Math.random() * lista.length); if (cual === ultimo.get(cuento)) cual = (cual + 1) % lista.length; ultimo.set(cuento, cual);
  const [desde, largo] = lista[cual]; const f = audio.createBufferSource(); const v = audio.createGain(); const t = audio.currentTime; f.buffer = b; f.connect(v).connect(salida); v.gain.setValueAtTime(fuerza, t);
  const volumen = (cuanto) => { v.gain.setTargetAtTime(cuanto, audio.currentTime, 0.5); }; const parar = () => { v.gain.cancelScheduledValues(audio.currentTime); v.gain.setTargetAtTime(0, audio.currentTime, 0.05); f.stop(audio.currentTime + 0.4); };
  if (repite) { Object.assign(f, { loop: true, loopStart: desde, loopEnd: desde + largo }); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(fuerza, t + 0.6); f.start(t, desde); return { dura: Infinity, parar, volumen }; }
  f.playbackRate.value = ['pelota', 'lapiz'].includes(grupo) ? 0.96 + Math.random() * 0.08 : 1; let suena = largo / f.playbackRate.value;
  if (dura) { if (dura > suena) { f.playbackRate.value *= Math.max(0.6, suena / dura); suena = largo / f.playbackRate.value; } suena = Math.min(suena, dura); v.gain.setValueAtTime(fuerza, t + suena * 0.8); v.gain.linearRampToValueAtTime(0, t + suena); }
  f.start(t, desde, largo); if (dura) f.stop(t + suena); return { dura: suena, parar, volumen };
}
