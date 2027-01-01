// El papel de cada cosa de la repisa cuando se saca: la pareja, los hijos, la ecografía y la casa.

import { deCerca, limpio, renglon } from '../../comun/objetos/piezas.js';
import { ecografia, retrato } from './cuadro.js';
import { notaDeLaCasa } from './repisa.js';

const grande = (contenido) => `<div class="objeto">${contenido}</div>`;

/** Qué lo sube y qué lo baja, según la etapa. */
const COMO_SE_CUIDA = {
  jugador: 'Una semana sin ningún momento juntos los aleja un poco. Con uno sube de a poco; con dos, más.',
  entrenador: 'Darles la semana vale por dos momentos, y unas vacaciones, por tres. Una semana sin nada los aleja un poco.',
};
const EN_CRISIS = { pareja: 'Si sigue así, lo va a querer hablar: puede terminar en separación.', hijo: 'Casi no te ve, y se nota.' };

const barra = ({ relacion, clase, estado }) => `<div class="como-estan ${clase}"><b>${estado}</b><span role="meter" aria-valuenow="${relacion}" aria-valuemin="0" aria-valuemax="100" aria-label="Cómo están"><i style="width:${relacion}%"></i></span></div>`;

/** Lo de esta semana: el jugador lo arma en su cuaderno; el entrenador lo decide acá. */
function estaSemana({ etapa, va, veces, puede }) {
  if (etapa === 'jugador') {
    const cuanto = va ? `En tu semana hay ${veces === 1 ? '1 momento' : `${veces} momentos`} en familia.` : 'En tu semana no hay ningún momento en familia.';
    return `<section class="esta-semana ${va ? 'va' : ''}"><h3>Esta semana</h3><p>${cuanto}</p><button class="${va ? 'linea' : 'tinta'}" data-a="cuaderno">${va ? 'Ver mi semana' : 'Anotarlo en mi semana'}</button></section>`;
  }
  const texto = va ? 'Les vas a dar tiempo esta semana.' : 'Todavía no les hiciste un lugar esta semana.';
  const boton = va ? '<button class="linea" data-a="familia:no">Mejor no</button>' : `<button class="tinta" data-a="familia:si" ${puede ? '' : 'disabled'}>Darles tiempo · 1 acción</button>`;
  return `<section class="esta-semana ${va ? 'va' : ''}"><h3>Esta semana</h3><p>${texto}${!va && !puede ? ' No te quedan acciones.' : ''}</p>${boton}</section>`;
}

export function papelDePersona(p, tiempo) {
  const cual = p.quien === 'pareja' ? 'pareja' : 'hijo';
  return deCerca(grande(retrato(p)), `<h2>${limpio(p.nombre)}</h2><p class="nota">${p.parentesco}</p>${barra(p)}
    ${p.enCrisis ? `<p class="ojo">${EN_CRISIS[cual]}</p>` : ''}<p class="como-se-cuida">${COMO_SE_CUIDA[tiempo.etapa]}</p>${estaSemana(tiempo)}`, 'de-familia');
}

export const papelDelEmbarazo = ({ faltan, semanas, licencia, sinLugar }) => deCerca(grande(ecografia()), `<h2>En camino</h2>
  <p class="nota">${faltan ? `Faltan ${semanas}` : 'Puede llegar en cualquier momento'}</p>
  ${licencia ? `<p>${limpio(licencia)}.</p>` : ''}
  ${sinLugar ? '<p class="ojo">Cuando llegue no va a haber lugar en casa.</p><button class="linea" data-a="abrir:casa">Ver la casa</button>' : '<p class="como-se-cuida">En casa hay lugar para recibirlo.</p>'}`, 'de-familia');

/** La plata no se parte entre el signo y el número. */
const entera = (texto) => texto.replace('$ ', '$\u00a0');
const monto = ({ precio, porSemana }) => (precio.valor ? entera(precio.texto) : `${entera(porSemana.texto)} por semana`);

function lugar({ hijosEnCasa, falta, sumar }, entran) {
  const puedeVerse = sumar.puede || falta;
  return `<dl class="datos">${renglon('Chicos viviendo con vos', hijosEnCasa)}${renglon('Lugar en casa', entran)}</dl>
    ${falta ? '<p class="ojo">Están apretados: suma estrés todas las semanas.</p>' : ''}
    ${puedeVerse ? `<section class="asi-quedaria"><h3>${falta ? 'Hacer lugar' : 'Sumar un lugar'}</h3><p><b>${limpio(sumar.texto)}</b> · ${monto(sumar)}</p>${sumar.puede ? '<button class="tinta" data-a="sumar">Hacerlo</button>' : `<p class="ojo">${limpio(sumar.motivo)}.</p>`}</section>` : ''}`;
}

const arreglo = (a) => (a ? `<section class="asi-quedaria"><h3>Arreglo pendiente</h3><p>Hay que arreglar algo de la casa: <b>${entera(a.costo.texto)}</b>. Hasta pagarlo no descansás mejor ahí.</p>${a.puede ? '<button class="tinta" data-a="arreglar">Arreglarlo</button>' : `<p class="ojo">${limpio(a.motivo)}.</p>`}</section>` : '');

export const papelDeLaCasa = (casa) => deCerca(grande(`<span class="de-la-casa">${notaDeLaCasa(`<span>${limpio(casa.vivienda)}</span>`)}</span>`),
  `<h2>La casa</h2><p class="nota">${limpio(casa.vivienda)}</p>${arreglo(casa.arreglo)}${lugar(casa.lugar, casa.entran.replace(/^Entran? /, ''))}
  <p class="como-se-cuida">Comprar o vender la casa está en Mis ahorros.</p><button class="linea" data-a="ahorros">Ir a Mis ahorros</button>`, 'de-familia');
