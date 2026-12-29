// El renglón de la concentración, debajo de la fecha: cuánto le queda en Mirandela.

export function deLaConcentracion({ inicio: { concentracion: c, persona } }) {
  if (!c?.va) return '';
  const quien = persona.sexo === 'f' ? 'Concentrada' : 'Concentrado';
  return `<p class="de-la-escuela de-la-concentracion">${quien}: ${c.quedanSemanas === 1 ? 'última semana' : `quedan ${c.quedanSemanas} semanas`}</p>`;
}
