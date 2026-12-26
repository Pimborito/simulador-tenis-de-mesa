// El placard: el perfil del jugador. Qué lee de la API y qué hace cada botón propio; el manejo de los objetos está en `comun/objetos/pantalla.js`.

import { clubDeHoy } from '../comun/europa/equipos.js';
import { camisetaDe } from '../comun/identidad/camiseta.js';
import { crearPantalla } from '../comun/objetos/pantalla.js';
import { bajarFotos } from '../comun/pantalla/fotos.js';
import { retratoDe, ropaDe } from '../comun/persona/persona.js';
import { placardALaVista } from './datos.js';
import { DE_LOS_OBJETOS } from './imagenes.js';
import { fotosDelClub } from './vistas/camiseta.js';
import { ORDEN_DE_ENTRADA } from './vistas/pase.js';
import { comoQueda } from './vistas/estudio.js';
import { OBJETOS, vistaDelPlacard } from './vistas/placard.js';

const aca = (ruta) => new URL(ruta, import.meta.url);

/** La camiseta del club de hoy pintada con sus colores, si no es del catálogo. */
const prendaDe = (club) => (club?.identidad ? camisetaDe(club.identidad.camiseta) : null);

async function leer({ enviar, ver }) {
  const [ficha, inicio, ranking, consejos, entrenamiento, vida, legado, economia, equipo, { estado }] = await Promise.all([ver('fichaJugador'), ver('inicioJugador'), ver('ranking'), ver('consejos'), ver('entrenamientoDeLaSemana'), ver('estudioYTrabajo'), ver('legado'), ver('economia'), ver('equipoPersonal'), enviar('estado')]);
  const { persona: { aspecto, sexo }, clubId, identidadDelClub } = inicio;
  const retrato = await retratoDe({ aspecto, sexo, ropa: await ropaDe({ id: clubId, identidad: identidadDelClub }) }, { encuadre: 'cara' });
  const prenda = await prendaDe(clubDeHoy(inicio));
  return placardALaVista({ prenda, ficha, inicio, ranking, consejos, entrenamiento, vida, legado, economia, equipo, retrato, acciones: estado.acciones ?? [] });
}

export const pantalla = crearPantalla({
  lugar: { titulo: 'Mi placard', nombre: 'Tu placard' },
  hojas: ['placard', 'carnet', 'etiquetas', 'reloj', 'fichas', 'club', 'estudio', 'etapa'].map((h) => aca(`estilos/${h}.css`)),
  leer, vista: vistaDelPlacard, objetos: OBJETOS,
  fotos: () => DE_LOS_OBJETOS, fotosDe: ({ carnet, camiseta }) => [...DE_LOS_OBJETOS, ...fotosDelClub(camiseta), carnet.retrato],
  async adelantar({ vidas }) { await bajarFotos(DE_LOS_OBJETOS); const club = clubDeHoy(await vidas.servicio.ver('inicioJugador')); await bajarFotos(fotosDelClub({ clubId: club?.id, prenda: await prendaDe(club) })); },
  alEmpezar: () => ({ orden: ORDEN_DE_ENTRADA }), alAbrir: () => ({ clubElegido: null, equipoElegido: null, vidaElegida: {}, confirma: null }),
  acciones({ estado, dibujar, decir, mandar }) {
    const accion = (id, parametros, texto, como) => mandar('accion', { id, parametros }, texto, como);
    return {
      material: (calidad) => accion('material', { calidad }, 'Listo: desde esta semana usás ese material.'),
      pedirClases: () => accion('pedirClases', {}, 'Tu profe aceptó darte clases particulares.'),
      dejarClases: () => accion('dejarClases', {}, 'Dejaste las clases particulares.'),
      federarse: (sigueEnTmt) => accion('pasarAFetemba', { sigueEnTmt }, 'Ya sos jugador federado.'),
      async recategorizar() { await accion('pedirRecategorizacion', {}, '', { arriba: true }); const { division, puntos } = estado.datos.carnet; decir(`Listo: quedaste en ${division.completa}, con ${puntos.toLocaleString('es-AR')} puntos.`); },
      confirmar(que) { estado.confirma = que || null; dibujar(); },
      elegirVida(cual) { const [que, clave] = cual.split(':'); estado.vidaElegida = { ...estado.vidaElegida, [que]: clave }; dibujar(); },
      cambiarVida() { const { estudio, trabajo, carrera } = comoQueda(estado.datos.carnet.vida, estado.vidaElegida); return accion('estudiarYTrabajar', { estudio, trabajo, ...(estudio !== 'nada' && { carrera }) }, 'Listo: ya cuenta para esta semana. Mirá tu cuaderno.'); },
      volverDeEuropa: (que) => mandar('volverDeEuropa', { volver: que === 'si' }, que === 'si' ? 'Listo: volvés esta semana.' : 'Listo: te quedás.'),
      renovarEnEuropa: (que) => mandar('renovarEnEuropa', { renovar: que === 'si' }, que === 'si' ? 'Listo: renovás esta semana.' : 'Listo: no renovás por ahora.'),
      equipo(nivel) { Object.assign(estado, { equipoElegido: estado.equipoElegido === nivel ? null : nivel, confirma: null }); dibujar(); },
      contratarEquipo: (nivel) => mandar('equipoPersonal', { nivel }, 'Listo: desde esta semana entrenás con tu equipo.'),
      dejarEquipo: () => mandar('equipoPersonal', { nivel: null }, 'Dejaste a tu equipo.'),
      club(id) { estado.clubElegido = estado.clubElegido === id ? null : id; dibujar(); },
      ordenar(orden) { estado.orden = orden; dibujar(); },
      pedirPase: () => accion('pedirPase', { clubId: estado.clubElegido }, 'Cambiaste de club.', { arriba: true }),
    };
  },
});
