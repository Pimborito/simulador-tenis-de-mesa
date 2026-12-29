// El estudio y el trabajo: qué hace hoy y con qué lo cambia, viendo antes cómo quedaría.

import { plural } from '../datos.js';
import { aMano, cambio, datosAMano, limpio } from '../../comun/objetos/piezas.js';

const RITMOS = [['nada', 'Nada'], ['medio', 'Medio'], ['completo', 'Completo']];
const FRANJAS_DE_LA_SEMANA = 21;
const combinacion = ({ combinaciones }, { estudio, trabajo }) => combinaciones.find((c) => c.estudio === estudio && c.trabajo === trabajo);

/** Lo de hoy con lo que se va eligiendo encima. */
export function comoQueda({ hoy, carreras }, elegida) {
  const pendiente = carreras.filter((c) => !c.recibido).sort((a, b) => b.avance - a.avance)[0]; // la que tiene más hecha
  return { estudio: elegida.estudio ?? hoy.estudio, trabajo: elegida.trabajo ?? hoy.trabajo, carrera: elegida.carrera ?? hoy.carrera ?? (pendiente?.avance ? pendiente.clave : null) };
}

const barra = (parte) => `<span class="avance-de-carrera"><i style="width:${parte}%"></i></span>`;
const cuantoFalta = (c, ritmo) => (ritmo === 'completo' ? c.faltaACompleto : c.faltaAMedio);

function hoy({ hoy: h, titulos, carreras, enPausa }) {
  const c = carreras.find((x) => x.clave === h.carrera);
  return `${datosAMano(aMano('Hoy', h.texto), h.paga.valor ? aMano('Gano por semana', h.paga.texto) : '', ...titulos.map((t) => aMano('Soy', t.texto[0].toUpperCase() + t.texto.slice(1))), h.estudio !== 'nada' && c ? aMano('Me recibo en', cuantoFalta(c, h.estudio)) : '')}
    ${h.estudio !== 'nada' && c ? `<p class="mi-carrera">${limpio(c.nombre)}<b>${c.avance} %</b>${barra(c.avance)}</p>` : ''}${enPausa ? `<p class="nota">${limpio(enPausa)}</p>` : ''}`;
}

const ritmos = (vida, que, texto, queda) => `<div class="ritmos"><span id="ritmo-${que}">${texto}</span><div role="group" aria-labelledby="ritmo-${que}">${RITMOS.map(([clave, nombre]) => `<button data-a="elegirVida:${que}:${clave}" aria-pressed="${queda[que] === clave}" ${combinacion(vida, { ...queda, [que]: clave })?.puede || queda[que] === clave ? '' : 'disabled'}>${nombre}</button>`).join('')}</div></div>`;

/** El entrenador solo puede tener medio trabajo y con un título: si no puede, se dice por qué. */
function porQueNoTrabaja(vida, queda) {
  const medio = vida.entrenador ? combinacion(vida, { ...queda, trabajo: 'medio' }) : null;
  return medio && !medio.puede ? `<p class="nota">${limpio(medio.motivo)}.</p>` : '';
}

const carrera = (c, elegida, deEntrenador) => `<button data-a="elegirVida:carrera:${c.clave}" aria-pressed="${c.clave === elegida}" ${c.recibido ? 'disabled' : ''}><b>${limpio(c.nombre)}</b><small>${c.recibido ? 'Ya tenés el título.' : limpio(deEntrenador ? c.deEntrenador : c.deJugador)}</small>${c.avance && !c.recibido ? `<small class="hecho">Llevás ${c.avance} %</small>` : ''}</button>`;

/** Un renglón con lo de hoy tachado y lo que queda. */
const DIAS = [['lunes', 'L'], ['martes', 'M'], ['miercoles', 'M'], ['jueves', 'J'], ['viernes', 'V'], ['sabado', 'S'], ['domingo', 'D']]; const FRANJAS = [['manana', 'Mañana'], ['tarde', 'Tarde'], ['noche', 'Noche']];
/** La semana en chiquito, con las franjas que se llevan la facultad y el trabajo. */
function semanaChica({ ocupa }) {
  const que = new Map(ocupa.map((o) => [`${o.dia}-${o.franja}`, o.que])); const hay = (cual) => ocupa.some((o) => o.que === cual);
  const cuenta = [['facultad', 'Facultad'], ['trabajo', 'Trabajo']].filter(([cual]) => hay(cual)); if (!cuenta.length) return '';
  return `<div class="semana-chica" role="img" aria-label="${cuenta.map(([cual, texto]) => `${texto}: ${ocupa.filter((o) => o.que === cual).length} franjas`).join('. ')}"><i></i>${DIAS.map(([, letra]) => `<b>${letra}</b>`).join('')}${FRANJAS.map(([franja, texto]) => `<em>${texto}</em>${DIAS.map(([dia]) => `<span class="${que.get(`${dia}-${franja}`) ?? ''}"></span>`).join('')}`).join('')}</div><p class="que-es-cada-color">${cuenta.map(([cual, texto]) => `<span class="${cual}"></span>${texto}`).join(' ')}</p>`;
}
/** Lo que cambia en la semana y en la plata, antes de decidir. */
function asiQuedaria(vida, queda) {
  const era = combinacion(vida, vida.hoy); const sera = combinacion(vida, queda); const c = vida.carreras.find((x) => x.clave === queda.carrera); const faltaElegir = queda.estudio !== 'nada' && !c;
  const libres = ({ franjas }) => `${FRANJAS_DE_LA_SEMANA - franjas} de ${FRANJAS_DE_LA_SEMANA}`; const acciones = ({ acciones: n }) => plural(n, 'acción', 'acciones'); const gana = ({ paga }) => (paga.valor ? paga.texto : '$ 0');
  return `<div class="asi-quedaria"><h3>Así quedaría</h3><dl>${vida.entrenador ? cambio('Te lleva por semana', acciones(era), acciones(sera)) : cambio('Franjas libres', libres(era), libres(sera))}${cambio('Ganás por semana', gana(era), gana(sera))}${queda.estudio !== 'nada' && c ? cambio('Te recibís en', vida.hoy.estudio !== 'nada' && vida.hoy.carrera === c.clave ? cuantoFalta(c, vida.hoy.estudio) : cuantoFalta(c, queda.estudio), cuantoFalta(c, queda.estudio)) : ''}</dl>${vida.entrenador ? '' : semanaChica(sera)}${sera.aporte?.aviso ? `<p class="${sera.aporte.cambia === 'baja' ? 'ojo' : ''}"><b>${limpio(sera.aporte.aviso)}</b></p>` : ''}
    ${c && queda.estudio !== 'nada' && !vida.entrenador ? `<p><b>Con el título, de entrenador:</b> ${limpio(c.deEntrenador)}</p>` : ''}${queda.estudio === 'nada' && vida.hoy.estudio !== 'nada' ? '<p>La carrera queda en pausa: lo que hiciste no se pierde.</p>' : ''}
    <button class="tinta" data-a="cambiarVida" ${faltaElegir ? 'disabled' : ''}>${faltaElegir ? 'Elegí una carrera acá abajo' : 'Hacer el cambio'}</button></div>`;
}

export function estudioYTrabajo(vida, elegida) {
  if (vida.escuela) return `${datosAMano(aMano('Hoy', 'Escuela'))}<p class="nota">Desde los 18 elegís qué estudiar y si trabajás.</p>`;
  const queda = comoQueda(vida, elegida); const { hoy: h } = vida;
  const distinta = queda.estudio !== h.estudio || queda.trabajo !== h.trabajo || (queda.estudio !== 'nada' && queda.carrera !== h.carrera);
  return `${hoy(vida)}<h3>Cambiar</h3>${ritmos(vida, 'estudio', 'Estudiar', queda)}${ritmos(vida, 'trabajo', 'Trabajar', queda)}${porQueNoTrabaja(vida, queda)}
    ${queda.estudio === 'completo' || queda.trabajo === 'completo' ? '<p class="nota">Las dos cosas completas no entran en la semana.</p>' : ''}
    ${distinta ? asiQuedaria(vida, queda) : '<p class="nota">No cuesta nada y lo cambiás cuando quieras.</p>'}
    ${queda.estudio !== 'nada' ? `<div class="carreras" role="group" aria-label="Carrera">${vida.carreras.map((c) => carrera(c, queda.carrera, vida.entrenador)).join('')}</div>` : ''}`;
}
