// Cómo estoy: los cinco estados, los avisos y la ficha médica; en el cuerpo, la zona que duele.

import { mayuscula, plural } from '../datos.js';
import { enElCuerpo } from '../../comun/persona/persona.js';
import { aMano, datosAMano, limpio } from '../../comun/objetos/piezas.js';

const VUELTA = 2 * Math.PI * 42;
const semanas = (n) => plural(n, 'semana', 'semanas');

export const energiaDe = ({ estados }) => estados.find((e) => e.clave === 'energia');
export const esferaDelReloj = ({ valor, tono }) => `<span class="esfera"><svg class="aro ${tono}" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42"/><circle class="lleno" cx="50" cy="50" r="42" stroke-dasharray="${(VUELTA * valor) / 100} ${VUELTA}" transform="rotate(-90 50 50)"/></svg><b>${valor}</b></span>`;

/** Dónde cae cada zona sobre el cuerpo entero de un joven diestro, de 0 a 1: la muñeca, el codo y el hombro son los del brazo de la paleta. En un zurdo se dan vuelta (`estilos/estado.css`). */
const ZONAS = { Muñeca: [0.4, 0.51], Codo: [0.23, 0.56], Hombro: [0.27, 0.45], Tobillo: [0.66, 0.88], Aductor: [0.52, 0.68], Otra: [0.52, 0.55] };

/** La marca sobre la zona lesionada, con cuánto falta. */
export function dondeDuele({ lesion, volviendo, edad }) {
  const que = lesion ?? volviendo; if (!que) return '';
  const [x, y] = enElCuerpo(edad, ZONAS[mayuscula(que.zona ?? 'otra')] ?? ZONAS.Otra).map((v) => v.toFixed(3));
  return `<button class="duele ${lesion ? 'mal' : 'medio'}" data-a="parte:lesiones" style="--x:${x};--y:${y}"><i></i><b>${lesion ? `${limpio(mayuscula(que.zona))}<br>${semanas(que.semanasRestantes)}` : 'Volviendo'}</b></button>`;
}

/** `deAlumno`: la mira su entrenador. */
export function fichaMedica({ lesion, volviendo }, { deAlumno = false } = {}) {
  if (lesion) return `<p class="sello mal">Lesionado</p>${datosAMano(aMano('Zona', mayuscula(lesion.zona)), aMano('Gravedad', mayuscula(lesion.gravedad)), aMano('Falta', semanas(lesion.semanasRestantes)))}<p class="nota">${deAlumno ? 'Hasta que se recupere, no entrena ni juega.' : 'Hasta que te recuperes, los entrenamientos pasan a descanso.'}</p>`;
  if (volviendo) return `<p class="sello medio">Volviendo</p>${volviendo.semanasRestantes ? datosAMano(aMano('Con cuidado', `${semanas(volviendo.semanasRestantes)} más`)) : ''}<p class="nota">${deAlumno ? 'Ya puede entrenar' : 'Ya podés entrenar'}, pero una recaída es más fácil.</p>`;
  return `<p class="sello bien">Apto</p><p class="nota">Sin lesiones. ${deAlumno ? 'Puede' : 'Podés'} entrenar y jugar.</p>`;
}
const proteccion = (n) => (n ? `Te cuida ${semanas(n)} más` : 'No fuiste hace poco');

/** Los estados con su barra. */
export const medidores = (estados) => `<ul class="estados">${estados.map((e) => `<li class="${e.tono}"><span>${e.nombre}</span><span class="medidor"><span style="width:${e.valor}%"></span></span><i>${e.valor}</i></li>`).join('')}</ul>`;

export function comoEstoy(d) {
  const avisos = d.avisos.map((a) => `<li class="${a.urgente ? 'urgente' : ''}"><b>${limpio(a.titulo)}</b>${limpio(a.detalle)}</li>`).join('');
  return `<h2 data-parte="estado">Cómo estoy</h2>${medidores(d.estados)}${avisos ? `<ul class="avisos">${avisos}</ul>` : ''}
    <h2 data-parte="lesiones">Ficha médica</h2>${fichaMedica(d)}<h3>Lo que me cuida</h3>${datosAMano(aMano('Kinesiología', proteccion(d.proteccion.kine)), aMano('Nutrición', proteccion(d.proteccion.nutri)))}<h3>Historia</h3>${datosAMano(aMano('Lesiones en la carrera', d.lesiones || 'Ninguna'))}`;
}
