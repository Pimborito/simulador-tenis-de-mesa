// El placard: el perfil del jugador. Qué lee de la API y qué hace cada botón propio; el manejo de los objetos está en `comun/objetos/pantalla.js`.

import { crearPantalla } from '../comun/objetos/pantalla.js';
import { bajarFotos } from '../comun/pantalla/fotos.js';
import { retratoDe, ropaDe } from '../comun/persona/persona.js';
import { placardALaVista } from './datos.js';
import { DE_LOS_OBJETOS } from './imagenes.js';
import { fotosDelClub } from './vistas/camiseta.js';
import { OBJETOS, vistaDelPlacard } from './vistas/placard.js';

const aca = (ruta) => new URL(ruta, import.meta.url);

async function leer({ enviar, ver }) {
  const [ficha, inicio, ranking, consejos, entrenamiento, { estado }] = await Promise.all([ver('fichaJugador'), ver('inicioJugador'), ver('ranking'), ver('consejos'), ver('entrenamientoDeLaSemana'), enviar('estado')]);
  const { persona: { aspecto, sexo }, clubId, identidadDelClub } = inicio;
  const retrato = await retratoDe({ aspecto, sexo, ropa: await ropaDe({ id: clubId, identidad: identidadDelClub }) }, { encuadre: 'cara' });
  return placardALaVista({ ficha, inicio, ranking, consejos, entrenamiento, retrato, acciones: estado.acciones ?? [] });
}

export const pantalla = crearPantalla({
  lugar: { titulo: 'Mi placard', nombre: 'Tu placard' },
  hojas: ['placard', 'carnet', 'etiquetas', 'reloj', 'fichas'].map((h) => aca(`estilos/${h}.css`)),
  leer, vista: vistaDelPlacard, objetos: OBJETOS,
  fotos: () => DE_LOS_OBJETOS, fotosDe: ({ carnet, camiseta }) => [...DE_LOS_OBJETOS, ...fotosDelClub(camiseta.clubId), carnet.retrato],
  async adelantar({ vidas }) { await bajarFotos(DE_LOS_OBJETOS); await bajarFotos(fotosDelClub((await vidas.servicio.ver('inicioJugador')).clubId)); },
  alAbrir: () => ({ clubElegido: null }),
  acciones({ estado, dibujar, mandar }) {
    const accion = (id, parametros, texto, como) => mandar('accion', { id, parametros }, texto, como);
    return {
      material: (calidad) => accion('material', { calidad }, 'Listo: desde esta semana usás ese material.'),
      pedirClases: () => accion('pedirClases', {}, 'Tu profe aceptó darte clases particulares.'),
      dejarClases: () => accion('dejarClases', {}, 'Dejaste las clases particulares.'),
      federarse: (sigueEnTmt) => accion('pasarAFetemba', { sigueEnTmt }, 'Ya sos jugador federado.'),
      club(id) { estado.clubElegido = estado.clubElegido === id ? null : id; dibujar(); },
      pedirPase: () => accion('pedirPase', { clubId: estado.clubElegido }, 'Cambiaste de club.', { arriba: true }),
    };
  },
});
