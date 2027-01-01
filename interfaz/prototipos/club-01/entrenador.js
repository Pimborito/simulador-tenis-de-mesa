// Mi club del entrenador: se abre tocando la bandera de la oficina. La camiseta (o el principal) y, al lado, una ficha: el club, el principal y el
// puesto; con club propio, además, la caja y los socios. En «El equipo», la gente del club propio y la suya.

import { camisetaDe } from '../comun/identidad/camiseta.js';
import { HOJA_DE_ELEGIR } from '../comun/identidad/elegir.js';
import { crearPantalla } from '../comun/objetos/pantalla.js';
import { retratoDe, ropaDe } from '../comun/persona/persona.js';
import { accionesDelEquipo } from './acciones-del-equipo.js';
import { accionesDelManejo } from './acciones-del-manejo.js';
import { accionesDelPropio, empezarElPropio } from './acciones-del-propio.js';
import { clubDeEntrenadorALaVista } from './datos-del-entrenador.js';
import { camisetaDelClub } from './imagenes.js';
import { PESTANAS } from './vistas/entrenador.js';

const aca = (ruta) => new URL(ruta, import.meta.url);

/** El principal de cuerpo entero con los colores del club, o `null` si no se lo puede dibujar. */
async function fotoDelPrincipal({ principal }, { clubId, identidadDelClub }) {
  if (!principal?.aspecto) return null;
  const { aspecto, sexo, edad } = principal; const ropa = await ropaDe({ id: clubId, identidad: identidadDelClub });
  return { foto: await retratoDe({ aspecto, sexo, edad, entrenador: true, ropa }, { encuadre: 'entero' }), mano: 'diestra' };
}

/** La cara de cada profe del club propio, con los colores del club. El dueño es él. */
async function carasDeLosProfes({ personal }, { clubId, identidadDelClub }, { aspecto, sexo, edad }) {
  const profes = (personal?.profes ?? []).map((p) => (p.esVos ? { id: p.id, aspecto, sexo, edad } : p)).filter((p) => p.aspecto);
  if (!profes.length) return {};
  const ropa = await ropaDe({ id: clubId, identidad: identidadDelClub });
  return Object.fromEntries(await Promise.all(profes.map(async ({ id, aspecto, sexo, edad }) => [id, await retratoDe({ aspecto, sexo, edad, entrenador: true, ropa }, { encuadre: 'cara', enChico: true })])));
}

async function leer({ enviar, ver }) {
  const [[inicio, mundo, club, consejos, puesto, economia, equipoPropio], { estado }] = await Promise.all([Promise.all(['inicio', 'mundo', 'club', 'consejosDelPrincipal', 'puestoDePrincipal', 'economia', 'equipoPropio'].map(ver)), enviar('estado')]);
  const [prenda, figuraDelPrincipal, fotosDeLosProfes] = await Promise.all([inicio.identidadDelClub ? camisetaDe(inicio.identidadDelClub.camiseta) : null, fotoDelPrincipal(consejos, inicio), carasDeLosProfes(club, inicio, estado.persona)]);
  return clubDeEntrenadorALaVista({ estado, inicio, mundo, club, consejos, puesto, economia, equipoPropio, prenda, figuraDelPrincipal, fotosDeLosProfes });
}

export const pantalla = crearPantalla({
  etapa: 'entrenador', lugar: { titulo: 'Mi club', nombre: 'La oficina, atrás' }, primero: 'club',
  hojas: [...['../comun/objetos/ficha', 'estilos/club', 'estilos/entrenador', 'estilos/propio', 'estilos/manejo', 'estilos/equipo'].map((h) => aca(`${h}.css`)), HOJA_DE_ELEGIR],
  leer, vista: () => '', objetos: PESTANAS,
  fotosDe: ({ club, principal, equipo }) => [club.prenda ?? camisetaDelClub(club.clubId), ...(principal.figura ? [principal.figura.foto] : []), ...(equipo.personal?.profes.flatMap((p) => p.foto ?? []) ?? [])],
  alAbrir: () => ({ abierto: null, confirma: null }),
  alEmpezar: () => ({ mio: empezarElPropio(), nivelDeProfe: null }),
  alEscribir: (s, campo) => { if (campo.name === 'nombre' || campo.name === 'zona') s.mio[campo.name] = campo.value; },
  acciones: ({ estado, dibujar, decir, mandar, irA }) => ({
    salon: () => irA('salon'),
    ...accionesDelPropio({ estado, dibujar, decir, mandar }),
    ...accionesDelManejo({ estado, decir, mandar }),
    ...accionesDelEquipo({ estado, dibujar, decir, mandar }),
    detalle(cual) { estado.abierto = estado.abierto === cual ? null : cual; dibujar(); },
    enfoque(cual) { const [que, clave] = cual.split(':'); return mandar('accion', { id: 'cambiarEnfoque', parametros: { [que]: clave } }, 'Listo: se nota en las sesiones desde la semana que viene.'); },
  }),
});
