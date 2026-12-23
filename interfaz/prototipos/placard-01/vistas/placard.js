// El placard abierto: qué objeto muestra cada cosa y el cartelito de cada uno. Dónde cae cada uno sobre la foto está en `estilos/placard.css`.

import { carnetChico, vistaDelCarnet } from './carnet.js';
import { vistaDeLaPaleta } from './paleta.js';
import { vistaDeLasZapatillas } from './zapatillas.js';
import { vistaDeLaVincha } from './vincha.js';
import { esferaDelReloj, vistaDelReloj } from './reloj.js';
import { vistaDelBotiquin } from './botiquin.js';
import { cosasDelClub, vistaDeLaCamiseta } from './camiseta.js';
import { limpio } from '../../comun/objetos/piezas.js';
import { plural } from '../datos.js';

/** Lo que pide atención del botiquín, en dos palabras. */
function alertaDelBotiquin({ lesion, volviendo }) {
  if (lesion) return `${lesion.zona} · ${plural(lesion.semanasRestantes, 'semana', 'semanas')}`;
  return volviendo ? 'Volviendo' : '';
}

/** Cada objeto: su cartel, lo que lleva encima dibujado por código y cómo se ve de cerca. */
export const OBJETOS = {
  camiseta: { cartel: 'Mi club', vista: vistaDeLaCamiseta },
  carnet: { cartel: '', nombre: 'Carnet de jugador', encima: carnetChico, vista: vistaDelCarnet },
  vincha: { cartel: 'Mental', numero: (d) => d.promedio, vista: vistaDeLaVincha },
  botiquin: { cartel: 'Lesiones', alerta: alertaDelBotiquin, vista: vistaDelBotiquin },
  paleta: { cartel: 'Técnica', numero: (d) => d.promedio, vista: vistaDeLaPaleta },
  reloj: { cartel: 'Cómo estoy', encima: esferaDelReloj, vista: vistaDelReloj },
  zapatillas: { cartel: 'Físico', numero: (d) => d.promedio, vista: vistaDeLasZapatillas },
};

export const vistaDelPlacard = (datos) => cosasDelClub(datos.camiseta) + Object.entries(OBJETOS).map(([clave, { cartel, nombre, numero, encima, alerta }]) => {
  const dato = datos[clave]; const urgente = alerta?.(dato);
  return `<button class="cosa ${clave}" data-a="abrir:${clave}" ${nombre ? `aria-label="${nombre}"` : ''}>${encima?.(dato) ?? ''}${urgente ? `<span class="alerta">${limpio(urgente)}</span>` : ''}${cartel ? `<span class="cartel">${cartel}${numero ? ` <b>${numero(dato)}</b>` : ''}</span>` : ''}</button>`;
}).join('');
