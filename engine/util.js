// Funciones chicas compartidas por el motor.

export const limitar = (valor, min = 0, max = 100) => Math.min(max, Math.max(min, valor));

export const sigmoide = (x) => 1 / (1 + Math.exp(-x));

/** Un número fijo para cada texto, para darle a algo un rasgo propio sin gastar azar ni guardarlo. */
export const hashDeTexto = (texto) => { let h = 0; for (const c of String(texto)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

/** Un número que cambia por completo con cada letra: para barajar una lista siempre igual (los interesados de un mes) sin gastar azar. */
export function mezclaDeTexto(texto) {
  let h = 2166136261;
  for (const c of texto) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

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
