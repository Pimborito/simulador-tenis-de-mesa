// De lo que contesta la API a lo que muestra la pantalla. Funciones puras: no tocan la pantalla.

/** @param {boolean} [op.porElPasado] empezó de ayudante: lo suyo sale del pasado que eligió y no de una carrera jugada */
export function tipoALaVista({ freno: { titulo, datos }, atributos, porElPasado = false }) {
  const resto = Math.min(...atributos.grupos.flatMap((g) => g.atributos.map((a) => a.tope))); // el límite de los que no son de su tipo
  const tipos = datos.tipos.map(({ clave, nombre, tope, natural, atributos: propios }) => {
    const deSuTipo = new Set(propios.map((a) => a.clave));
    const grupos = atributos.grupos.map((g) => {
      const suyo = g.atributos.every((a) => deSuTipo.has(a.clave));
      // lo que ya tiene arriba de un límite no lo pierde: ahí el límite es lo que tiene
      return { clave: g.clave, nombre: g.nombre, suyo, atributos: g.atributos.map((a) => ({ clave: a.clave, nombre: a.nombre, valor: a.valor, limite: Math.max(a.valor, suyo ? tope : resto) })) };
    });
    return { clave, nombre, natural, tope, grupos, destacados: grupos.find((g) => g.suyo).atributos.map((a) => a.nombre) };
  });
  return { titulo, tipos, porQue: porElPasado ? 'tu pasado' : 'tu carrera', lotuyo: tipos.find((t) => t.natural).nombre };
}
