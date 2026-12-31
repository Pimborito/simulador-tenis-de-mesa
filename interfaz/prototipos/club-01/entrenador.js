// Mi club del entrenador: se abre tocando la bandera de la oficina. La camiseta (o el principal) y, al lado, una ficha con el club, el principal y el puesto.

import { camisetaDe } from '../comun/identidad/camiseta.js';
import { crearPantalla } from '../comun/objetos/pantalla.js';
import { retratoDe, ropaDe } from '../comun/persona/persona.js';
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

async function leer({ enviar, ver }) {
  const [[inicio, mundo, club, consejos, puesto, economia], { estado }] = await Promise.all([Promise.all(['inicio', 'mundo', 'club', 'consejosDelPrincipal', 'puestoDePrincipal', 'economia'].map(ver)), enviar('estado')]);
  const [prenda, figuraDelPrincipal] = await Promise.all([inicio.identidadDelClub ? camisetaDe(inicio.identidadDelClub.camiseta) : null, fotoDelPrincipal(consejos, inicio)]);
  return clubDeEntrenadorALaVista({ estado, inicio, mundo, club, consejos, puesto, economia, prenda, figuraDelPrincipal });
}

export const pantalla = crearPantalla({
  etapa: 'entrenador', lugar: { titulo: 'Mi club', nombre: 'La oficina, atrás' }, primero: 'club',
  hojas: ['../comun/objetos/ficha', 'estilos/club', 'estilos/entrenador'].map((h) => aca(`${h}.css`)),
  leer, vista: () => '', objetos: PESTANAS,
  fotosDe: ({ club, principal }) => [club.prenda ?? camisetaDelClub(club.clubId), ...(principal.figura ? [principal.figura.foto] : [])],
  alAbrir: () => ({ abierto: null }),
  acciones: ({ estado, dibujar, mandar }) => ({
    detalle(cual) { estado.abierto = estado.abierto === cual ? null : cual; dibujar(); },
    enfoque(cual) { const [que, clave] = cual.split(':'); return mandar('accion', { id: 'cambiarEnfoque', parametros: { [que]: clave } }, 'Listo: se nota en las sesiones desde la semana que viene.'); },
  }),
});
