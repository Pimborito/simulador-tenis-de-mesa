// El ritmo: esperar, animar y poder saltear. Todo lo que se mueve pasa por acá, así un toque lo termina de una vez.

let apuro = false; const alApurar = new Set();
let quieto = false; // en pausa (la página de dibujos está abierta)
export const pausar = (si = true) => { quieto = si; };
export const saltear = (si = true) => { apuro = si; if (si) for (const f of [...alApurar]) f(); };
export const apurado = () => apuro;

/** Llama a `cuadro(t)` con t de 0 a 1 durante `ms`; si se saltea, va directo al final. */
export function animar(ms, cuadro) {
  return new Promise((listo) => {
    let vivo = true; let antes = performance.now(); let pasado = 0;
    const terminar = () => { if (!vivo) return; vivo = false; alApurar.delete(terminar); cuadro(1); listo(); };
    if (apuro || ms <= 0) { terminar(); return; }
    alApurar.add(terminar);
    const paso = (ahora) => { if (!vivo) return; if (!quieto) pasado += Math.max(0, ahora - antes); antes = ahora; const t = Math.min(1, pasado / ms); if (t >= 1) { terminar(); return; } cuadro(t); requestAnimationFrame(paso); };
    requestAnimationFrame(paso);
  });
}
export const esperar = (ms) => animar(ms, () => {});

export const suave = (t) => t * t * (3 - 2 * t);
export const frena = (t) => 1 - (1 - t) ** 3;
export const mezclar = (a, b, t) => a + (b - a) * t;
