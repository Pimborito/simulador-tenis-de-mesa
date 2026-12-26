// Viviendo en Europa, lo que cambia en el club: el contrato con el equipo de allá, renovarlo, volver antes de que termine y el club que lo espera acá.

import { aMano, datosAMano, dosBotones, limpio, renglon } from '../../comun/objetos/piezas.js';
import { pesos } from '../../comun/objetos/plata.js';
import { plural } from '../../perfil-01/datos.js';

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

/** Su equipo quiere que siga: se decide hasta el último día y se puede deshacer. */
function renovar({ renovar: r }) {
  if (r.pedido) return `<div class="asi-quedaria"><h3>Renovás el contrato</h3><p>${limpio(r.textoDelPedido)}</p><button class="tinta" data-a="renovarEnEuropa:no">Mejor no renuevo</button></div>`;
  const { porSemana, texto } = r.sueldo;
  return `<div class="asi-quedaria"><h3>${limpio(r.titulo)}</h3><dl>${renglon('Te quedás hasta', r.hasta.texto.split(' · ')[1])}${porSemana ? renglon('Cobrás', texto) + renglon('En pesos, por semana', porSemana.texto) : ''}</dl>${porSemana ? '' : `<p>${limpio(texto)}.</p>`}<button class="tinta" data-a="renovarEnEuropa:si">Renovar una temporada más</button></div>`;
}
/** Lo que puede decidir hoy: renovar y volver antes son la misma decisión, así que con una pedida no va la otra. */
const decisiones = (europa, confirma) => `${europa.renovar && !europa.volver.pedido ? renovar(europa) : ''}${europa.renovar?.pedido ? '' : volverAntes(europa, confirma)}`;

/** Lo que cobra y lo que le deja cada semana. Lo que cuesta vivir allá se sabe recién después de la primera. */
function loQueCobro({ porSemana, texto }, vivirAlla) {
  if (!porSemana) return '';
  const queda = vivirAlla ? porSemana.valor - vivirAlla.valor : null;
  return aMano('Cobro', texto) + aMano('En pesos, por semana', porSemana.texto) + (vivirAlla ? aMano('Vivir allá, por semana', vivirAlla.texto) + aMano(queda < 0 ? 'Me falta, por semana' : 'Me queda, por semana', pesos(queda)) : '');
}

export function miContrato({ europa, vivirAlla }, confirma) {
  const [, division, pais] = europa.division.match(/^(.*?)(?: \((\D+)\))?$/); const { sueldo } = europa;
  const datos = datosAMano(aMano('Liga', [division, pais].filter(Boolean).join(', ')), aMano('Tipo', europa.tipoTexto.replace('Contrato por la', 'Por una')), aMano('Hasta', europa.hasta.texto.split(' · ')[1]), aMano('Faltan', semanas(europa.quedanSemanas)), loQueCobro(sueldo, vivirAlla));
  return `<h2>Mi contrato</h2>${datos}<p class="nota">${sueldo.porSemana ? 'El sueldo entra solo a tus ahorros cada semana.' : `${limpio(sueldo.texto)}.`}</p>${decisiones(europa, confirma)}`;
}

export const clubDeAca = ({ escudo, club }) => `<h2>Mi club en Argentina</h2><div class="de-aca">${escudo}<p><b>${limpio(club)}</b>Te espera cuando vuelvas. El pase y las clases particulares quedan en pausa.</p></div>`;
