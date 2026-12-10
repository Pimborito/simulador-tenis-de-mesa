// Funciones chicas compartidas por el motor.

export const limitar = (valor, min = 0, max = 100) => Math.min(max, Math.max(min, valor));

export const sigmoide = (x) => 1 / (1 + Math.exp(-x));

/** Interpola linealmente en una tabla de puntos [[x, y], ...] ordenada por x. */
export function interpolar(tabla, x) {
  if (x <= tabla[0][0]) return tabla[0][1];
  for (let i = 1; i < tabla.length; i++) {
    const [x1, y1] = tabla[i];
    if (x <= x1) {
      const [x0, y0] = tabla[i - 1];
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
  }
  return tabla[tabla.length - 1][1];
}

/** Aplica cambios { clave: delta } a un objeto de valores 0..100. */
export function aplicarCambios(objeto, cambios, factor = 1) {
  for (const [clave, delta] of Object.entries(cambios)) {
    if (clave in objeto) objeto[clave] = limitar(objeto[clave] + delta * factor);
  }
}

let contadorIds = 0;
/** Id único legible dentro de una partida. El contador se guarda con el mundo. */
export function nuevoId(prefijo) {
  contadorIds += 1;
  return `${prefijo}-${contadorIds}`;
}
export const obtenerContadorIds = () => contadorIds;
export const fijarContadorIds = (valor) => { contadorIds = valor; };
