// Placard 01: qué lee de la API y qué hace cada botón propio. El manejo de los objetos está en `comun/objetos/pantalla.js`.

import * as servicio from './servicio.js';
import { crearPantalla } from '../comun/objetos/pantalla.js';
import { placardALaVista } from './datos.js';
import { OBJETOS, vistaDelPlacard } from './vistas/placard.js';
import { CASOS } from './prueba/casos.js';

const { enviar, ver } = servicio;

async function leer() {
  const [ficha, inicio, ranking, consejos, entrenamiento, { estado }] = [await ver('fichaJugador'), await ver('inicioJugador'), await ver('ranking'), await ver('consejos'), await ver('entrenamientoDeLaSemana'), await enviar('estado')];
  return placardALaVista({ ficha, inicio, ranking, consejos, entrenamiento, clubId: estado.persona.clubId, acciones: estado.acciones ?? [] });
}

crearPantalla({
  servicio, casos: CASOS, leer, vista: vistaDelPlacard, objetos: OBJETOS,
  alAbrir: () => ({ clubElegido: null }),
  acciones({ estado, dibujar, mandar }) {
    const accion = (id, parametros, texto) => mandar('accion', { id, parametros }, texto);
    return {
      material: (calidad) => accion('material', { calidad }, 'Listo: desde esta semana usás ese material.'),
      pedirClases: () => accion('pedirClases', {}, 'Tu profe aceptó darte clases particulares.'),
      dejarClases: () => accion('dejarClases', {}, 'Dejaste las clases particulares.'),
      federarse: (sigueEnTmt) => accion('pasarAFetemba', { sigueEnTmt }, 'Ya sos jugador federado.'),
      club(id) { estado.clubElegido = estado.clubElegido === id ? null : id; dibujar(); },
      pedirPase: () => accion('pedirPase', { clubId: estado.clubElegido }, 'Cambiaste de club.'),
    };
  },
});
