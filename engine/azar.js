// Generador de azar con semilla (mulberry32).
// La misma semilla produce siempre la misma secuencia: permite repetir partidas y bugs exactos.
// El estado es un número entero, así que se guarda junto con la partida.

export function crearAzar(semilla = Date.now()) {
  let estado = semilla >>> 0;

  function siguiente() {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  const azar = {
    /** Número entre 0 (incluido) y 1 (excluido). */
    siguiente,
    /** Número decimal entre min y max. */
    entre: (min, max) => min + (max - min) * siguiente(),
    /** Entero entre min y max, ambos incluidos. */
    entero: (min, max) => Math.floor(min + (max - min + 1) * siguiente()),
    /** true con probabilidad p (0 a 1). */
    chance: (p) => siguiente() < p,
    /** Elemento al azar de una lista. */
    elegir: (lista) => lista[Math.floor(siguiente() * lista.length)],
    /** Elige una clave de un objeto { clave: peso } según los pesos. */
    elegirPonderado(pesos) {
      const entradas = Object.entries(pesos).filter(([, p]) => p > 0);
      const total = entradas.reduce((s, [, p]) => s + p, 0);
      let r = siguiente() * total;
      for (const [clave, peso] of entradas) {
        r -= peso;
        if (r <= 0) return clave;
      }
      return entradas[entradas.length - 1][0];
    },
    /** Valor con distribución normal (media, desvío). */
    normal(media = 0, desvio = 1) {
      const u = 1 - siguiente();
      const v = siguiente();
      return media + desvio * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    },
    /** Mezcla una lista (devuelve una copia). */
    mezclar(lista) {
      const copia = [...lista];
      for (let i = copia.length - 1; i > 0; i--) {
        const j = Math.floor(siguiente() * (i + 1));
        [copia[i], copia[j]] = [copia[j], copia[i]];
      }
      return copia;
    },
    /** Estado interno, para guardar la partida. */
    obtenerEstado: () => estado,
  };
  return azar;
}

/** Recrea un azar desde un estado guardado. */
export function restaurarAzar(estadoGuardado) {
  // La semilla y el estado interno son lo mismo, así que alcanza con usarlo como semilla.
  return crearAzar(estadoGuardado);
}
