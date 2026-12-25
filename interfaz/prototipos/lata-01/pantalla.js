// La lata: la plata del jugador. Qué lee de la API y qué hace cada botón propio; el manejo de los objetos está en `comun/objetos/pantalla.js`.

import { pegarHojas } from '../comun/objetos/hojas.js';
import { crearPantalla } from '../comun/objetos/pantalla.js';
import { montoInicial, plata, plataALaVista } from './datos.js';
import { lataDe, TODAS } from './imagenes.js';
import { MEDIDAS } from './medidas.js';
import { OBJETOS, vistaDelEscritorio } from './vistas/escritorio.js';
import { pagare } from './vistas/pagares.js';

const aca = (ruta) => new URL(ruta, import.meta.url);

async function leer({ ver }) {
  const [economia, historial, inicio] = await Promise.all([ver('economia'), ver('historialEconomia'), ver('inicioJugador')]);
  return plataALaVista({ economia, historial, inicio });
}

export const pantalla = crearPantalla({
  lugar: { titulo: 'Mis ahorros', nombre: 'Tu plata, sobre el escritorio' },
  hojas: ['lata', 'libreta', 'pagares'].map((h) => aca(`estilos/${h}.css`)),
  leer, vista: vistaDelEscritorio, objetos: OBJETOS,
  fotos: () => TODAS, fotosDe: ({ lata }) => [lataDe(lata.nivel)],
  alAbrir: () => ({ hoja: 'semana', origen: null, monto: 0 }),
  alDibujar: (escena) => pegarHojas(escena, MEDIDAS),
  acciones: ({ estado, dibujar, mandar }) => ({
    hoja(clave) { estado.hoja = clave; dibujar(); },
    origen(origen) { Object.assign(estado, { origen, monto: montoInicial(estado.datos.pagares.ofertas.find((o) => o.origen === origen)) }); dibujar(); },
    firmar: () => mandar('prestamo', { origen: estado.origen, monto: estado.monto }, 'Firmado. La plata entra cuando avances la semana.'),
    romper: () => mandar('prestamo', { monto: null }, 'Rompiste el pagaré.'),
  }),
  alEscribir(estado, campo, deCerca) {
    if (campo.name !== 'monto') return;
    estado.monto = Number(campo.value);
    deCerca.querySelector('.objeto').outerHTML = pagare(estado.datos.pagares, estado);
    deCerca.querySelector('.cuanto').textContent = plata(estado.monto);
  },
});
