// Lo que se mira de cerca en la escuelita: el volante para abrirla, sus clases, el chico que apareció y los que pasaron.

import { deCerca, dosBotones, limpio, renglon } from '../../comun/objetos/piezas.js';
import { comoJuega, deLaSemana, losDias } from '../datos.js';

/** El volante que se reparte en el barrio, con lo que va completando. */
const volante = ({ nombre, barrio, dias }) => `<div class="objeto volante"><small>¡Sumate!</small><b>Clases gratis</b><span>de tenis de mesa</span><strong data-v="nombre">${limpio(nombre)}</strong><p>en <i data-v="barrio">${limpio(barrio)}</i><br>${losDias(dias)}</p></div>`;
const elegir = (dias, elegido, accion, puede) => `<div class="para-elegir">${dias.map((d) => `<button class="ficha-para-elegir" data-a="${accion}:${d.dias}" aria-pressed="${d.dias === elegido}"${puede(d) ? '' : ' disabled'}><span><b>${losDias(d.dias)}</b>Hasta ${d.lugares} chicos · ${limpio(d.costoSemanal.texto)} por semana</span></button>`).join('')}</div>`;
/** `largo`: entre cuántas letras; con la escuelita abierta no viene y lo revisa el motor. */
const campoDelNombre = (nombre, largo) => `<input class="nombre-de-la-escuelita" data-campo="nombre" value="${limpio(nombre)}"${largo ? ` maxlength="${largo.hasta}"` : ''} autocomplete="off" aria-label="Nombre de la escuelita">`;

/** Lo que hay puesto en el volante antes de abrirla: lo que ya eligió o lo que se sugiere. */
export function enElVolante({ abrir }, elegido) {
  const zona = abrir.zonas.find((z) => z.esLaDeTuClub) ?? abrir.zonas[0];
  return { nombre: abrir.nombreSugerido, zona: zona.clave, dias: 1, ...elegido };
}

function paraAbrirla(datos, s) {
  const { abrir, dias } = datos; const v = enElVolante(datos, s.volante); const zona = abrir.zonas.find((z) => z.clave === v.zona); const motivo = dias.find((d) => d.dias === v.dias).motivo;
  const lugar = (z) => [z.esLaDeTuClub ? 'la de tu club' : z.km === null ? null : `a ${z.km} km de tu club`, z.leQuedaCerca === false ? 'de ahí no podrías llevar a nadie a tu club' : null].filter(Boolean).join(': ');
  return deCerca(volante({ nombre: v.nombre, barrio: zona.nombre, dias: v.dias }), `<h2>El volante</h2>
    <h3>Cómo se llama</h3>${campoDelNombre(v.nombre, abrir.largoDelNombre)}
    <h3>En qué zona</h3><select class="zona-de-la-escuelita" data-campo="zona" aria-label="Zona">${abrir.zonas.map((z) => `<option value="${z.clave}"${z.clave === v.zona ? ' selected' : ''}>${limpio(z.nombre)}</option>`).join('')}</select><p class="nota" data-v="lugar">${limpio(lugar(zona))}</p>
    <h3>Cuántos días</h3>${elegir(dias, v.dias, 'dias', () => true)}
    <dl class="datos">${renglon('Abrirla cuesta', abrir.costo.texto)}</dl><p class="nota">Mesas, paletas y pelotas. Después se paga cada semana.</p>
    ${motivo ? `<p class="falta">${limpio(motivo)}</p>` : ''}<div class="botones"><button class="tinta" data-a="abrirEscuelita"${motivo ? ' disabled' : ''}>Abrir la escuelita</button></div>`, 'de-escuelita');
}

function lasClases({ escuelita: e, dias }, s) {
  const cerrar = s.confirma === 'cerrar'
    ? `<section class="asi-quedaria"><h3>¿Cerrarla?</h3><p>Los chicos dejan de ir y se pierde el nombre que se hizo en el barrio.</p>${dosBotones('No, sigue', 'Sí, cerrarla', 'cerrarEscuelita')}</section>`
    : '<div class="botones"><button class="linea" data-a="confirmar">Cerrar la escuelita</button></div>';
  return deCerca(volante({ nombre: e.nombre, barrio: e.zona.nombre, dias: e.dias }), `<h2>Las clases</h2>
    <h3>Cuántos días</h3>${elegir(dias, e.dias, 'cambiarDias', () => true)}
    <h3>El nombre</h3>${campoDelNombre(s.nombreNuevo ?? e.nombre)}<div class="botones"><button class="linea" data-a="cambiarNombre">Guardar el nombre</button></div>
    <h3>Cerrar</h3>${cerrar}`, 'de-escuelita');
}

function elQueAparecio(datos) {
  const { talento: t, talentoEntero } = datos;
  return deCerca(`<figure class="objeto polaroid"><img src="${talentoEntero}" alt="" decoding="sync"><figcaption>${limpio(t.nombre)}</figcaption></figure>`, `<h2>${limpio(t.nombre)}</h2>
    <dl class="datos">${renglon('Edad', `${t.edad} años`)}${renglon('Juega', comoJuega(t))}${renglon('Nivel de hoy', t.nivel)}${renglon('Puede llegar a', `${t.potencial.desde} a ${t.potencial.hasta}`)}</dl>
    <p class="nota">Apareció en tu escuelita. Si no lo sumás en ${deLaSemana(t.semanasParaDecidir)}, sigue su camino.</p>
    ${t.motivo ? `<p class="falta">${limpio(t.motivo)}</p>` : ''}<div class="botones"><button class="tinta" data-a="sumarTalento"${t.puedeSumarlo ? '' : ' disabled'}>Sumarlo a mis alumnos</button></div>`, 'de-escuelita');
}

function dondeEsta(t) {
  if (!t.sigueJugando) return 'Dejó de jugar';
  return [t.edad ? `${t.edad} años` : null, t.esTuAlumno ? 'es tu alumno' : t.club ? `juega en ${t.club}` : 'sin club'].filter(Boolean).join(' · ');
}

function losQuePasaron({ escuelita: e, pasaron }) {
  const { total, talentos, anteriores } = pasaron;
  return deCerca(volante({ nombre: e.nombre, barrio: e.zona.nombre, dias: e.dias }), `<h2>Los que pasaron</h2>
    <p>${total === 1 ? 'Pasó 1 chico' : `Pasaron ${total} chicos`} desde la semana ${e.desde.semana} de ${e.desde.anio}.</p>
    <h3>Los que se destacaron</h3>
    ${talentos.length ? `<ul class="destacados">${talentos.map((t) => `<li>${t.cara ? `<img src="${t.cara}" alt="" decoding="sync">` : '<i></i>'}<span><b>${limpio(t.nombre)}</b>${limpio(dondeEsta(t))}</span></li>`).join('')}</ul>` : '<p class="nota">Todavía no apareció ninguno. Puede pasar en cualquier semana.</p>'}
    ${anteriores.length ? `<h3>Escuelitas anteriores</h3><dl class="datos">${anteriores.map((a) => renglon(a.nombre, `${a.chicos} chicos`)).join('')}</dl>` : ''}`, 'de-escuelita');
}

export const FICHAS = { volante: { vista: (d, s) => paraAbrirla(d, s) }, clases: { vista: (d, s) => lasClases(d, s) }, talento: { vista: (d) => elQueAparecio(d) }, pasaron: { vista: (d) => losQuePasaron(d) } };
