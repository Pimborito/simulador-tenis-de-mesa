// Lo que un heredero trae del anterior: el apellido, la piel y el color de pelo, y el barrio. Para cualquier otra vida no cambia nada.

const apellidoDe = (nombre) => nombre.split(' ').at(-1);

/** @param {{ modo: 'nuevo' | 'heredero', anterior: { nombre: string, zona: string, aspecto: object } } | null} sigue */
export function loHeredado(sigue) {
  if (sigue?.modo !== 'heredero') return { zona: undefined, aspecto: (a) => a, nombre: (n) => n, alEmpezar: () => ({}) };
  const { anterior: { nombre: suyo, zona, aspecto: { piel, colorDePelo } } } = sigue;
  const aspecto = (a) => ({ ...a, piel, colorDePelo });
  const nombre = (n) => `${n.split(' ')[0]} ${apellidoDe(suyo)}`;
  return { zona, aspecto, nombre, alEmpezar: (persona) => ({ aspecto: aspecto(persona.aspecto), nombre: nombre(persona.nombre) }) };
}
