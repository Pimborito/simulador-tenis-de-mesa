// El renglón de la escuela, debajo de la fecha: vacaciones, exámenes o ponerse al día. Cuando hay que estudiar, se toca para elegir los horarios (si la actividad está en el catálogo; si no, los elige el juego).

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const estudiando = ({ dias }) => dias.flatMap((d) => d.franjas).filter((f) => f.actividad.tipo === 'estudiar').length;

/** Hay que estudiar esta semana: cuántas franjas y cuántas ya puso. */
function aEstudiar(que, hacenFalta, plan) {
  const puestas = estudiando(plan);
  if (puestas >= hacenFalta) return `<p class="de-la-escuela">${que}: ya pusiste ${hacenFalta === 1 ? 'la franja' : `las ${hacenFalta} franjas`} de estudio</p>`;
  if (!plan.catalogo.some((x) => x.tipo === 'estudiar')) return `<p class="de-la-escuela">${que}: se ${hacenFalta === 1 ? 'va una tarde' : `van ${hacenFalta} tardes`} en estudiar</p>`;
  return `<button class="de-la-escuela" data-a="poner:estudiar">${que}: ${puestas ? `te falta ${plural(hacenFalta - puestas, 'franja', 'franjas')}` : `estudiá ${plural(hacenFalta, 'franja', 'franjas')}`}</button>`;
}
export function deLaEscuela({ plan }) {
  const { escuela, examenes } = plan;
  if (examenes?.estaSemana) return aEstudiar('Exámenes', examenes.franjas, plan);
  if (escuela?.sePoneAlDia) return aEstudiar('Ponete al día', escuela.sePoneAlDia.franjas, plan);
  if (examenes) return `<p class="de-la-escuela">Exámenes en ${plural(examenes.faltan, 'semana', 'semanas')}</p>`;
  if (!escuela?.deVacaciones) return '';
  return `<p class="de-la-escuela">${escuela.semanasDeVacaciones === 1 ? 'Última semana de vacaciones' : `Vacaciones: quedan ${escuela.semanasDeVacaciones} semanas`}</p>`;
}
