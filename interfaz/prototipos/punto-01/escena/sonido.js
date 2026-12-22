// Los ruidos del partido, hechos en el momento: no hay archivos. El navegador recién los deja sonar después de un toque.
let audio = null; let salida = null; let ruido = null; let latido = null;

export function prenderSonido() {
  if (audio) { audio.resume(); return; }
  const Clase = window.AudioContext ?? window.webkitAudioContext;
  if (!Clase) return;
  audio = new Clase();
  salida = audio.createDynamicsCompressor();
  salida.connect(audio.destination);
  ruido = audio.createBuffer(1, audio.sampleRate * 0.4, audio.sampleRate);
  const d = ruido.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}

function toque({ tono, dura, volumen, soplido = 0, filtro = 2500, tipo = 'sine', demora = 0 }) {
  if (!audio || audio.state !== 'running') return;
  const t = audio.currentTime + demora;
  const onda = audio.createOscillator(); const v = audio.createGain();
  onda.type = tipo;
  onda.frequency.setValueAtTime(tono * 1.12, t);
  onda.frequency.exponentialRampToValueAtTime(tono, t + dura * 0.4);
  v.gain.setValueAtTime(0.0001, t);
  v.gain.exponentialRampToValueAtTime(volumen, t + 0.002);
  v.gain.exponentialRampToValueAtTime(0.0001, t + dura);
  onda.connect(v).connect(salida); onda.start(t); onda.stop(t + dura);
  if (!soplido) return;
  const s = audio.createBufferSource(); const f = audio.createBiquadFilter(); const w = audio.createGain();
  s.buffer = ruido; f.type = 'bandpass'; f.frequency.value = filtro; f.Q.value = 0.9;
  w.gain.setValueAtTime(soplido, t); w.gain.exponentialRampToValueAtTime(0.0001, t + dura * 0.8);
  s.connect(f).connect(w).connect(salida); s.start(t); s.stop(t + dura);
}

export const SONIDOS = {
  golpe: (fuerza = 0.5) => toque({ tono: 760 + 260 * fuerza, dura: 0.07, volumen: 0.3 + 0.3 * fuerza, soplido: 0.25 + 0.5 * fuerza, filtro: 1700 }),
  pique: () => toque({ tono: 1320, dura: 0.05, volumen: 0.26, soplido: 0.12, filtro: 3200 }),
  red: () => toque({ tono: 170, dura: 0.16, volumen: 0.2, soplido: 0.4, filtro: 600 }),
  piso: () => toque({ tono: 520, dura: 0.06, volumen: 0.15, soplido: 0.08, filtro: 1500 }),
  elegir: () => toque({ tono: 640, dura: 0.05, volumen: 0.08 }),
  punto(gano) { (gano ? [523, 659, 784] : [392, 330]).forEach((tono, i) => toque({ tono, dura: 0.42, volumen: 0.1, tipo: 'triangle', demora: i * 0.1 })); },
  /** El corazón mientras se decide. */
  latir(si) {
    clearInterval(latido); latido = null;
    if (!si) return;
    const uno = () => { toque({ tono: 58, dura: 0.16, volumen: 0.42 }); toque({ tono: 50, dura: 0.18, volumen: 0.28, demora: 0.19 }); };
    uno(); latido = setInterval(uno, 980);
  },
};
