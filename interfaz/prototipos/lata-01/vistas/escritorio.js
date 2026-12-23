// El escritorio: la lata con lo que tiene adentro, la libreta abierta y los pagarés. Dónde cae cada cosa está en `estilos/lata.css` y `medidas.js`.

import { plata, plural } from '../datos.js';
import { vistaDeLaLata } from './lata.js';
import { curvaChica, vistaDeLaLibreta } from './libreta.js';
import { vistaDeLosPagares } from './pagares.js';

const renglon = (que, valor, clase = '') => `<span class="renglon ${clase}"><i>${que}</i><b>${plata(valor)}</b></span>`;

const enLaLata = ({ nivel, saldo }) => `<span class="contenido" data-nivel="${nivel}"></span>${saldo < 0 ? `<span class="alerta">Debés ${plata(-saldo)}</span>` : ''}`;

function enLaLibreta({ hojas: [semana], semanas }) {
  const vacia = !semana.ingresos.length && !semana.gastos.length;
  return `<span class="hoja-pegada" data-hoja="hojaI"><strong>Esta semana</strong>${vacia ? '<em>Todavía no anoté nada.</em>' : `${renglon('Entró', semana.entro, 'entro')}${renglon('Salió', semana.salio, 'salio')}<span class="mas">${semana.gastos.slice(0, 3).map((g) => renglon(g.texto, g.valor)).join('')}</span>${renglon(semana.neto < 0 ? 'Faltó' : 'Quedó', Math.abs(semana.neto), semana.neto < 0 ? 'salio' : 'entro')}`}</span>
    <span class="hoja-pegada" data-hoja="hojaD"><strong>Cómo vengo</strong>${curvaChica(semanas)}</span>`;
}

const enLosPagares = ({ debe, deudas, firmado }) => `<span class="hoja-pegada" data-hoja="pagare"><strong>Pagarés</strong>${firmado ? `<b>Pedí ${plata(firmado.monto)}</b><em>Entra con la semana</em>` : debe ? `<b>Debo ${plata(debe)}</b><em>${plural(Math.max(...deudas.map((d) => d.semanas)), 'cuota', 'cuotas')} más</em>` : '<em>No le debo nada a nadie</em>'}</span>`;

export const OBJETOS = {
  lata: { cartel: 'Lo que tengo', encima: enLaLata, vista: vistaDeLaLata },
  libreta: { cartel: 'La libreta', encima: enLaLibreta, vista: vistaDeLaLibreta },
  pagares: { cartel: 'Préstamos', encima: enLosPagares, vista: vistaDeLosPagares },
};

/** Lo dibujado va aparte del botón: así la inclinación se calcula sobre la foto entera. */
export const vistaDelEscritorio = (datos) => Object.entries(OBJETOS).map(([clave, { cartel, encima }]) => `<span class="sobre-la-foto ${clave}-encima" aria-hidden="true">${encima(datos[clave])}</span><button class="cosa ${clave}" data-a="abrir:${clave}"><span class="cartel">${cartel}</span></button>`).join('');
