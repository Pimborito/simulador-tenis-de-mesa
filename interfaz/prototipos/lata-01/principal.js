// Lata 01: qué lee de la API y qué hace cada botón propio. El manejo de los objetos está en `comun/objetos/pantalla.js`.

import * as servicio from './servicio.js';
import { crearPantalla } from '../comun/objetos/pantalla.js';
import { pegarHojas } from '../comun/objetos/hojas.js';
import { montoInicial, plata, plataALaVista } from './datos.js';
import { MEDIDAS } from './medidas.js';
import { OBJETOS, vistaDelEscritorio } from './vistas/escritorio.js';
import { pagare } from './vistas/pagares.js';
import { CASOS } from './prueba/casos.js';

const { enviar, ver } = servicio;

async function leer() {
  const [economia, historial, condiciones, inicio] = [await ver('economia'), await ver('historialEconomia'), await enviar('condicionesDePrestamo'), await ver('inicioJugador')];
  return plataALaVista({ economia, historial, condiciones, inicio, firmado: servicio.prestamoFirmado() });
}

crearPantalla({
  servicio, casos: CASOS, leer, vista: vistaDelEscritorio, objetos: OBJETOS,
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
