// El menú de una vida: ir de una pantalla a otra sin pasar por la habitación, guardar, los ajustes y volver a la pantalla principal. Vive en la página del juego, por encima de las pantallas.
import { bajarCopia, deAjustes } from '../ajustes/ajustes.js';
import { escudoDe } from '../escudo.js';
import { clubDeHoy } from '../europa/equipos.js';
import { avisar } from '../pantalla/avisar.js';
import { bajarFotos } from '../pantalla/fotos.js';
import { retratoDe, ropaDe } from '../persona/persona.js';
import { DE_PRUEBA } from '../vidas/vidas.js';
import { conAlgoParaHacer, DE_DONDE_SALE } from './pendientes.js';
import { alSalir, FIGURITAS, menu } from './vista.js';

export const fotosDelMenu = () => FIGURITAS;

/**
 * @param {{ vidas: object, ir: Function, volver: Function, donde: () => { clave: string, vida: number } }} op `donde`: qué pantalla se ve y de qué vida
 */
export function crearMenu({ vidas, ir, volver, donde }) {
  const papel = Object.assign(document.createElement('dialog'), { className: 'de-papel del-juego', tabIndex: -1 }); let ocupado = false; let datos = null;
  const mostrar = (html) => { papel.innerHTML = html; if (!papel.isConnected) document.body.append(papel); if (!papel.open) papel.showModal(); papel.focus(); papel.scrollTop = 0; };

  async function leer() {
    const { clave, vida } = donde(); const { servicio } = vidas;
    const [guardada, ...vistas] = await Promise.all([vidas.guardada(vida), ...Object.values(DE_DONDE_SALE).map((p) => servicio.ver(p))]); const d = Object.fromEntries(Object.keys(DE_DONDE_SALE).map((k, i) => [k, vistas[i]]));
    const { inicio } = d; const { aspecto, sexo, mano, edad } = inicio.persona; const club = clubDeHoy(inicio); const cara = await retratoDe({ aspecto, sexo, mano, edad, ropa: await ropaDe(club) }, { encuadre: 'cara' }); await bajarFotos([cara, ...FIGURITAS]);
    return { estas: clave, dePrueba: vida === DE_PRUEBA, pendientes: conAlgoParaHacer(d), cara, escudo: club ? escudoDe(club.id, club.nombre, club.identidad) : '', fecha: inicio.fecha, sinGuardar: vidas.sinGuardar, guardada };
  }
  async function guardar() { const { vida } = donde(); await vidas.guardar(vida); return vidas.guardada(vida); }
  /** Los ajustes se vuelven a dibujar donde estaban. */
  async function verAjustes() {
    const altura = papel.querySelector('.del-menu-atras') ? papel.scrollTop : 0; const { vida } = donde(); const [ajustes, guardada, { estado }] = await Promise.all([vidas.ajustar(), vidas.guardada(vida), vidas.servicio.enviar('estado')]);
    mostrar(`${deAjustes({ ajustes, automatico: vidas.automatico, automaticos: vidas.automaticos, vidas: [{ ...guardada, ...estado.fecha }] }, 'menu')}<button class="borde del-menu-atras" data-menu="abrir">Volver al menú</button>`); papel.scrollTop = altura;
  }
  /** A la pantalla principal; con algo sin guardar, antes pregunta. */
  async function salir() {
    if (!vidas.sinGuardar) { await alaPrincipal(); return; }
    const [guardada, { estado }] = await Promise.all([vidas.guardada(donde().vida), vidas.servicio.enviar('estado')]); mostrar(alSalir({ guardada, hoy: estado.fecha }));
  }
  /** El papel queda a la vista hasta que aparece la otra pantalla: si no, en el medio se vería la de atrás. */
  async function conElPapel(paso) { try { await paso; } finally { papel.close(); } }
  const alaPrincipal = () => conElPapel(ir('portada'));

  const ACCIONES = {
    async abrir() { datos = await leer(); mostrar(menu(datos)); },
    cerrar: () => papel.close(),
    ir(clave) { const { clave: estas, vida } = donde(); return conElPapel(clave === 'habitacion' ? volver(clave, { vida }) : ir(clave, { vida }, { reemplaza: estas !== 'habitacion' })); },
    async guardar() { datos = { ...datos, guardada: await guardar(), sinGuardar: false }; mostrar(menu(datos)); },
    ajustes: verAjustes,
    async dificultad(cual) { await vidas.ajustar(cual); await verAjustes(); },
    async automatico(cual) { vidas.automatico = cual; await verAjustes(); },
    async copiar(lugar) { const nombre = await bajarCopia(vidas, Number(lugar)); papel.close(); avisar(`Copia guardada en las descargas: ${nombre}`, { bien: true }); },
    salir,
    async guardarYSalir() { await guardar(); await alaPrincipal(); },
    async salirSinGuardar() { await vidas.soltar(); await alaPrincipal(); },
  };
  addEventListener('click', async ({ target }) => {
    if (target === papel) { papel.close(); return; } // tocar afuera
    const boton = target.closest('[data-menu]'); if (!boton || ocupado || document.body.matches('.ocupado')) return; const [que, dato] = boton.dataset.menu.split(':');
    ocupado = true; boton.classList.add('tocado');
    try { await ACCIONES[que](dato); } catch (error) { if (papel.open && papel.querySelector('.menu-mal')) papel.querySelector('.menu-mal').textContent = error.message; else { papel.close(); avisar(error.message); } } finally { ocupado = false; boton.classList.remove('tocado'); }
  });
  return { salir, /** El botón de volver del celular cierra el menú. */ cerrar() { if (!papel.open) return false; papel.close(); return true; } };
}
