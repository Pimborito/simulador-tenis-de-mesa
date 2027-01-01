// Las pestañas de Mi club del entrenador: el club donde trabaja, su principal (de ayudante), lo que piden los clubes para hacerlo principal, tener
// uno propio, la gente que trabaja para él y, con club propio, su caja y sus socios.

import { conPestanas, deCuerpoEntero } from '../../comun/objetos/ficha.js';
import { escudoElegido } from '../../comun/identidad/elegir.js';
import { aMano, datosAMano, limpio } from '../../comun/objetos/piezas.js';
import { caja } from './caja.js';
import { camiseta, encabezado } from './camiseta.js';
import { elEquipo } from './el-equipo.js';
import { propio } from './propio.js';
import { requisitos } from './requisitos.js';
import { socios } from './socios.js';

const elegir = (que, titulo, opciones, actual) => `<p class="que-elijo" id="enfoque-${que}">${titulo}</p><div class="para-elegir" role="group" aria-labelledby="enfoque-${que}">${opciones.map((o) => `<button data-a="enfoque:${que}:${o.clave}" aria-pressed="${o.clave === actual}">${limpio(o.texto)}</button>`).join('')}</div>`;
const miEnfoque = ({ estilos, especialidades, actual }) => `<h2>Mi enfoque</h2>${elegir('estilo', 'El estilo que formo', estilos, actual.estilo)}${elegir('especialidad', 'Mi especialidad', especialidades, actual.especialidad)}`;

function miClub(c) {
  return `${encabezado(c)}${datosAMano(aMano('Zona', c.zona), aMano('Nivel del club', c.nivel), aMano('Socios', c.socios), aMano('Mesas', c.mesas))}
    <h2>Mi trabajo</h2>${datosAMano(aMano('Puesto', c.propio ? 'El club es tuyo' : c.puesto), aMano('Alumnos', c.alumnos), aMano('Sueldo por semana', c.propio ? '' : c.sueldo))}
    ${c.enfoque ? miEnfoque(c.enfoque) : ''}
    ${c.propio ? '<button class="tinta ancho" data-a="salon">Ver el salón</button><p class="nota">Ahí ves el club por dentro y manejás las mesas y las mejoras.</p>' : ''}`;
}

function miPrincipal(p) {
  const cambios = p.porQueSeMovio.map(({ texto, sube }) => `<li class="${sube ? 'sube' : 'baja'}">${limpio(texto)}</li>`).join('');
  return `<h2>${limpio(p.nombre)}</h2>${datosAMano(aMano('Su fuerte', p.especialidad), aMano('Estilo que forma', p.estilo), aMano('Carácter', p.caracter), aMano('Con vos', p.relacionTexto))}
    <h2>Esta semana</h2>${cambios ? `<ul class="se-movio">${cambios}</ul>` : '<p class="nota">La relación no cambió.</p>'}`;
}

/** Un club de afuera: se toca y muestra lo que pide. */
const deAfuera = (abierto) => (c) => `<li><button class="un-club" data-a="detalle:${c.id}" aria-expanded="${c.id === abierto}">${c.escudo}<span><b>${limpio(c.nombre)}</b><small>${limpio(c.tamano)} · ${limpio(c.texto)}</small></span></button>${c.id === abierto ? requisitos(c) : ''}</li>`;

function elPuesto(p, abierto) {
  const suyo = p.suyo ? `<h2>En ${limpio(p.suyo.nombre)}</h2>${p.loDelPrincipal ? `<p class="nota">${limpio(p.loDelPrincipal)}</p>` : ''}${requisitos(p.suyo)}` : '';
  const otros = p.otros.length ? `<ul class="clubes-que-piden">${p.otros.map(deAfuera(abierto)).join('')}</ul>` : '<p class="nota">Por ahora no hay otros clubes que te puedan llamar.</p>';
  // el tiempo que le falta ya lo dice el principal arriba: solo se escribe si no está
  const espera = p.tiempo && !p.loDelPrincipal ? `${limpio(p.tiempo)}. ` : '';
  return `${suyo}<h2>Otros clubes</h2>${p.otros.length ? `<p class="nota">${espera}Tocá uno para ver qué pide.</p>` : ''}${otros}`;
}

const alLado = (d, { datos }) => camiseta(datos.club);

/** En «Uno mío», la camiseta del club que se está por tener: la que se arma o la de la academia que se mira. */
function laQueViene(p, s) {
  const { modo, paso, elegida, nombre, prenda, academia } = s.mio;
  if (modo === 'fundar' && paso > 1) return camiseta({ clubId: 'nuevo', prenda, escudo: escudoElegido(elegida, nombre) });
  const c = modo === 'academia' ? p.enVenta.find((x) => x.id === academia) : null;
  return c ? camiseta({ clubId: c.id, prenda: c.identidad ? prenda : null, escudo: c.escudo }) : alLado(p, s);
}

export const PESTANAS = conPestanas({
  club: { nombre: 'Mi club', alLado, ficha: miClub },
  caja: { nombre: 'La caja', alLado, ficha: caja, esta: (d) => d.hay },
  socios: { nombre: 'Socios', alLado, ficha: socios, esta: (d) => d.hay },
  equipo: { nombre: 'El equipo', alLado: (d, { datos }) => camiseta(datos.club), ficha: elEquipo, esta: (d) => d.hay },
  principal: { nombre: 'Mi principal', alLado: (p, s) => (p.figura ? deCuerpoEntero(p.figura) : alLado(p, s)), ficha: miPrincipal, esta: (p) => p.hay },
  puesto: { nombre: 'El puesto', alLado, ficha: (p, s) => elPuesto(p, s.abierto), esta: (p) => p.hay },
  mio: { nombre: 'Uno mío', alLado: laQueViene, ficha: propio, esta: (p) => p.hay },
});
