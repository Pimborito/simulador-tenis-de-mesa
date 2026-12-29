// Lo que se ve en el panel de pruebas. No sabe de dónde salen los datos ni qué hace cada botón.
import { limpio } from '../objetos/piezas.js';
import { SITUACIONES } from './situaciones.js';

const SOLAPAS = { empezar: 'Empezar', cambiar: 'Cambiar', adelantar: 'Adelantar', provocar: 'Provocar' };
/** Las situaciones que arma el motor de la etapa de entrenador. `porRetirarse` espera a que esté la pantalla del final. */
const DE_ENTRENADOR = new Set(['ayudante', 'principal', 'clubPropio', 'porRetirarse']); const SIN_PANTALLA = new Set(['porRetirarse']);

const caso = ({ accion, texto, detalle = '', apagado = false, elegido }) => `<button class="caso" ${apagado ? 'disabled' : `data-prueba="${limpio(accion)}"`}${elegido ? ' aria-current="true"' : ''}>${limpio(texto)}${detalle && `<small>${limpio(detalle)}</small>`}</button>`;
const CERRAR = '<button class="borde" data-prueba="cerrar">Cerrar</button>';
const dicho = (nota) => (nota ? `<p class="dicho ${nota.mal ? 'mal' : ''}" role="status">${limpio(nota.texto)}</p>` : '');
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

export const pedirClave = `<form data-forma="clave"><h2>Clave</h2><input name="clave" type="text" aria-label="Clave" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="go"><p class="mal" role="alert"></p><button class="oro">Entrar</button></form>${CERRAR}`;

/** Con qué empezar una vida de prueba: una situación o la copia de una vida. */
function empezar({ enPrueba, guardada, vidas, situaciones }) {
  const deJugador = situaciones.filter((s) => !DE_ENTRENADOR.has(s.clave)); const deEntrenador = situaciones.filter((s) => DE_ENTRENADOR.has(s.clave));
  const nueva = (s) => caso({ accion: `situacionNueva:${s.clave}`, texto: s.texto, detalle: s.descripcion, apagado: SIN_PANTALLA.has(s.clave) });
  return `${guardada && !enPrueba ? `<button class="oro" data-prueba="seguir">Seguir la de prueba<small>${limpio(guardada.nombre)}, semana ${guardada.semana} de ${guardada.anio}</small></button>` : ''}
    <h3>Situaciones</h3>${guardada ? '<p>Reemplaza la vida de prueba que tenés.</p>' : ''}${SITUACIONES.map((s) => caso({ accion: `situacion:${s.clave}`, texto: s.nombre, detalle: s.texto })).join('')}${deJugador.map(nueva).join('')}
    ${vidas.length ? `<h3>Copia de una vida tuya</h3>${vidas.map((v) => caso({ accion: `copia:${v.lugar}`, texto: `Probar con ${v.nombre}`, detalle: `Semana ${v.semana} de ${v.anio}` })).join('')}` : ''}
    <h3>De entrenador</h3>${deEntrenador.map(nueva).join('')}
    <button class="borde" data-prueba="apagar">Apagar las pruebas en este equipo</button>`;
}

const enNumero = (n) => Number(n).toLocaleString('es-AR');
export const enPesos = (n) => `${n < 0 ? '-' : ''}$ ${enNumero(Math.abs(n))}`;
/** El valor de hoy de algo que se puede cambiar, escrito. */
function valorDe({ tipo, valor, textos, opciones }) {
  if (tipo === 'lesion') return valor ? `${opciones.zonas.find((z) => z.clave === valor.zona).texto}, ${plural(valor.semanas, 'semana', 'semanas')}` : 'Ninguna';
  if (valor === null) return 'No figura'; if (tipo === 'opcion') return opciones.find((o) => o.clave === valor)?.texto ?? 'Ninguno';
  return textos?.valor ?? enNumero(valor);
}
const elegir = (nombre, texto, opciones, elegida) => `<label>${texto}<select name="${nombre}">${opciones.map((o) => `<option value="${limpio(o.clave)}" ${o.max ? `data-min="${o.min}" data-max="${o.max}"` : ''} ${o.clave === elegida ? 'selected' : ''}>${limpio(o.texto)}</option>`).join('')}</select></label>`;
const numero = (nombre, texto, { valor, min, max }) => `<label>${texto}<input name="${nombre}" type="number" step="1" min="${min}" max="${max}" value="${valor ?? ''}" required enterkeyhint="done"></label>`;
const CORTO = 100; // hasta acá se elige también corriendo la barra

/** Con qué se cambia cada tipo de cosa. */
const FORMAS = {
  numero(c) {
    const limites = c.textos ? `De ${c.textos.min} a ${c.textos.max}` : `De ${enNumero(c.min)} a ${enNumero(c.max)}`;
    return `${numero('valor', limites, c)}${c.max - c.min <= CORTO ? `<input class="barra" type="range" min="${c.min}" max="${c.max}" value="${c.valor ?? c.min}" aria-label="${limpio(c.texto)}">` : ''}${c.textos ? `<output>${c.textos.valor}</output>` : ''}`;
  },
  opcion: (c) => elegir('valor', 'Elegí', c.opciones, c.valor),
  lesion({ valor, opciones: { zonas, gravedades } }) {
    const g = gravedades.find((x) => x.clave === valor?.gravedad) ?? gravedades[0];
    return `<div class="de-a-dos">${elegir('zona', 'Zona', zonas, valor?.zona)}${elegir('gravedad', 'Gravedad', gravedades, g.clave)}</div>${numero('semanas', 'Semanas', { valor: valor?.semanas ?? g.min, min: g.min, max: g.max })}${valor ? '<button class="borde" type="button" data-prueba="sanar">Sacarle la lesión</button>' : ''}`;
  },
};
function campo(c, abierto) {
  const esta = c.clave === abierto; const boton = `<button class="dato" ${c.puede ? `data-prueba="abrir:${c.clave}" aria-expanded="${esta}"` : 'disabled'}><span>${limpio(c.texto)}</span><b>${limpio(valorDe(c))}</b>${c.puede ? '' : `<small>${limpio(c.motivo)}</small>`}</button>`;
  return esta ? `${boton}<form class="cambio" data-forma="cambiar:${c.clave}">${FORMAS[c.tipo](c)}${c.nota ? `<p>${limpio(c.nota)}.</p>` : ''}<button class="oro">Cambiar</button></form>` : boton;
}
const cambiar = ({ prueba: { grupos }, abierto }) => grupos.map((g) => `<h3>${limpio(g.texto)}</h3><div class="datos">${g.campos.map((c) => campo(c, abierto)).join('')}</div>`).join('');

const adelantar = ({ prueba: { hechos }, hoy }) => `<p>Pasa solo, decidiendo por vos y sin partidos en vivo. Vas por la ${limpio(hoy.texto)}.</p>
  <h3>Hasta que pase algo</h3>${hechos.map((h) => caso({ accion: `hasta:${h.clave}`, texto: h.texto, detalle: h.cuando.texto })).join('')}
  <h3>Hasta una edad</h3><form class="en-fila" data-forma="edad">${numero('edad', 'Años', { valor: hoy.edad + 1, min: hoy.edad + 1, max: 75 })}<button class="borde">Adelantar</button></form>
  <h3>Hasta una semana</h3><form class="en-fila" data-forma="semana">${numero('semana', 'Semana', { valor: hoy.semana, min: 1, max: 52 })}${numero('anio', 'Año', { valor: hoy.anio + 1, min: hoy.anio, max: hoy.anio + 60 })}<button class="borde">Adelantar</button></form>`;

/** Mientras pasan las semanas. `avance`: lo del motor, o `null` hasta que llega el primero. */
export const adelantando = ({ avance, total, hoy }) => `<h2>Adelantando</h2><p>${avance ? `Hasta la ${limpio(avance.texto.replace('S', 's'))}` : 'Empezando…'}</p>
  <div class="cuanto" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(100 * (avance ? 1 - avance.faltan / total : 0))}" style="--n:${avance ? 1 - avance.faltan / total : 0}"><i></i></div>
  <p class="faltan">${avance ? `Vas por la ${limpio(hoy)}. ${avance.faltan === 1 ? 'Falta' : 'Faltan'} ${plural(avance.faltan, 'semana', 'semanas')}.` : '&nbsp;'}</p><button class="oro" data-prueba="cortar">Cortar acá</button>`;

const algo = (x, elegido) => caso({ accion: `sale:${x.clave}`, texto: x.texto, detalle: x.puede ? '' : x.motivo, apagado: !x.puede, elegido: x.clave === elegido });
function lista(titulo, cosas, elegido) {
  const [si, no] = [cosas.filter((x) => x.puede), cosas.filter((x) => !x.puede)];
  return `<section><h3>${titulo}</h3>${si.map((x) => algo(x, elegido)).join('')}${no.length ? `<details><summary>Hoy no se pueden (${no.length})</summary>${no.map((x) => algo(x)).join('')}</details>` : ''}</section>`;
}
function provocar({ prueba: { provocar: { elegido, frenos, eventos } }, hoy }) {
  const cual = [...frenos, ...eventos].find((x) => x.clave === elegido);
  return `${cual ? `<div class="va-a-salir"><p>Sale al terminar la semana:</p><b>${limpio(cual.texto)}</b><button class="oro" data-prueba="jugarla">Ir ${hoy.etapa === 'jugador' ? 'al cuaderno' : 'a la planilla'} a jugarla</button><button class="borde" data-prueba="sale:">No, sacarlo</button></div>` : '<p>Elegí qué querés que salga al terminar la semana que juegues.</p>'}
    <input class="buscar" type="search" placeholder="Buscar" aria-label="Buscar" autocomplete="off" enterkeyhint="search">${lista('Avisos y decisiones', frenos, elegido)}${lista('Eventos de la vida', eventos, elegido)}<p class="nada" hidden>No hay nada con ese nombre.</p>`;
}

const VISTAS = { empezar, cambiar, adelantar, provocar };
/**
 * El panel. Las solapas de cambiar, adelantar y provocar están solo con la vida de prueba abierta.
 * @param {{ solapa: string, enPrueba: boolean, guardada: object|null, vidas: object[], situaciones: object[], prueba: object|null, hoy: object|null, abierto: string|null, nota: { texto: string, mal?: boolean }|null }} d `prueba`: la pantalla `vidaDePrueba`; `abierto`: lo que se está por cambiar
 */
export const panel = (d) => `<div class="arriba"><h2>Pruebas</h2><button class="cerrar" data-prueba="cerrar" aria-label="Cerrar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
  ${d.enPrueba ? `<div class="solapas-de-prueba" role="group" aria-label="Qué hacer">${Object.entries(SOLAPAS).map(([clave, texto]) => `<button data-prueba="solapa:${clave}" aria-pressed="${clave === d.solapa}">${texto}</button>`).join('')}</div>` : ''}</div>
  ${dicho(d.nota)}${d.solapa === 'empezar' ? '<p>Todo pasa en una vida aparte, que se guarda sola. Las tuyas no se tocan.</p>' : ''}${VISTAS[d.solapa](d)}`;
