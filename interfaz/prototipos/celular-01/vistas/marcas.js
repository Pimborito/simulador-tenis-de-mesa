// Las marcas que le pagan: cada contrato es una conversación.

import { limpio } from '../../comun/objetos/piezas.js';
import { plural } from '../datos.js';

const ESCALONES = { comercio: 'Comercio del barrio', marcaNacional: 'Marca nacional', marcaGlobal: 'Marca global' };
const COLORES = ['#b8590f', '#1c5f8e', '#8f1636', '#14705f', '#4a3a7c', '#c23b5a'];
/** El color de cada marca, sin repetir entre las que están a la vista. */
const coloresDe = (marcas) => new Map(marcas.map((m, i) => [m, COLORES[i % COLORES.length]]));
let colores = new Map(); // el de cada una, mientras se dibuja
const logo = (marca) => `<span class="logo" style="background:${colores.get(marca)}">${limpio(marca.split(' ').slice(0, 2).map((p) => p[0]).join('').toUpperCase())}</span>`;
const pide = (n) => plural(n, 'publicación', 'publicaciones');
const POR_VENCER = 8;

/** Lo publicado y lo que falta en este mes, y cuánto queda para llegar. */
const cuantasLleva = ({ publicacionesPedidas: pedidas, cumplimiento: v }) => (v.hechas >= pedidas ? 'Este mes ya cumpliste' : `Llevás ${v.hechas} de ${pide(pedidas)}`);
const cuantoQueda = ({ semanas }) => (semanas === null ? '' : semanas === 1 ? 'Es la última semana' : `Quedan ${semanas} semanas`);
const puntos = ({ publicacionesPedidas: pedidas, cumplimiento: v }) => `<span class="puntos" aria-hidden="true">${Array.from({ length: pedidas }, (_, i) => `<i class="${i < v.hechas ? 'hecho' : ''}"></i>`).join('')}</span>`;
const fila = (c) => `<button class="chat" data-a="marca:${c.id}">${logo(c.marca)}<span><b>${limpio(c.marca)}</b><small>${c.pagoSemanal} por semana</small><small class="${c.cumplimiento.aviso ? 'apurado' : ''}">${c.cumplimiento.aviso ? 'Última semana: ' : ''}${c.cumplimiento.aviso ? cuantasLleva(c).toLowerCase() : cuantasLleva(c)}</small>${puntos(c)}</span><em class="${c.semanasRestantes <= POR_VENCER ? 'por-vencer' : ''}">${c.semanasRestantes} sem.</em></button>`;
const globo = (texto, mio = false) => `<p class="globo ${mio ? 'mio' : ''}">${texto}</p>`;

/** Cómo viene este mes, dicho por la marca. */
function estado(c) {
  const v = c.cumplimiento; if (v.semanas === null) return ''; if (v.aviso) return `${v.faltan > v.sinCubrir ? globo(`${cuantasLleva(c)}, y ya tenés ${v.faltan - v.sinCubrir} más en la semana.`) : ''}<p class="globo apurado">${limpio(v.aviso).replaceAll('$ ', '$\u00a0')}</p><button class="fuerte" data-a="publicar">Publicar esta semana</button>`;
  const cubierto = v.hechas < c.publicacionesPedidas && !v.sinCubrir ? ' Con lo que ya está planeado, llegás.' : '';
  return globo(`${cuantasLleva(c)}. ${v.hechas >= c.publicacionesPedidas ? '¡Gracias!' : `${cuantoQueda(v)}.${cubierto}`}${v.faltas ? ' Ojo: el mes pasado no cumpliste, y con otra falta se corta.' : ''}${puntos(c)}`);
}
function conversacion(c, { confirma }) {
  return `<section class="charla"><div class="quien-es">${logo(c.marca)}<b>${limpio(c.marca)}</b><small>${ESCALONES[c.escalon] ?? 'Marca'}</small></div>
    ${globo('¡Hola! Te dejamos por escrito lo que arreglamos.')}${globo(`Te pagamos <b>${c.pagoSemanal}</b> por semana.`)}${globo(`Vos nos hacés <b>${pide(c.publicacionesPedidas)}</b> por mes. Si no llegás hay multa, y a la segunda seguida se corta.`)}${globo(`Nos quedan <b>${plural(c.semanasRestantes, 'semana', 'semanas')}</b> juntos. Si seguís con la misma fama, renovamos.`)}${globo('Dale, cuenten conmigo.', true)}${estado(c)}</section>
    <section class="tarjeta-del-celular"><h2>Romper el contrato</h2><p>Te cobran una multa de <b>${c.multaPorRomperlo.texto}</b> y dejan de pagarte.</p>${!c.puedeRomperlo ? `<p class="por-que-no">${limpio(c.motivo)}.</p>` : confirma === 'romper' ? `<div class="dos"><button class="suave" data-a="confirmar">No, sigo</button><button class="fuerte" data-a="romper:${c.id}">Sí, romperlo</button></div>` : '<button class="suave" data-a="confirmar:romper">Romper el contrato</button>'}</section>`;
}

export function marcas({ sinRedes, textos, marcas: { contratos, ofertas, fama } }, estado) {
  colores = coloresDe([...contratos, ...ofertas].map((x) => x.marca));
  const abierta = contratos.find((c) => c.id === estado.marca); if (abierta) return conversacion(abierta, estado);
  if (!contratos.length && !ofertas.length) return `<div class="sin-nada"><span class="icono-grande">$</span><h2>Todavía no te escribió nadie</h2><p>Las marcas miran tu fama: hoy tenés <b>${Math.round(fama)}</b> de 100. ${textos.famaEnMarcas}</p>${sinRedes ? `<p>Te pueden escribir desde los ${sinRedes.desde} años, cuando tengas tus redes.</p>` : '<p>Con más seguidores, además, pagan mejor. Publicar ayuda.</p><button class="fuerte" data-a="publicar">Publicar esta semana</button>'}</div>`;
  return `${ofertas.length ? `<h2 class="titulo-de-lista">Quieren trabajar con vos</h2>${ofertas.map((o) => `<div class="chat">${logo(o.marca)}<span><b>${limpio(o.marca)}</b><small>${o.pagoSemanal} por semana · ${plural(o.semanas, 'semana', 'semanas')}</small>${o.deja ? `<small>Si aceptás, dejás a ${limpio(o.deja.marca)}, que te paga ${o.deja.pagoSemanal}.</small>` : ''}</span></div>`).join('')}<p class="al-pie">Se contestan en el aviso que llega al avanzar la semana.</p>` : ''}
    <h2 class="titulo-de-lista">Tus contratos</h2>${contratos.map(fila).join('')}<p class="al-pie">Lo que pagan entra solo a tus ahorros cada semana.</p>`;
}
