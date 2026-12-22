// Lo que comparten las vistas: cómo se escribe el HTML sin que un texto del juego lo rompa, los íconos y las dos columnas.

const ENTIDADES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const limpio = (texto) => String(texto ?? '').replace(/[&<>"]/g, (c) => ENTIDADES[c]);

const TRAZOS = {
  cerrar: 'M6 6l12 12M18 6L6 18', volver: 'M15 5l-7 7 7 7', bien: 'M5 12.5l4.5 4.5L19 7.5', avion: 'M3 13l18-8-6 16-3.5-6.5zM11.5 14.5L21 5', calendario: 'M4 6h16v14H4zM4 10.5h16M8 3v5M16 3v5',
  grupo: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20c.5-4 3-6 6.5-6s6 2 6.5 6M16 4.5a3.3 3.3 0 010 6.300M18 14.5c2 .8 3.2 2.5 3.5 5.500', plata: 'M3 6h18v12H3zM12 14.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z',
};
export const icono = (cual) => `<svg class="icono" viewBox="0 0 24 24" aria-hidden="true"><path d="${TRAZOS[cual]}"/></svg>`;

/** Lista a la izquierda y detalle a la derecha; en el celular se ve una de las dos. */
export const dosColumnas = (lista, detalle) => `<div class="lista">${lista}</div><article class="detalle" tabindex="-1">${detalle}</article>`;
/** Una sección abierta sobre el escritorio. Cerrarla vuelve a los afiches. */
export const ventana = (titulo, contenido) => `<section class="ventana"><header><b>${titulo}</b><button class="cerrar" data-a="pestana:semana" aria-label="Cerrar">${icono('cerrar')}</button></header><div class="contenido">${contenido}</div></section>`;
export const volver = (texto) => `<button class="volver" data-a="volver">${icono('volver')}${limpio(texto)}</button>`;
export const portada = (imagen, sello = '') => `<div class="portada" style="background-image:url(${imagen});background-position:center 58%">${sello}</div>`;
export const vacio = (titulo, texto) => `<div class="vacio"><h2>${titulo}</h2><p>${texto}</p></div>`;
