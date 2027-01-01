// El patio de la escuelita y, abajo (en PC, al costado), cómo viene. Sin abrirla, el patio vacío y de qué se trata. El dibujo lo pone `dibujo.js`.

import { limpio } from '../../comun/objetos/piezas.js';
import { deLaSemana, losDias } from '../datos.js';

/** Desde cuántas semanas de plata para pagarla deja de ser para preocuparse. */
const POCAS = 4;

function sinAbrir({ abrir }) {
  return `<h2>Tu escuelita</h2><p>Clases gratis para chicos del barrio, pagadas por vos. No dejan plata: te hacen conocer en la zona y de ahí puede salir un chico con talento.</p>
    ${abrir.motivo ? `<p class="falta">${limpio(abrir.motivo)}</p>` : ''}<button class="tinta" data-a="abrir:volante">Completar el volante</button>`;
}

function elTalento({ id, nombre, edad, semanasParaDecidir }, cara) {
  return `<button class="aparecio" data-a="abrir:talento"><img src="${cara}" alt="" decoding="sync"><span><b>¡Mirá quién apareció!</b>${limpio(nombre)}, ${edad} años<small>Te ${semanasParaDecidir === 1 ? 'queda' : 'quedan'} ${deLaSemana(semanasParaDecidir)} para decidir</small></span></button>`;
}

function abierta({ escuelita: e, talento, pasaron, talentoCara }) {
  const alcanza = e.semanasQueAlcanza < POCAS ? ' class="falta"' : '';
  return `${talento ? elTalento(talento, talentoCara) : ''}
    <h2>${limpio(e.nombre)}</h2><p class="donde">${limpio(e.zona.nombre)} · ${losDias(e.dias)}</p>
    ${e.sinClases ? '<p class="falta">Esta semana no hubo clases: la cuenta quedó en rojo.</p>' : ''}
    <dl class="como-viene"><div><dt>Chicos</dt><dd>${e.chicos} <small>de ${e.lugares}</small></dd></div><div><dt>En el barrio</dt><dd>${limpio(e.renombre.texto)}</dd></div><div><dt>Por semana</dt><dd>${limpio(e.costoSemanal.texto)}<small${alcanza}>te alcanza para ${deLaSemana(e.semanasQueAlcanza)}</small></dd></div></dl>
    <div class="botones"><button class="tinta" data-a="abrir:clases">Las clases</button><button class="linea" data-a="abrir:pasaron">Los que pasaron (${pasaron.total})</button></div>`;
}

export const patio = (datos) => `<div class="patio-de-la-escuelita"><div class="tarjeta-del-patio">${datos.abierta ? abierta(datos) : sinAbrir(datos)}</div></div>`;
