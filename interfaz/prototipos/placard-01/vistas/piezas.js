// Lo que comparten las vistas: cómo se escribe el HTML sin que un texto del juego lo rompa, y la forma de mirar un objeto de cerca.

const ENTIDADES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const limpio = (texto) => String(texto ?? '').replace(/[&<>"]/g, (c) => ENTIDADES[c]);

export const foto = (nombre) => `<img class="objeto" src="imagenes/${nombre}.webp" alt="">`;
/** Un renglón impreso con el dato escrito a mano. */
export const aMano = (que, valor) => (valor || valor === 0 ? `<div><dt>${que}</dt><dd>${limpio(valor)}</dd></div>` : '');
export const datosAMano = (...renglones) => `<dl class="datos">${renglones.join('')}</dl>`;

/** El objeto en grande y, al lado, su papel. En el celular, uno abajo del otro. */
export const deCerca = (objeto, papel, clase) => `<button class="volver" data-a="volver"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>Guardar</button>
  <div class="vitrina">${objeto}</div><article class="papel ${clase}">${papel}</article>`;

/** Los atributos de un objeto: barra pintada con lápiz, el mejor en un círculo y el más flojo subrayado. */
export function atributosAMano(atributos) {
  const marca = (a) => (a.mejor ? '<svg class="circulo" viewBox="0 0 60 40" preserveAspectRatio="none" aria-hidden="true"><path d="M47 6C30-1 6 4 4 19c-2 15 24 20 40 14C62 26 58 8 34 4"/></svg>' : '');
  return `<ul class="atributos">${atributos.map((a) => `<li class="${a.flojo ? 'flojo' : ''}"><span class="nombre"><span>${limpio(a.nombre)}</span>${a.subio ? '<i class="subio" title="Subió la semana pasada">▲</i>' : ''}</span>
    <span class="barra"><span style="width:${a.valor}%"></span></span><b>${a.valor}${marca(a)}</b></li>`).join('')}</ul>
    <p class="referencias">${atributos.some((a) => a.subio) ? '<span><i class="subio">▲</i> subió la semana pasada</span>' : ''}<span class="lo-mejor">lo mejor</span><span class="a-trabajar">a trabajar</span></p>`;
}
