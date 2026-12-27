// Los sonidos: grabaciones reales que eligió Román. Cada archivo trae uno o varios pedazos; se toca uno al azar, para que no suene siempre igual. Arrancan con el primer toque, porque antes el navegador no deja.

import { GRABACIONES } from './grabaciones.js';

const DONDE = new URL('../sonidos/', import.meta.url); let audio = null; let salida = null; let prendido = true; const cargados = {}; const ultimo = {};
const avisar = (error) => console.warn('No se pudo oír:', error.message); // el partido se juega igual

async function cargar(cual) {
  const r = await fetch(new URL(`${cual}.mp3`, DONDE)); if (!r.ok) throw new Error(`${cual}: ${r.status}`); return audio.decodeAudioData(await r.arrayBuffer());
}
export function arrancar() {
  if (audio) { audio.resume(); return; }
  audio = new AudioContext(); salida = audio.createDynamicsCompressor(); salida.threshold.value = -10; salida.connect(audio.destination);
  for (const cual in GRABACIONES) { cargados[cual] = cargar(cual); cargados[cual].catch(avisar); }
}
export const prender = (si) => { prendido = si; };

/** Un pedazo al azar, que no sea el último que sonó, listo para arrancar. */
async function preparar(cual, fuerza) {
  const buffer = await cargados[cual]; const pedazos = GRABACIONES[cual]; let i = Math.floor(Math.random() * pedazos.length); if (i === ultimo[cual]) i = (i + 1) % pedazos.length; ultimo[cual] = i;
  const fuente = audio.createBufferSource(); const volumen = audio.createGain(); fuente.buffer = buffer; volumen.gain.value = fuerza; fuente.connect(volumen).connect(salida); return { fuente, volumen: volumen.gain, desde: pedazos[i][0], dura: pedazos[i][1] };
}
async function suena(cual, fuerza = 1) {
  if (!audio || !prendido) return;
  try { const { fuente, desde, dura } = await preparar(cual, fuerza); fuente.start(0, desde, dura); } catch { /* ya se avisó al cargarlo */ }
}

/** Una raya. @param {number} dura segundos @param {number} fuerza de 0 a 1: con cuánta fuerza raya */
export async function lapiz(dura, fuerza = 0.5) {
  if (!audio || !prendido) return;
  try {
    const p = await preparar('lapiz', 0.6 + 0.7 * fuerza); const ritmo = Math.max(0.6, Math.min(0.96 + Math.random() * 0.08, p.dura / dura)); const t = audio.currentTime; const fin = t + Math.min(dura, p.dura / ritmo); // si la raya es muy larga, la grabación va más lenta
    p.fuente.playbackRate.value = ritmo; p.volumen.setValueAtTime(p.volumen.value, fin - (fin - t) * 0.2); p.volumen.linearRampToValueAtTime(0, fin); p.fuente.start(t, p.desde, p.dura); p.fuente.stop(fin);
  } catch { /* ya se avisó al cargarlo */ }
}
export const hoja = () => suena('hoja');
export const papel = () => suena('papel');

/** Lo que se oye de fondo según lo que aprieta el punto: la gente que se va callando y el corazón, cada vez más fuerte y más seguido. */
const FONDO = [{ gente: 0.6 }, { gente: 0.3, corazon: 0.4, cada: 1350 }, { gente: 0.1, corazon: 0.65, cada: 1000 }, { gente: 0, corazon: 0.9, cada: 720 }];
let murmullo = null; let corazon = null; let sonando = null;
async function empezarMurmullo() {
  const { fuente, volumen, desde, dura } = await preparar('fondo', 0); Object.assign(fuente, { loop: true, loopStart: desde, loopEnd: desde + dura }); fuente.start(0, desde); return volumen;
}
/** @param {number|null} tension la de momentos.js, o null para que no se oiga nada */
export async function fondo(tension) {
  if (!audio || !prendido || tension === sonando) return; sonando = tension; const como = FONDO[tension] ?? { gente: 0 };
  clearInterval(corazon); if (como.cada) { const latir = () => suena('corazon', como.corazon); latir(); corazon = setInterval(latir, como.cada); }
  murmullo ??= empezarMurmullo(); try { const volumen = await murmullo; if (tension === sonando) volumen.setTargetAtTime(como.gente, audio.currentTime, 0.5); } catch { /* ya se avisó al cargarlo */ }
}
