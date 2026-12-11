// Objetos compartidos. En la partida hay objetos que están en dos lugares a la vez (por ejemplo, la formación del
// usuario es la misma en usuario y en entrenador): si se cambia en uno, se ve cambiada en el otro. JSON los copia
// y, al cargar, esas copias dejan de moverse juntas. Para no perderlo, al guardar se detectan los objetos repetidos
// y se anotan como alias ([ruta del lugar repetido, ruta del primer lugar]); en el texto el lugar repetido queda
// vacío (null) y al cargar se vuelve a apuntar al mismo objeto.

/** Objetos que se encuentran dos o más veces recorriendo la raíz (los que están en un solo lugar no cuentan). */
function repetidosEn(raiz) {
  const vistos = new Set();
  const repetidos = new Set();
  (function recorrer(valor) {
    if (valor === null || typeof valor !== 'object') return;
    if (vistos.has(valor)) {
      repetidos.add(valor);
      return;
    }
    vistos.add(valor);
    for (const clave of Object.keys(valor)) recorrer(valor[clave]);
  })(raiz);
  return repetidos;
}

/**
 * Anota los objetos compartidos de `raiz` y, hasta que se llame a deshacer(), deja en null cada lugar repetido
 * (no se desciende a ellos): así JSON.stringify(raiz) escribe cada objeto una sola vez.
 * @returns {{ alias: Array<[Array<string>, Array<string>]>, deshacer: () => void }}
 */
export function separarReferencias(raiz) {
  const repetidos = repetidosEn(raiz);
  const alias = [];
  const sitios = [];
  if (repetidos.size) {
    const rutaDelPrimero = new Map();
    const vistos = new Set();
    const ruta = [];
    (function recorrer(valor, padre, clave) {
      if (valor === null || typeof valor !== 'object') return;
      if (vistos.has(valor)) {
        alias.push([[...ruta], rutaDelPrimero.get(valor)]);
        sitios.push({ padre, clave, valor });
        return;
      }
      vistos.add(valor);
      if (repetidos.has(valor)) rutaDelPrimero.set(valor, [...ruta]);
      for (const k of Object.keys(valor)) {
        ruta.push(k);
        recorrer(valor[k], valor, k);
        ruta.pop();
      }
    })(raiz, null, null);
  }
  for (const { padre, clave } of sitios) padre[clave] = null;
  return { alias, deshacer: () => { for (const { padre, clave, valor } of sitios) padre[clave] = valor; } };
}

/** Vuelve a apuntar cada lugar repetido al objeto del primer lugar. */
export function juntarReferencias(raiz, alias) {
  const buscar = (ruta) => ruta.reduce((o, k) => o[k], raiz);
  for (const [rutaRepetida, rutaPrimera] of alias) {
    const padre = buscar(rutaRepetida.slice(0, -1));
    padre[rutaRepetida[rutaRepetida.length - 1]] = buscar(rutaPrimera);
  }
}
