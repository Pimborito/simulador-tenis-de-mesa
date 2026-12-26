// Lo que comparten las vistas: cómo se escribe el HTML sin que un texto del juego lo rompa, los íconos, el afiche y la forma de ver algo de cerca.

const ENTIDADES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const limpio = (texto) => String(texto ?? '').replace(/[&<>"]/g, (c) => ENTIDADES[c]);

export const vacio = (titulo, texto) => `<div class="vacio"><h2>${titulo}</h2><p>${texto}</p></div>`;
/** Un renglón escrito a mano en una ficha. */
export const aMano = (que, valor) => (valor ? `<div><dt>${que}</dt><dd>${limpio(valor)}</dd></div>` : '');
export const datosAMano = (...renglones) => `<dl class="datos-a-mano">${renglones.join('')}</dl>`;
export const sello = (cae, dice = 'Anotado') => `<b class="sello ${cae ? 'cae' : ''} ${dice.length > 7 ? 'largo' : ''}">${dice}</b>`;

/** @param {object} cartel lo que devuelve `cartelDe` @param {{ etiqueta?: string, atributos?: string, clase?: string, pie?: string, encima?: string }} como */
export function afiche(cartel, { etiqueta = 'div', atributos = '', clase = '', pie = '', encima = '' } = {}) {
  return `<${etiqueta} class="afiche ${cartel.clase} ${clase}" ${atributos}><span class="papel" style="background-image:url(${cartel.imagen})">
    ${cartel.escudo ? `<span class="escudo-del-equipo">${cartel.escudo}</span>` : ''}<span class="titular">${cartel.antes ? `<i>${limpio(cartel.antes)}</i>` : ''}<b>${limpio(cartel.titulo)}</b>${cartel.bajada ? `<i class="bajada">${limpio(cartel.bajada)}</i>` : ''}</span>
    <span class="pie"><span>${limpio(cartel.cuando)}</span><span>${limpio(pie)}</span></span></span>${encima}</${etiqueta}>`;
}

/** Una pieza en grande (afiche o pasaje) y al lado su papel. En el celular, uno abajo del otro. */
export const deCerca = (volverA, pieza, papel) => `<article class="detalle de-cerca" tabindex="-1">
  <button class="volver" data-a="volver"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>${volverA}</button>${pieza}<div class="ficha">${papel}</div></article>`;
