// Viviendo en Europa, lo que cambia en la camiseta: el contrato con el equipo de allá, volver antes de que termine y el club que lo espera acá.

import { aMano, datosAMano, limpio } from '../../comun/objetos/piezas.js';
import { plural } from '../datos.js';
import { dosBotones, renglon } from './etapa.js';

const semanas = (n) => plural(n, 'semana', 'semanas');

/** Volver antes: qué pierde, con confirmación. Hasta que pasa la semana se puede deshacer. */
function volverAntes({ equipo, volver: { pedido, puede, motivo, textoDelPedido, pierde } }, confirma) {
  if (!pierde.semanas) return ''; // es la última semana: vuelve igual
  if (pedido) return `<div class="asi-quedaria"><h3>Te volvés a la Argentina</h3><p>${limpio(textoDelPedido)}</p><button class="tinta" data-a="volverDeEuropa:no">Mejor me quedo</button></div>`;
  const pasaje = pierde.pasaje.valor ? pierde.pasaje.texto : 'Lo paga el centro';
  if (!puede) return `<h3>Volver antes</h3><p class="nota">${limpio(motivo)}.${pierde.pasaje.valor ? ` El pasaje sale ${pasaje}.` : ''}</p>`;
  if (confirma !== 'volverDeEuropa') return '<div class="botones"><button class="linea" data-a="confirmar:volverDeEuropa">Volver antes a la Argentina</button></div>';
  return `<div class="asi-quedaria"><h3>¿Te volvés antes?</h3><dl>${renglon('Dejás', equipo)}${renglon('Te quedaban', semanas(pierde.semanas))}${pierde.sueldos.valor ? renglon('Dejás de cobrar', pierde.sueldos.texto) : ''}${renglon('Pasaje de vuelta', pasaje)}</dl><p>Volvés esta semana, a tu club y a los torneos de acá.</p>${dosBotones('Me quedo', 'Sí, me vuelvo', 'volverDeEuropa:si')}</div>`;
}

export function miContrato(europa, confirma) {
  const [, division, pais] = europa.division.match(/^(.*?)(?: \((\D+)\))?$/); const { porSemana, texto } = europa.sueldo;
  return `<h3>Mi contrato</h3>${datosAMano(aMano('Liga', [division, pais].filter(Boolean).join(', ')), aMano('Tipo', europa.tipoTexto.replace('Contrato por la', 'Por una')), aMano('Cobro', porSemana ? texto : null), aMano('En pesos, por semana', porSemana?.texto), aMano('Hasta', europa.hasta.texto.split(' · ')[1]), aMano('Me quedan', semanas(europa.quedanSemanas)))}${porSemana ? '' : `<p class="nota">${limpio(texto)}.</p>`}${volverAntes(europa, confirma)}`;
}

export const clubDeAca = ({ escudo, club }) => `<h3>Mi club en Argentina</h3><div class="de-aca">${escudo}<p><b>${limpio(club)}</b>Te espera cuando vuelvas. El pase y las clases particulares quedan en pausa.</p></div>`;
