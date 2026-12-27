// El profe, con lo que dice esta semana, y las clases particulares.

import { aMano, datosAMano, limpio } from '../../comun/objetos/piezas.js';

export function profe(p) {
  if (p.sinProfe) return `<p class="nota">${limpio(p.sinProfe)}</p>`;
  return `${datosAMano(aMano('Nombre', p.nombre), aMano('Su fuerte', p.especialidad), aMano('Carácter', p.caracter), aMano('Con vos', p.relacionTexto))}
    ${p.consejo ? `<blockquote><b>${limpio(p.consejo.titulo)}</b>${limpio(p.consejo.texto)}</blockquote>` : ''}`;
}

/** Que acepte no alcanza: cada clase se pone en un horario del cuaderno. */
export function clases({ pedirClases, dejarClases, clases: { costo, puestas } }) {
  const comoEs = `Vos elegís el horario y hasta dos ejercicios${costo ? `. Cada una sale ${limpio(costo)}` : ''}.`;
  if (!dejarClases?.disponible) return pedirClases?.disponible ? `<p class="nota">Una clase a solas con tu profe rinde más que un turno del club. ${comoEs}</p><div class="botones"><button class="tinta" data-a="pedirClases">Pedirle clases particulares</button></div>` : `<p class="nota">${limpio(pedirClases?.motivo)}.</p>`;
  return `<p class="nota">${puestas.length ? `Esta semana tenés: <b>${limpio(puestas.join(', '))}</b>.` : `Tu profe acepta darte clases, pero <b>esta semana no pusiste ninguna</b>. ${comoEs}`}</p>
    <div class="botones"><button class="tinta" data-a="ponerClase">${puestas.length ? 'Sumar otra' : 'Ponerla en mi semana'}</button><button class="linea" data-a="dejarClases">Dejar las clases</button></div>`;
}
