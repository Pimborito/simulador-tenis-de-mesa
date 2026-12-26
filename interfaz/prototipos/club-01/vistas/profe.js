// El profe, con lo que dice esta semana, y las clases particulares.

import { aMano, datosAMano, limpio } from '../../comun/objetos/piezas.js';

export function profe(p) {
  if (p.sinProfe) return `<p class="nota">${limpio(p.sinProfe)}</p>`;
  return `${datosAMano(aMano('Nombre', p.nombre), aMano('Su fuerte', p.especialidad), aMano('Carácter', p.caracter), aMano('Con vos', p.relacionTexto))}
    ${p.consejo ? `<blockquote><b>${limpio(p.consejo.titulo)}</b>${limpio(p.consejo.texto)}</blockquote>` : ''}`;
}

export function clases({ pedirClases, dejarClases }) {
  if (dejarClases?.disponible) return '<p class="nota">Tomás clases particulares con tu profe.</p><div class="botones"><button class="linea" data-a="dejarClases">Dejar las clases</button></div>';
  return pedirClases?.disponible ? '<div class="botones"><button class="tinta" data-a="pedirClases">Pedirle clases particulares</button></div>' : `<p class="nota">${limpio(pedirClases?.motivo)}.</p>`;
}
