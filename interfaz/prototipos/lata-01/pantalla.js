// La lata: la plata, la del jugador y la del entrenador. Qué lee de la API y qué hace cada botón propio; el manejo de los objetos está en `comun/objetos/pantalla.js`.

import { pegarHojas } from '../comun/objetos/hojas.js';
import { crearPantalla } from '../comun/objetos/pantalla.js';
import { mayuscula } from '../perfil-01/datos.js';
import { montoInicial, plata, plataALaVista } from './datos.js';
import { BIENES, lataDe, TODAS } from './imagenes.js';
import { MEDIDAS } from './medidas.js';
import { OBJETOS, vistaDelEscritorio } from './vistas/escritorio.js';
import { pagare } from './vistas/pagares.js';

const aca = (ruta) => new URL(ruta, import.meta.url);

const COMPRADO = { departamento: '¡Es tuyo! Ya no pagás alquiler.', casa: '¡Es tuya! Ya no pagás alquiler.', auto: '¡Es tuyo! Desde esta semana vas a entrenar en auto.' };

/** La fecha y el nombre de quien firma, según la etapa. */
const QUIEN = {
  async jugador({ ver }) { const { fecha, persona } = await ver('inicioJugador'); return { fecha, nombre: persona.completo }; },
  async entrenador({ enviar }) { const { estado: { fechaEscrita: fecha, persona } } = await enviar('estado'); return { fecha: mayuscula(fecha), nombre: persona.nombre }; },
};

const leerDe = (etapa) => async (servicio) => {
  const [quien, economia, historial, bienes] = await Promise.all([QUIEN[etapa](servicio), ...['economia', 'historialEconomia', 'bienes'].map((p) => servicio.ver(p))]);
  return plataALaVista({ ...quien, economia, historial, bienes });
};

const armar = (etapa) => crearPantalla({
  etapa,
  lugar: { titulo: 'Mis ahorros', nombre: 'Tu plata, sobre el escritorio' },
  hojas: ['lata', 'libreta', 'pagares', 'bienes'].map((h) => aca(`estilos/${h}.css`)),
  leer: leerDe(etapa), vista: vistaDelEscritorio, objetos: OBJETOS,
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

export const pantalla = armar('jugador');
export const pantallaDelEntrenador = armar('entrenador');
