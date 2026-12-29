// El perfil: se abre tocándose a uno mismo. El jugador de cuerpo entero (o su carnet) y, al lado, una ficha con cuatro pestañas.
// Qué lee de la API y qué hace cada botón; el manejo del papel está en `comun/objetos/pantalla.js`.

import { crearPantalla } from '../comun/objetos/pantalla.js';
import { clubDeHoy } from '../comun/europa/equipos.js';
import { retratoDe, ropaDe } from '../comun/persona/persona.js';
import { perfilALaVista } from './datos.js';
import { COSAS } from './imagenes.js';
import { comoQueda } from './vistas/estudio.js';
import { PESTANAS } from './vistas/perfil.js';

const aca = (ruta) => new URL(ruta, import.meta.url);

async function leer({ enviar, ver }) {
  const [ficha, inicio, ranking, entrenamiento, vida, { estado }] = await Promise.all([ver('fichaJugador'), ver('inicioJugador'), ver('ranking'), ver('entrenamientoDeLaSemana'), ver('estudioYTrabajo'), enviar('estado')]);
  const { persona: { aspecto, sexo, mano, edad }, clubId, identidadDelClub } = inicio;
  // en el carnet va la remera del club de acá; de cuerpo entero, la del equipo en que juega hoy
  const [deAca, deHoy] = await Promise.all([{ id: clubId, identidad: identidadDelClub }, clubDeHoy(inicio)].map((club) => ropaDe(club)));
  const [cara, entero] = await Promise.all([retratoDe({ aspecto, sexo, mano, edad, ropa: deAca }, { encuadre: 'cara' }), retratoDe({ aspecto, sexo, mano, edad, ropa: deHoy }, { encuadre: 'entero' })]);
  // cada barba, puesta en su propia cara
  const barba = estado.acciones?.find((a) => a.id === 'cambiarBarba' && a.disponible); const barbas = await Promise.all((barba?.parametros.barba ?? []).map(async (b) => ({ ...b, foto: await retratoDe({ aspecto: { ...aspecto, barba: b.clave }, sexo, mano, edad, ropa: deAca }, { encuadre: 'cara' }) })));
  return perfilALaVista({ barbas, ficha, inicio, ranking, entrenamiento, vida, cara, entero, acciones: estado.acciones ?? [] });
}

export const pantalla = crearPantalla({
  lugar: { titulo: 'Mi perfil', nombre: 'La habitación, atrás' }, primero: 'quien',
  hojas: ['../comun/objetos/ficha', ...['perfil', 'carnet', 'nivel', 'barba', 'atributos', 'estado', 'estudio', 'etapa'].map((h) => `estilos/${h}`)].map((h) => aca(`${h}.css`)),
  leer, vista: () => '', objetos: PESTANAS,
  fotos: () => COSAS, fotosDe: ({ figura, quien }) => [...COSAS, figura.foto, quien.retrato, ...quien.barbas.map((b) => b.foto)], adelantar: async () => {},
  alAbrir: () => ({ vidaElegida: {}, confirma: null }),
  acciones({ estado, dibujar, decir, mandar, enviar, irA, vidas }) {
    const accion = (id, parametros, texto, como) => mandar('accion', { id, parametros }, texto, como);
    return {
      /** Lo que se toca al lado del jugador lleva a su parte de la ficha. */
      parte: (cual) => document.querySelector(`#de-cerca [data-parte="${cual}"]`).scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }),
      material: (calidad) => accion('material', { calidad }, 'Listo: desde esta semana usás ese material.'),
      barba: (cual) => accion('cambiarBarba', { barba: cual }, 'Listo: así quedaste.'),
      federarse: (sigueEnTmt) => accion('pasarAFetemba', { sigueEnTmt }, 'Ya sos jugador federado.'),
      async recategorizar() { await accion('pedirRecategorizacion', {}, '', { arriba: true }); const { division, puntos } = estado.datos.quien; decir(`Listo: quedaste en ${division.completa}, con ${puntos.toLocaleString('es-AR')} puntos.`); },
      confirmar(que) { estado.confirma = que || null; dibujar(); },
      /** Deja de ser jugador: sigue el resumen de la carrera, con las propuestas para entrenar. */
      async retirarse() { await enviar('accion', { id: 'retirarse' }); vidas.cambio(); await irA('resumen'); },
      elegirVida(cual) { const [que, clave] = cual.split(':'); estado.vidaElegida = { ...estado.vidaElegida, [que]: clave }; dibujar(); },
      cambiarVida() { const { estudio, trabajo, carrera } = comoQueda(estado.datos.estudio, estado.vidaElegida); return accion('estudiarYTrabajar', { estudio, trabajo, ...(estudio !== 'nada' && { carrera }) }, 'Listo: ya cuenta para esta semana. Mirá tu cuaderno.'); },
    };
  },
});
