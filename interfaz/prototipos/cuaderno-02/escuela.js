// El renglón de la escuela, debajo de la fecha: vacaciones, exámenes o ponerse al día. Cuando hay que estudiar, se toca para elegir los horarios; los que no elija los pone el juego.

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

/** Hay que estudiar esta semana: cuántas franjas y cuántas le falta elegir. */
function aEstudiar(que, { franjas, elegidas, faltan }) {
  if (!faltan) return `<p class="de-la-escuela">${que}: ya elegiste cuándo estudiar</p>`;
  return `<button class="de-la-escuela" data-a="poner:estudiar">${que}: ${elegidas.length ? `te falta ${plural(faltan, 'horario', 'horarios')}` : `elegí ${plural(franjas, 'horario', 'horarios')} para estudiar`}</button>`;
}
export function deLaEscuela({ plan }) {
  const { escuela, examenes, estudio } = plan;
  if (estudio) return aEstudiar(examenes?.estaSemana ? 'Exámenes' : 'Ponete al día', estudio);
  if (examenes) return `<p class="de-la-escuela">Exámenes en ${plural(examenes.faltan, 'semana', 'semanas')}</p>`;
  if (!escuela?.deVacaciones) return '';
  return `<p class="de-la-escuela">${escuela.semanasDeVacaciones === 1 ? 'Última semana de vacaciones' : `Vacaciones: quedan ${escuela.semanasDeVacaciones} semanas`}</p>`;
}
