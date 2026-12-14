// El plantel del entrenador (v0.46): cada alumno con lo que necesita. Toda la lista está en la página; el enlace "Ver los
// otros" abre el resto (en el boceto se ven 6 en PC y 3 en celular: el corte lo hace la hoja de estilo con estos números).

import { PLANTEL } from '../../../data/interfaz.js';
import { kick, titulo, parrafo, datos, enlace, barrita, selectorDePlan, abrirPanel, esc } from '../../kit/kit.js';

const colorDelEstres = (estres) => (estres >= 75 ? 'rojo' : estres >= 60 ? 'naranja' : 'menta');

function dibujarAlumno(a) {
  const urgente = a.avisos.some((x) => x.urgente);
  const aviso = a.avisos.length ? `<div class="aviso${urgente ? ' urgente' : ''}">● ${esc(a.avisos.map((x) => x.texto).join(' · '))}</div>` : '';
  return `<button class="alumno" data-ir="ficha/${esc(a.id)}"><div class="quien"><div class="nombre enlace cd">${esc(a.completo)}</div><div class="datos-chicos">${esc(a.edad)} · ${esc(a.categoria)}</div>${aviso}</div>`
    + `<div class="nivel solo-pc"><div class="cap">Nivel</div><div class="valor mono">${esc(a.nivel)}</div></div>`
    + `<div class="barra-chica">${barrita('Estrés', a.estres, colorDelEstres(a.estres))}</div><div class="barra-chica">${barrita('Ánimo', a.animo)}</div></button>`;
}

export function dibujarPlantel(d) {
  const otrosPc = Math.max(0, d.alumnos.length - PLANTEL.visiblesEnPc);
  const otrosCelu = Math.max(0, d.alumnos.length - PLANTEL.visiblesEnCelular);
  const verOtros = (otros, clase) => {
    if (!otros) return '';
    const rotulo = otros === 1 ? 'Ver al otro alumno' : `Ver los otros ${otros} alumnos`;
    return `<button class="enlace ver-otros ${clase}" data-alternar="plantel-largo" data-rotulo="${rotulo}">${rotulo}</button>`;
  };
  const izquierda = [
    kick(`Alumnos · ${d.club}`), titulo(['Tu', 'plantel']),
    `<div class="solo-pc">${parrafo('Tocá un alumno para ver su ficha: plan del time-out, pedidos, lesiones y evolución.')}</div><div class="solo-celu">${parrafo('Tocá un alumno para ver su ficha.')}</div>`,
    datos([['Alumnos', `${d.cantidad} de ${d.cupo}`], ['Con aviso', d.conAviso]]),
    `<div class="lista-de-enlaces">${enlace('Plan de sesiones', null)}${enlace('Aceptar todos los pedidos', d.hayPedidos ? { mensaje: { tipo: 'aceptarTodos' } } : null, { clase: d.todosAceptados ? 'sel' : '' })}${abrirPanel('Plan del time-out para todos', 'plan-general', d.planGeneral.pendiente)}</div>${selectorDePlan({ id: null, inicialClave: d.planGeneral.inicialClave, siPierdeClave: d.planGeneral.siPierdeClave, opciones: d.planGeneral.opciones, abierto: d.planGeneral.pendiente, idDelPanel: 'plan-general' })}`,
  ].join('');
  return `<div class="columna media">${izquierda}</div><div class="columna libre"><div class="kick cd">Primero los que necesitan algo</div>`
    + `<div class="plantel-largo" id="plantel-largo">${d.alumnos.map(dibujarAlumno).join('')}</div>${verOtros(otrosPc, 'solo-pc')}${verOtros(otrosCelu, 'solo-celu')}</div>`;
}
