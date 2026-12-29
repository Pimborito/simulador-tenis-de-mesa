// De lo que contesta la API a lo que muestran las fichas. Funciones puras: no tocan la pantalla.

/** Qué grupo de atributos es el de cada tipo (pedido al motor: que lo mande con el freno). */
const GRUPO_DE = { formador: 'ensenar', estratega: 'partido', conductor: 'personas' };

export function tipoALaVista({ freno: { titulo, datos }, atributos }) {
  const tipos = datos.tipos.map(({ clave, nombre, tope, natural }) => ({
    clave, nombre, tope, natural,
    atributos: atributos.grupos.find((g) => g.clave === GRUPO_DE[clave]).atributos.map((a) => ({ clave: a.clave, nombre: a.nombre, valor: a.valor, marca: tope })),
  }));
  return {
    titulo, tipos,
    lotuyo: tipos.find((t) => t.natural).nombre,
    resto: Math.min(...atributos.grupos.flatMap((g) => g.atributos.map((a) => a.tope))),
  };
}
