// Carga las opciones y las hace sonar. Cada opción es un archivo con varios pedazos; se toca uno al azar y con el tono apenas corrido, para que no suene siempre igual.

import { GRUPOS } from './indice.js';

let audio = null; let seco = null; let conEco = null; const cargados = new Map(); const ultimo = new Map();

/** El eco de un salón: ruido que se apaga, con los agudos muriendo antes. */
function salon(dura = 1.1) {
  const largo = Math.round(audio.sampleRate * dura); const b = audio.createBuffer(2, largo, audio.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let baja = 0; for (let i = 0; i < largo; i++) { const t = i / largo; baja += (Math.random() * 2 - 1 - baja) * (0.55 - 0.45 * t); d[i] = i < 400 ? 0 : baja * (1 - t) ** 4; } }
  return b;
}
/** Hay que llamarla desde un toque: antes el navegador no deja. */
export function arrancar() {
  if (audio) { audio.resume(); return; }
  audio = new AudioContext(); const salida = audio.createDynamicsCompressor(); salida.threshold.value = -10; salida.connect(audio.destination); seco = audio.createGain(); seco.connect(salida);
  const eco = audio.createConvolver(); eco.buffer = salon(); conEco = audio.createGain(); conEco.gain.value = 0; seco.connect(conEco).connect(eco).connect(salida);
}
/** @param {number} cuanto de 0 a 1 */
export function eco(cuanto) { conEco.gain.setTargetAtTime(cuanto * 0.9, audio.currentTime, 0.05); }

const opcionDe = (grupo, clave) => GRUPOS[grupo].opciones.find((o) => o.clave === clave);
export function cargar(grupo, clave) {
  const { archivo } = opcionDe(grupo, clave);
  if (!cargados.has(archivo)) cargados.set(archivo, fetch(`sonidos/${archivo}`).then((r) => { if (!r.ok) throw new Error(archivo); return r.arrayBuffer(); }).then((b) => audio.decodeAudioData(b)));
  return cargados.get(archivo);
}

/**
 * Toca un pedazo de una opción ya cargada.
 * @param {{ tipo?: string, dura?: number, fuerza?: number, repite?: boolean, demora?: number }} op `tipo`: `mesa` o `paleta` en la pelota; `dura`: para el lápiz, lo que tarda el trazo; `repite`: el
 *   fondo, que no termina
 * @returns {Promise<{ parar: () => void, dura: number }>}
 */
export async function tocar(grupo, clave, { tipo = 'todo', dura = null, fuerza = 1, repite = false, demora = 0 } = {}) {
  const b = await cargar(grupo, clave); const lista = opcionDe(grupo, clave).pedazos[tipo]; const donde = `${grupo}${clave}${tipo}`;
  let cual = Math.floor(Math.random() * lista.length); if (cual === ultimo.get(donde)) cual = (cual + 1) % lista.length; ultimo.set(donde, cual);
  const [desde, largo] = lista[cual]; const f = audio.createBufferSource(); const v = audio.createGain(); const t = audio.currentTime + demora; f.buffer = b; f.connect(v).connect(seco); v.gain.setValueAtTime(fuerza, t);
  if (repite) { Object.assign(f, { loop: true, loopStart: desde, loopEnd: desde + largo }); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(fuerza, t + 0.6); f.start(t, desde); return { dura: Infinity, parar: () => { v.gain.setTargetAtTime(0, audio.currentTime, 0.15); f.stop(audio.currentTime + 0.8); } }; }
  f.playbackRate.value = ['pelota', 'lapiz'].includes(grupo) ? 0.96 + Math.random() * 0.08 : 1; let suena = largo / f.playbackRate.value;
  if (dura) { if (dura > suena) { f.playbackRate.value *= Math.max(0.6, suena / dura); suena = largo / f.playbackRate.value; } suena = Math.min(suena, dura); v.gain.setValueAtTime(fuerza, t + suena * 0.8); v.gain.linearRampToValueAtTime(0, t + suena); }
  f.start(t, desde, largo); if (dura) f.stop(t + suena); return { dura: suena, parar: () => { v.gain.setTargetAtTime(0, audio.currentTime, 0.03); f.stop(audio.currentTime + 0.2); } };
}
