// La lata: la plata del jugador. Qué lee de la API y qué hace cada botón propio; el manejo de los objetos está en `comun/objetos/pantalla.js`.

import { pegarHojas } from '../comun/objetos/hojas.js';
import { crearPantalla } from '../comun/objetos/pantalla.js';
import { montoInicial, plata, plataALaVista } from './datos.js';
import { BIENES, lataDe, TODAS } from './imagenes.js';
import { MEDIDAS } from './medidas.js';
import { OBJETOS, vistaDelEscritorio } from './vistas/escritorio.js';
import { pagare } from './vistas/pagares.js';

const aca = (ruta) => new URL(ruta, import.meta.url);

const COMPRADO = { departamento: '¡Es tuyo! Ya no pagás alquiler.', casa: '¡Es tuya! Ya no pagás alquiler.', auto: '¡Es tuyo! Desde esta semana vas a entrenar en auto.' };

async function leer({ ver }) {
  const [economia, historial, inicio, bienes] = await Promise.all([ver('economia'), ver('historialEconomia'), ver('inicioJugador'), ver('bienes')]);
  return plataALaVista({ economia, historial, inicio, bienes });
}

export const pantalla = crearPantalla({
  lugar: { titulo: 'Mis ahorros', nombre: 'Tu plata, sobre el escritorio' },
  hojas: ['lata', 'libreta', 'pagares', 'bienes'].map((h) => aca(`estilos/${h}.css`)),
  leer, vista: vistaDelEscritorio, objetos: OBJETOS,
  fotos: () => TODAS, fotosDe: ({ lata }) => [lataDe(lata.nivel), ...BIENES],
  alAbrir: () => ({ bien: null, confirma: null, hoja: 'semana', origen: null, monto: 0 }),
  alDibujar: (escena) => pegarHojas(escena, MEDIDAS),
  acciones: ({ estado, dibujar, mandar }) => ({
    hoja(clave) { estado.hoja = clave; dibujar(); },
    origen(origen) { Object.assign(estado, { origen, monto: montoInicial(estado.datos.pagares.ofertas.find((o) => o.origen === origen)) }); dibujar(); },
    bien(clave) { Object.assign(estado, { bien: estado.bien === clave ? null : clave, confirma: null }); dibujar(); },
    confirmar(que) { estado.confirma = que || null; dibujar(); },
    comprar: (que) => mandar('comprarBien', { que }, COMPRADO[que]),
    vender: (que) => mandar('venderBien', { que }, 'Vendido. La plata ya está en la lata.'),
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
