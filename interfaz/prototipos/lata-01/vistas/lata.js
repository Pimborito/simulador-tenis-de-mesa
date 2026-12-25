// La lata: cuánta plata hay, para cuánto alcanza y qué respaldo tenés.

import { plata } from '../datos.js';
import { aMano, datosAMano, deCerca, foto } from '../../comun/objetos/piezas.js';

function aviso({ saldo, enAjuste }) {
  if (enAjuste) return '<p class="recuadro">Estás en semanas de ajuste: hay que hacer changas hasta salir del pozo.</p>';
  return saldo < 0 ? '<p class="recuadro">La lata está vacía y debés plata. Mientras estés en rojo pagás interés todas las semanas y no podés darte gustos.</p>' : '';
}

export const vistaDeLaLata = (d) => deCerca(foto(new URL(`../imagenes/lata-${d.nivel}.webp`, import.meta.url)), `<h2>Lo que tengo</h2><p class="monto ${d.saldo < 0 ? 'rojo' : ''}">${plata(d.saldo)}</p>
  ${d.de2026 === null ? '' : `<p class="nota">En pesos de 2026 serían ${plata(d.de2026)}.</p>`}${d.ritmo ? `<p class="ritmo">${d.ritmo}</p>` : ''}${aviso(d)}
  <h3>Mi respaldo</h3>${datosAMano(aMano('Mi familia', d.familia), d.aporte ? aMano('Me dio esta semana', plata(d.aporte)) : '', aMano('Puedo quedar en rojo hasta', plata(d.margen)), aMano('Debo de préstamos', d.debe ? plata(d.debe) : 'Nada'))}`, 'sobre');
