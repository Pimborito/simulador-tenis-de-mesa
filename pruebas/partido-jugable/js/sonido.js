// Los sonidos, hechos acá mismo: la pelota en la mesa y en la paleta, el lápiz y la gente. Arrancan con el primer toque, porque antes el navegador no deja.

let audio = null; let prendido = true; let ruido = null;

export function arrancar() {
  audio ??= new AudioContext(); audio.resume();
  if (ruido) return;
  ruido = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate); const d = ruido.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
export const prender = (si) => { prendido = si; };

function golpecito(tono, dura, fuerza, brillo) {
  if (!audio || !prendido) return;
  const t = audio.currentTime; const o = audio.createOscillator(); const g = audio.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(tono * 1.25, t); o.frequency.exponentialRampToValueAtTime(tono, t + 0.012);
  g.gain.setValueAtTime(fuerza, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dura); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dura);
  if (brillo) soplo({ dura: 0.014, fuerza: fuerza * brillo, tono: 5200, ancho: 0.7 });
}
function soplo({ dura, fuerza, tono, ancho, sube = 0.002 }) {
  if (!audio || !prendido) return;
  const t = audio.currentTime; const r = audio.createBufferSource(); const f = audio.createBiquadFilter(); const g = audio.createGain();
  r.buffer = ruido; f.type = 'bandpass'; f.frequency.value = tono; f.Q.value = ancho; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(fuerza, t + sube);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dura); r.connect(f).connect(g).connect(audio.destination); r.start(t, Math.random()); r.stop(t + dura);
}

export const enLaMesa = (fuerza = 0.5) => golpecito(1050, 0.05, 0.3 * fuerza, 0.5);
export const enLaPaleta = (fuerza = 0.5) => golpecito(620, 0.07, 0.42 * fuerza, 0.8);
export const enLaRed = () => soplo({ dura: 0.14, fuerza: 0.2, tono: 700, ancho: 0.8 });
export const lapiz = (dura) => soplo({ dura, fuerza: 0.05, tono: 3400, ancho: 1.2, sube: 0.03 });
export const gente = (contenta) => { soplo({ dura: contenta ? 1.9 : 1.1, fuerza: contenta ? 0.2 : 0.07, tono: contenta ? 1100 : 480, ancho: 0.6, sube: 0.18 }); };
export const latido = () => { golpecito(58, 0.16, 0.7, 0); setTimeout(() => golpecito(50, 0.18, 0.5, 0), 190); };
