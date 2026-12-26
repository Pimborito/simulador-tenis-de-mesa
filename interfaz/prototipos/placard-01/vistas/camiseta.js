// La camiseta: el club, el profe con lo que dice esta semana, las clases particulares y el pase.

import { escudoDe, tieneDisenio } from '../../comun/escudo.js';
import { plural } from '../datos.js';
import { imagen } from '../imagenes.js';
import { aMano, datosAMano, deCerca, limpio } from '../../comun/objetos/piezas.js';

const modelo = (id) => (tieneDisenio(id) ? id : 'neutra'); const deLaRopa = (id, forma = '') => imagen(`camisetas/${modelo(id)}${forma}`);
const parada = matchMedia('(max-aspect-ratio: 1/1)'); // el mismo corte de placard.css
const YA_EN_LA_FOTO = 'tmr'; // la foto del placard trae las cosas de Berazategui
export const fotosDelClub = ({ clubId: id, prenda }) => [prenda ?? deLaRopa(id), ...(id === YA_EN_LA_FOTO ? [] : [deLaRopa(id, parada.matches ? '-celular' : '-pc')])];
/** La camiseta de un club que no es del catálogo: la suya, pintada, con su escudo puesto encima. En la foto del placard va sobre la lisa, que pone la sombra. */
const parche = (d, donde) => (tieneDisenio(d.clubId) || !d.escudo ? '' : `<span class="parche ${donde}">${d.escudo}</span>`);
const camiseta = (d) => `<div class="objeto camiseta-grande"><img src="${d.prenda ?? deLaRopa(d.clubId)}" alt="">${parche(d, 'pecho')}</div>`;

/** Lo que cambia con el club en la foto del placard: la camiseta colgada y, en la PC, el escudo del bolso. */
export const cosasDelClub = (d) => (d.clubId === YA_EN_LA_FOTO ? '' : `<div class="del-club"><picture><source media="(max-aspect-ratio: 1/1)" srcset="${deLaRopa(d.clubId, '-celular')}"><img src="${deLaRopa(d.clubId, '-pc')}" alt=""></picture>${d.prenda ? `<img class="prenda" src="${d.prenda}" alt="">` : ''}</div>${parche(d, 'colgada')}${parche(d, 'bolso')}`);

function profe(p) {
  if (p.sinProfe) return `<p class="nota">${limpio(p.sinProfe)}</p>`;
  return `${datosAMano(aMano('Nombre', p.nombre), aMano('Su fuerte', p.especialidad), aMano('Carácter', p.caracter), aMano('Con vos', p.relacionTexto))}
    ${p.consejo ? `<blockquote><b>${limpio(p.consejo.titulo)}</b>${limpio(p.consejo.texto)}</blockquote>` : ''}`;
}

function clases({ pedirClases, dejarClases }) {
  if (dejarClases?.disponible) return '<p class="nota">Tomás clases particulares con tu profe.</p><div class="botones"><button class="linea" data-a="dejarClases">Dejar las clases</button></div>';
  return pedirClases?.disponible ? '<div class="botones"><button class="tinta" data-a="pedirClases">Pedirle clases particulares</button></div>' : `<p class="nota">${limpio(pedirClases?.motivo)}.</p>`;
}

function pase(accion, elegido) {
  if (!accion?.disponible) return `<p class="nota">${limpio(accion?.motivo ?? 'Hoy no podés cambiar de club')}.</p>`;
  const clubes = accion.parametros.clubId;
  return `<p class="nota">El libro de pases está abierto. Elegí un club:</p><div class="clubes">${clubes.map((c) => `<button data-a="club:${c.clave}" aria-pressed="${c.clave === elegido}">${escudoDe(c.clave, c.texto, c.identidad)}${limpio(c.texto)}</button>${c.clave === elegido ? `<button class="tinta irme" data-a="pedirPase">Irme a ${limpio(c.texto)}</button>` : ''}`).join('')}</div>`; // el botón va pegado al elegido: la lista es larga
}

/** Viviendo en Europa: el contrato con el equipo de allá, el cuerpo técnico y el club que lo espera acá. */
function enEuropa({ europa: e, deAca, profe: p }) {
  const [, division, pais] = e.division.match(/^(.*?)(?: \((\D+)\))?$/); const { porSemana, texto } = e.sueldo;
  return `<h3>Mi contrato</h3>${datosAMano(aMano('Liga', [division, pais].filter(Boolean).join(', ')), aMano('Tipo', e.tipoTexto.replace('Contrato por la', 'Por una')), aMano('Cobro', porSemana ? texto : null), aMano('En pesos, por semana', porSemana?.texto), aMano('Hasta', e.hasta.texto.split(' · ')[1]), aMano('Me quedan', plural(e.quedanSemanas, 'semana', 'semanas')))}${porSemana ? '' : `<p class="nota">${limpio(texto)}.</p>`}
    <h3>Cuerpo técnico</h3>${profe({ ...p, nombre: 'CTM Mirandela' })}
    <h3>Mi club en Argentina</h3><div class="de-aca">${deAca.escudo}<p><b>${limpio(deAca.club)}</b>Te espera cuando vuelvas. El pase y las clases particulares quedan en pausa.</p></div>`;
}
const enSuClub = (d, clubElegido) => `<h3>Mi profe</h3>${profe(d.profe)}<h3>Clases particulares</h3>${clases(d)}<h3 data-parte="pase">Pase</h3>${pase(d.pase, clubElegido)}`;

export const vistaDeLaCamiseta = (d, { clubElegido }) => deCerca(camiseta(d), `<header>${d.escudo}<h2>${limpio(d.club)}</h2></header>${d.europa ? enEuropa(d) : enSuClub(d, clubElegido)}`, 'club');
