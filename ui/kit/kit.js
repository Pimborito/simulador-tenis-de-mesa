// El kit de piezas del estilo MesaTV (v0.46): cada función devuelve un texto HTML. Todo lo que viene del motor pasa por
// `esc` para que un nombre con signos raros no rompa la pantalla. Las clases están en ui/estilo/mesatv.css.

export const esc = (valor) => String(valor ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const kick = (texto) => `<div class="kick cd">${esc(texto)}</div>`;
/** Un título grande: en PC cada línea va en un renglón ("Tu" / "semana") y en celular todo en uno solo ("Tu semana"). */
export const titulo = (lineas, { chico = false } = {}) => `<h1 class="titulo cd${chico ? ' chico' : ''}">${[].concat(lineas).map((l) => `<span class="l">${esc(l)}</span>`).join(' ')}</h1>`;
export const parrafo = (texto) => `<p class="par">${esc(texto)}</p>`;
export const dato = (rotulo, valor) => `<div class="dato"><div class="cap">${esc(rotulo)}</div><div class="valor mono">${esc(valor)}</div></div>`;
/** Un dato suelto o varios en fila. `clase` sirve para mostrarlos solo en PC ('solo-pc') o solo en celular ('solo-celu'). */
export const datos = (items, clase = '') => `<div class="datos ${clase}">${items.map(([r, v]) => dato(r, v)).join('')}</div>`;

/** Una barra fina de 0 a 100; `color` es 'menta' (por defecto), 'rojo' o 'naranja'. */
export function barrita(rotulo, valor, color = 'menta') {
  const ancho = Math.max(0, Math.min(100, valor));
  return `<div class="barrita ${color === 'menta' ? '' : color}"><div class="cabeza cap"><span>${esc(rotulo)}</span><span class="mono">${esc(valor)}</span></div><div class="riel"><div class="relleno" style="width:${ancho}%"></div></div></div>`;
}

/**
 * Algo que se toca. `destino` puede ser { ir: 'plantel' } (cambia de pantalla), { mensaje: {...} } (le pide algo al motor) o
 * null (en gris, todavía no se puede). Los datos viajan en atributos data-* y los lee el manejador de toques de la app.
 */
export function enlace(texto, destino, { clase = '' } = {}) {
  if (!destino) return `<span class="enlace gris ${clase}">${esc(texto)}</span>`;
  const atributos = destino.ir ? `data-ir="${esc(destino.ir)}"` : `data-mensaje='${esc(JSON.stringify(destino.mensaje))}'`;
  return `<button class="enlace ${clase}" ${atributos}>${esc(texto)}</button>`;
}

/** Una fila de aviso con luz roja o naranja, dos renglones y una etiqueta que lleva a la pantalla. */
export function fila({ urgente = false, titulo: principal, detalle, etiqueta, destino }) {
  const eti = destino ? `<button class="etiqueta cd" data-ir="${esc(destino.ir)}">${esc(etiqueta)}</button>` : `<span class="etiqueta cd gris">${esc(etiqueta)}</span>`;
  return `<div class="fila"><span class="luz${urgente ? ' urgente' : ''}"></span><div class="cuerpo"><div class="principal">${esc(principal)}</div><div class="secundario">${esc(detalle)}</div></div>${eti}</div>`;
}

export const bloque = (rotulo, contenido, clase = '') => `<section class="bloque ${clase}"><div class="rotulo cd">${esc(rotulo)}</div>${contenido}</section>`;

/** La barra de arriba: menú con su aviso, marca, fecha y, a la derecha, volver o el nombre del entrenador. */
export function barraSuperior({ fecha, fechaCorta, avisos, entrenador }, { volver = null } = {}) {
  const insignia = avisos ? `<span class="insignia">${esc(avisos)}</span>` : '';
  const derecha = volver
    ? `<button class="volver cd" data-ir="${esc(volver)}">VOLVER</button>`
    : `<span class="cd">${esc(entrenador.corto)}</span><span class="punto"></span>`;
  return `<div class="barra"><button class="menu" data-menu="abrir" aria-label="Menú">☰${insignia}</button>`
    + `<div class="logo"><b class="cd">M</b><span class="cd">MESA<em>TV</em></span></div>`
    + `<span class="fecha cd"><span class="larga">${esc(fecha)}</span><span class="corta">${esc(fechaCorta)}</span></span><span class="derecha">${derecha}</span></div>`;
}

/** El ticker de abajo: `items` es null antes de la primera semana jugada y [] si la semana no trajo novedades. */
export function ticker(items) {
  const texto = items === null ? 'Todavía no se jugó la semana' : items.length ? items.map(esc).join(' · ') : 'Sin novedades en el circuito esta semana';
  return `<div class="ticker"><span class="rotulo cd">EL CIRCUITO</span><span class="items">${texto}</span></div>`;
}

/** El menú de secciones (una capa): lo que ya tiene pantalla se toca; lo demás queda en gris. */
export function menuDeSecciones(secciones, avisos) {
  const opciones = secciones.map((s) => {
    const cuenta = s.clave === 'inicio' && avisos ? `<span class="cuenta cd">${esc(avisos)}</span>` : '';
    return s.destino
      ? `<button class="opcion cd" data-ir="${esc(s.destino)}">${esc(s.nombre)}${cuenta}</button>`
      : `<span class="opcion cd gris">${esc(s.nombre)}</span>`;
  }).join('');
  return `<div class="capa" id="menu-capa"><button class="cerrar cd" data-menu="cerrar">CERRAR</button>${kick('El menú')}<div class="opciones" style="margin-top:18px">${opciones}</div></div>`;
}

/**
 * El selector del plan del time-out: dos filas ("Al empezar", "Si pierde") con las opciones como enlaces; la elegida va
 * marcada. `id` es el alumno (null = todos). Queda abierto si ya hay algo elegido esta semana.
 */
export function selectorDePlan({ id, inicialClave, siPierdeClave, opciones, abierto, idDelPanel }) {
  const fila = (rotulo, cuando, elegida) => `<div class="cap">${esc(rotulo)}</div><div class="opciones">${opciones.map((o) => enlace(o.nombre, { mensaje: { tipo: 'plan', id, cuando, plan: o.clave } }, { clase: o.clave === elegida ? 'sel' : '' })).join('')}</div>`;
  return `<div class="panel-plan${abierto ? ' abierto' : ''}" id="${esc(idDelPanel)}">${fila('Al empezar', 'inicial', inicialClave)}${fila('Si pierde', 'siPierde', siPierdeClave)}</div>`;
}

/** El enlace que abre o cierra un panel (data-alternar); el rótulo de abierto es el que se ve mientras está abierto. */
export const abrirPanel = (rotulo, idDelPanel, abierto) => `<button class="enlace" data-alternar="${esc(idDelPanel)}" data-rotulo="${esc(rotulo)}" data-abierto="Cerrar">${esc(abierto ? 'Cerrar' : rotulo)}</button>`;

/** Un panel que se abre y se cierra con su enlace (abrirPanel); cerrado no se ve. */
export const panel = (idDelPanel, contenido, abierto = false) => `<div class="panel${abierto ? ' abierto' : ''}" id="${esc(idDelPanel)}">${contenido}</div>`;
