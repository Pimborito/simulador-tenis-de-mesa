// Cómo falló un golpe (v0.62.3): `red`, `largo` o `ancho`. Es solo una etiqueta para que la interfaz anime el error: no cambia ninguna
// probabilidad ni gasta azar (el motor sigue diciendo solo que fue error). Sale de cómo es el golpe (un golpe rápido tiende a irse largo,
// uno lento o contra una pelota difícil, a la red, y uno arriesgado o a las puntas, ancho) y de un número que depende del punto, así que el
// mismo error sale siempre igual pero no es siempre el mismo.

export const TIPOS_DE_ERROR = ['red', 'largo', 'ancho'];

/** Un número entero repetible a partir de otros números (FNV-1a sobre los valores redondeados al milésimo). */
function mezclar(...numeros) {
  let h = 2166136261;
  for (const n of numeros) h = Math.imul(h ^ (Math.round(n * 1000) | 0), 16777619) >>> 0;
  return h;
}

/**
 * @param {object} p
 * @param {object} p.golpe el golpe del catálogo que falló (con `riesgo` y `pelota`)
 * @param {number} p.dificultad la calidad de la pelota que tenía que devolver (0 en el saque)
 * @param {number} p.numero el número de golpe dentro del punto (1 = saque)
 * @param {string} [p.zona] a dónde iba (solo se conoce en el saque)
 * @param {number[]} p.marcador el marcador antes del punto
 */
export function tipoDeError({ golpe, dificultad, numero, zona, marcador }) {
  const { velocidad, profundidad } = golpe.pelota;
  const red = 1 + (1 - velocidad) * 2 + dificultad * 1.5 + (profundidad === 'corta' ? 1 : 0);
  const largo = 0.5 + velocidad * 2.5 + golpe.riesgo + (profundidad === 'larga' ? 0.5 : 0);
  const ancho = 0.3 + golpe.riesgo * 0.8 + (zona === 'derecha' || zona === 'reves' ? 0.6 : 0);
  const u = ((mezclar(numero, dificultad, golpe.riesgo, velocidad, marcador[0], marcador[1] * 31) % 10000) / 10000) * (red + largo + ancho);
  return u < red ? 'red' : u < red + largo ? 'largo' : 'ancho';
}
