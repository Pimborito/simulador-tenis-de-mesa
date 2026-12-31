// Mi club del entrenador: se abre tocando la bandera de la oficina. La camiseta y, al lado, una ficha con el club, el principal y el puesto.

import { camisetaDe } from '../comun/identidad/camiseta.js';
import { crearPantalla } from '../comun/objetos/pantalla.js';
import { clubDeEntrenadorALaVista } from './datos-del-entrenador.js';
import { camisetaDelClub } from './imagenes.js';
import { PESTANAS } from './vistas/entrenador.js';

const aca = (ruta) => new URL(ruta, import.meta.url);

async function leer({ enviar, ver }) {
  const [[inicio, mundo, club, consejos, puesto, economia], { estado }] = await Promise.all([Promise.all(['inicio', 'mundo', 'club', 'consejosDelPrincipal', 'puestoDePrincipal', 'economia'].map(ver)), enviar('estado')]);
  const prenda = inicio.identidadDelClub ? await camisetaDe(inicio.identidadDelClub.camiseta) : null;
  return clubDeEntrenadorALaVista({ estado, inicio, mundo, club, consejos, puesto, economia, prenda });
}

export const pantalla = crearPantalla({
  etapa: 'entrenador', lugar: { titulo: 'Mi club', nombre: 'La oficina, atrás' }, primero: 'club',
  hojas: ['../comun/objetos/ficha', 'estilos/club', 'estilos/entrenador'].map((h) => aca(`${h}.css`)),
  leer, vista: () => '', objetos: PESTANAS,
  fotosDe: ({ club }) => [club.prenda ?? camisetaDelClub(club.clubId)],
  alAbrir: () => ({ abierto: null }),
  acciones: ({ estado, dibujar }) => ({ detalle(cual) { estado.abierto = estado.abierto === cual ? null : cual; dibujar(); } }),
});
