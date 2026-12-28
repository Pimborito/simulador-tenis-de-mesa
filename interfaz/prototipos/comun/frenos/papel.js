// El papel de "¿Qué te frena?": qué para a "Hasta que pase algo". Cada etapa trae sus opciones y lo que frena siempre.

const MAXIMOS = [4, 8, 12];

const llave = ({ clave, nombre, detalle }, elegidos) => `<button class="freno-opcion" role="switch" aria-checked="${elegidos[clave]}" data-a="freno:${clave}"><span>${nombre}${detalle ? `<small>${detalle}</small>` : ''}</span><i class="freno-llave"></i></button>`;

/**
 * @param {Array<{ clave: string, nombre: string, detalle?: string }>} opciones lo que se puede apagar
 * @param {object} elegidos cada clave encendida o no, y `maximo`
 * @param {{ siempre: string[], boton?: string }} op los párrafos de lo que frena siempre y la clase del botón de la etapa
 */
export const papelDeFrenos = (opciones, elegidos, { siempre, boton = 'goldbtn' }) => `<section class="papel-de-frenos" role="dialog" aria-label="Qué te frena"><h2>¿Qué te frena?</h2><h3>Elegís vos</h3>${opciones.map((o) => llave(o, elegidos)).join('')}
  <div class="freno-opcion"><span>Semanas como máximo</span><span class="freno-maximos">${MAXIMOS.map((n) => `<button aria-pressed="${n === elegidos.maximo}" data-a="maximo:${n}">${n}</button>`).join('')}</span></div>
  <h3>Frena siempre</h3>${siempre.map((t) => `<p>${t}</p>`).join('')}<button class="${boton} listo" data-a="sacarPapel">Listo</button></section>`;

/** Pone al día las llaves sin rehacer el papel. */
export function marcarFrenos(papel, elegidos) {
  for (const b of papel.querySelectorAll('[data-a^="freno:"]')) b.setAttribute('aria-checked', elegidos[b.dataset.a.slice(6)]);
  for (const b of papel.querySelectorAll('[data-a^="maximo:"]')) b.setAttribute('aria-pressed', Number(b.dataset.a.slice(7)) === elegidos.maximo);
}
