// La camiseta: el club, el profe con lo que dice esta semana, las clases particulares y el pase.

import { escudoDe, tieneDisenio } from '../../comun/escudo.js';
import { aMano, datosAMano, deCerca, limpio } from '../../comun/objetos/piezas.js';

const modelo = (id) => (tieneDisenio(id) ? id : 'neutra');
/** La camiseta de un club que nació en la partida es una lisa, con su escudo puesto encima. */
const parche = (d, donde) => (tieneDisenio(d.clubId) ? '' : `<span class="parche ${donde}">${escudoDe(d.clubId, d.club)}</span>`);
const camiseta = (d) => `<div class="objeto camiseta-grande"><img src="imagenes/camisetas/${modelo(d.clubId)}.webp" alt="">${parche(d, 'pecho')}</div>`;

/** Lo que cambia con el club en la foto del placard: la camiseta colgada y, en la PC, el escudo del bolso. La foto ya trae las de Berazategui. */
export const cosasDelClub = (d) => (d.clubId === 'tmr' ? '' : `<div class="del-club"><picture><source media="(max-aspect-ratio: 1/1)" srcset="imagenes/camisetas/${modelo(d.clubId)}-celular.webp"><img src="imagenes/camisetas/${modelo(d.clubId)}-pc.webp" alt=""></picture></div>${parche(d, 'colgada')}${parche(d, 'bolso')}`);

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
  const clubes = accion.parametros.clubId; const club = clubes.find((c) => c.clave === elegido);
  return `<p class="nota">El libro de pases está abierto. Elegí un club:</p><div class="clubes">${clubes.map((c) => `<button data-a="club:${c.clave}" aria-pressed="${c.clave === elegido}">${escudoDe(c.clave, c.texto)}${limpio(c.texto)}</button>`).join('')}</div>
    ${club ? `<div class="botones"><button class="tinta" data-a="pedirPase">Irme a ${limpio(club.texto)}</button></div>` : ''}`;
}

export const vistaDeLaCamiseta = (d, { clubElegido }) => deCerca(camiseta(d), `<header>${escudoDe(d.clubId, d.club)}<h2>${limpio(d.club)}</h2></header><h3>Mi profe</h3>${profe(d.profe)}<h3>Clases particulares</h3>${clases(d)}<h3>Pase</h3>${pase(d.pase, clubElegido)}`, 'club');
