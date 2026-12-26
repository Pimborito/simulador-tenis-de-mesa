// Mi club: se abre tocando la bandera. La camiseta (o el jugador con ella) y, al lado, una ficha con cuatro pestañas: el club, el profe, el equipo personal y el pase.
// Qué lee de la API y qué hace cada botón; el manejo del papel está en `comun/objetos/pantalla.js`.

import { escudoDe } from '../comun/escudo.js';
import { clubDeHoy } from '../comun/europa/equipos.js';
import { camisetaDe } from '../comun/identidad/camiseta.js';
import { crearPantalla } from '../comun/objetos/pantalla.js';
import { bajarFotos } from '../comun/pantalla/fotos.js';
import { retratoDe, ropaDe } from '../comun/persona/persona.js';
import { clubALaVista } from './datos.js';
import { camisetaDelClub } from './imagenes.js';
import { PESTANAS } from './vistas/club.js';
import { ORDEN_DE_ENTRADA } from './vistas/pase.js';

const aca = (ruta) => new URL(ruta, import.meta.url);

/** El jugador de cuerpo entero con la remera de un club. */
const conLaRemeraDe = async (quien, club) => retratoDe({ ...quien, ropa: await ropaDe(club) }, { encuadre: 'entero' });
/** La camiseta de un club que no es del catálogo, pintada con sus colores. */
const prendaDe = (club) => (club?.identidad ? camisetaDe(club.identidad.camiseta) : null);

async function leer({ enviar, ver }) {
  const [ficha, inicio, consejos, economia, equipo, mundo, { estado }] = await Promise.all([ver('fichaJugador'), ver('inicioJugador'), ver('consejos'), ver('economia'), ver('equipoPersonal'), ver('mundo'), enviar('estado')]);
  const { aspecto, sexo } = inicio.persona; const { mano } = ficha; const quien = { aspecto, sexo, mano }; const club = clubDeHoy(inicio);
  const [foto, fotoDeAca, prenda] = await Promise.all([conLaRemeraDe(quien, club), conLaRemeraDe(quien, { id: inicio.clubId, identidad: inicio.identidadDelClub }), prendaDe(club)]);
  return { ...clubALaVista({ ficha, inicio, consejos, economia, equipo, mundo, prenda, figura: { foto, mano }, figuraDeAca: { foto: fotoDeAca, mano }, acciones: estado.acciones ?? [] }), quien };
}

export const pantalla = crearPantalla({
  lugar: { titulo: 'Mi club', nombre: 'La habitación, atrás' }, primero: 'club',
  hojas: ['../comun/objetos/ficha', ...['club', 'entreno', 'pase'].map((h) => `estilos/${h}`)].map((h) => aca(`${h}.css`)),
  leer, vista: () => '', objetos: PESTANAS,
  fotosDe: ({ club, figura, pase }) => [club.prenda ?? camisetaDelClub(club.clubId), figura.foto, pase.figura.foto],
  alEmpezar: () => ({ orden: ORDEN_DE_ENTRADA }), alAbrir: () => ({ clubElegido: null, probada: null, equipoElegido: null, confirma: null }),
  acciones({ estado, dibujar, mandar }) {
    const accion = (id, parametros, texto, como) => mandar('accion', { id, parametros }, texto, como);
    return {
      confirmar(que) { estado.confirma = que || null; dibujar(); },
      pedirClases: () => accion('pedirClases', {}, 'Tu profe aceptó darte clases particulares.'),
      dejarClases: () => accion('dejarClases', {}, 'Dejaste las clases particulares.'),
      equipo(nivel) { Object.assign(estado, { equipoElegido: estado.equipoElegido === nivel ? null : nivel, confirma: null }); dibujar(); },
      contratarEquipo: (nivel) => mandar('equipoPersonal', { nivel }, 'Listo: desde esta semana entrenás con tu equipo.'),
      dejarEquipo: () => mandar('equipoPersonal', { nivel: null }, 'Dejaste a tu equipo.'),
      volverDeEuropa: (que) => mandar('volverDeEuropa', { volver: que === 'si' }, que === 'si' ? 'Listo: volvés esta semana.' : 'Listo: te quedás.'),
      renovarEnEuropa: (que) => mandar('renovarEnEuropa', { renovar: que === 'si' }, que === 'si' ? 'Listo: renovás esta semana.' : 'Listo: no renovás por ahora.'),
      ordenar(orden) { estado.orden = orden; dibujar(); },
      /** Elegir un club del pase: el jugador se prueba su remera. */
      async club(id) {
        const { clave, texto, identidad } = estado.datos.pase.pase.parametros.clubId.find((c) => c.clave === id); const lo = estado.clubElegido === id ? null : id; let probada = null;
        if (lo) { const foto = await conLaRemeraDe(estado.datos.quien, { id: clave, identidad }); await bajarFotos([foto]); probada = { foto, escudo: escudoDe(clave, texto, identidad) }; }
        Object.assign(estado, { clubElegido: lo, probada }); dibujar();
      },
      pedirPase: () => accion('pedirPase', { clubId: estado.clubElegido }, 'Cambiaste de club.', { arriba: true }),
    };
  },
});
