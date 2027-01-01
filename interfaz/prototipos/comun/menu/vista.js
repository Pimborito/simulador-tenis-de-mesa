// Lo que se ve en el menú y al salir con algo sin guardar. No sabe de dónde salen los datos.
import { limpio } from '../objetos/piezas.js';
import { activadas } from '../situaciones/llave.js';

const figurita = (n) => `<img src="${new URL(`./imagenes/${n}.webp`, import.meta.url).href}" alt="" decoding="sync">`;
export const FIGURITAS = ['cuaderno', 'laptop', 'lata', 'album', 'celular', 'pizarra', 'tablilla', 'retrato'].map((n) => new URL(`./imagenes/${n}.webp`, import.meta.url).href);
const PUERTA = new URL('../volver/puerta.webp', import.meta.url).href;
const puerta = () => `<img src="${PUERTA}" alt="" decoding="sync">`;
/** La casa de cada etapa: la puerta del menú. */
export const CASAS = { jugador: 'habitacion', entrenador: 'oficina' };
/** La familia solo tiene su lugar cuando la hay. */
const LA_FAMILIA = { texto: 'Mi familia', pendiente: 'retrato', dibujo: () => figurita('retrato'), si: (d) => d.conFamilia };
/** Los lugares del menú de cada etapa. `pendiente`: el objeto de su casa que lo abre, si no se llama igual. `si`: cuándo está. */
const LUGARES = {
  jugador: {
    habitacion: { texto: 'Habitación', dibujo: puerta }, cuaderno: { texto: 'Mi semana' }, laptop: { texto: 'Torneos' }, perfil: { texto: 'Mi perfil', pendiente: 'jugador', dibujo: ({ cara }) => `<img class="menu-cara" src="${cara}" alt="" decoding="sync">` },
    club: { texto: 'Mi club', pendiente: 'bandera', dibujo: ({ escudo }) => escudo }, lata: { texto: 'Mis ahorros' }, album: { texto: 'Mi álbum' }, celular: { texto: 'Mi celular' }, heladera: LA_FAMILIA,
  },
  entrenador: { oficina: { texto: 'Oficina', dibujo: puerta }, perfilDeEntrenador: { texto: 'Mi perfil', pendiente: 'jugador', dibujo: ({ cara }) => `<img class="menu-cara" src="${cara}" alt="" decoding="sync">` }, pizarra: { texto: 'Mis alumnos' }, clubDeEntrenador: { texto: 'Mi club', pendiente: 'bandera', dibujo: ({ escudo }) => escudo },
    laptopDeEntrenador: { texto: 'Torneos', pendiente: 'laptop', dibujo: () => figurita('laptop') },planilla: { texto: 'La semana', pendiente: 'tablilla', dibujo: () => figurita('tablilla') },
    lataDeEntrenador: { texto: 'Mis ahorros', pendiente: 'lata', dibujo: () => figurita('lata') }, albumDeEntrenador: { texto: 'Mi álbum', pendiente: 'album', dibujo: () => figurita('album') }, celularDeEntrenador: { texto: 'Mi celular', pendiente: 'celular', dibujo: () => figurita('celular') }, heladeraDeEntrenador: LA_FAMILIA },
};

function lugar([clave, { texto, pendiente = clave, dibujo = () => figurita(clave) }], d) {
  const aca = clave === d.estas; const espera = !aca && d.pendientes.includes(pendiente);
  return `<button class="menu-lugar ${espera ? 'con-algo' : ''}" ${aca ? 'aria-current="page" disabled' : `data-menu="ir:${clave}"`}${espera ? ` aria-label="${texto}: hay algo para hacer"` : ''}><i>${dibujo(d)}</i><span>${texto}${aca ? '<small>Estás acá</small>' : ''}</span></button>`;
}
const cuando = ({ anio, semana }) => `semana ${semana} de ${anio}`;
const guardar = ({ sinGuardar, guardada }) => (sinGuardar ? `<button class="oro" data-menu="guardar">Guardar<small>Lo último guardado: ${cuando(guardada)}</small></button>` : `<button class="oro" disabled>Todo guardado<small>${cuando(guardada).replace('s', 'S')}</small></button>`);
/** La vida de prueba se guarda sola; en su lugar va la entrada a su panel. */
const A_LAS_PRUEBAS = '<button class="oro" data-llave>Pruebas<small>Cambiar, adelantar o provocar algo</small></button>';

const lugares = (d) => `<nav class="menu-lugares">${Object.entries(LUGARES[d.etapa]).filter(([, { si }]) => !si || si(d)).map((l) => lugar(l, d)).join('')}</nav>`;
/** Con un partido a medias no se puede ir a otra pantalla. */
const EN_PARTIDO = '<p>Estás en un partido. Al resto se puede ir cuando termine.</p>';

/** @param {{ enPartido: boolean, estas: string, pendientes: string[], conFamilia: boolean, cara: string, escudo: string, fecha: string, dePrueba: boolean, sinGuardar: boolean, guardada: { anio: number, semana: number } }} d */
export const menu = (d, mal = '') => `<div class="menu-arriba"><h2>Menú</h2><p>${d.dePrueba ? 'De prueba · ' : ''}${limpio(d.fecha)}</p><button class="menu-cerrar" data-menu="cerrar" aria-label="Cerrar el menú"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
  ${d.enPartido ? EN_PARTIDO : lugares(d)}
  ${d.dePrueba && activadas() ? A_LAS_PRUEBAS : guardar(d)}<p class="menu-mal" role="alert">${limpio(mal)}</p>
  <div class="menu-abajo"><button class="borde" data-menu="ajustes">Ajustes</button><button class="borde" data-menu="salir">Pantalla principal</button></div>`;

/** Antes de ir a la pantalla principal con algo sin guardar. */
export const alSalir = ({ guardada, hoy }) => `<h2>Tenés cosas sin guardar</h2><p>${guardada.anio === hoy.anio && guardada.semana === hoy.semana ? `Guardaste en esta misma semana, la ${cuando(guardada).slice(7)}, y después cambiaste algo.` : `Lo último que guardaste es la ${cuando(guardada)}. Si salís sin guardar, volvés a esa semana.`}</p>
  <button class="oro" data-menu="guardarYSalir">Guardar y salir</button><button class="borde rojo" data-menu="salirSinGuardar">Salir sin guardar</button><button class="borde" data-menu="cerrar">Seguir jugando</button>`;
