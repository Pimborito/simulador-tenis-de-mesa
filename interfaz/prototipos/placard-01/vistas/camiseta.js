// La camiseta: el club, el profe con lo que dice esta semana, las clases particulares y el pase.

import { ESCUDO, conAlias } from '../../comun/escudo.js';
import { aMano, datosAMano, deCerca, foto, limpio } from './piezas.js';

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
  return `<p class="nota">El libro de pases está abierto. Elegí un club:</p><div class="clubes">${clubes.map((c) => `<button data-a="club:${c.clave}" aria-pressed="${c.clave === elegido}">${limpio(conAlias(c.texto))}</button>`).join('')}</div>
    ${club ? `<div class="botones"><button class="tinta" data-a="pedirPase">Irme a ${limpio(conAlias(club.texto))}</button></div>` : ''}`;
}

export const vistaDeLaCamiseta = (d, { clubElegido }) => deCerca(foto('camiseta'), `<header>${ESCUDO}<h2>${limpio(d.club)}</h2></header><h3>Mi profe</h3>${profe(d.profe)}<h3>Clases particulares</h3>${clases(d)}<h3>Pase</h3>${pase(d.pase, clubElegido)}`, 'club');
