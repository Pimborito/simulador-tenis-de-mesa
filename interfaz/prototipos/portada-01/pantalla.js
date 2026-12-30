// La pantalla principal: la mesa con las vidas guardadas. Abrir una lleva a su habitación, un lugar en blanco lleva a crear al jugador, y desde acá se borra, se ajusta y se hacen copias.
import { bajarCopia } from '../comun/ajustes/ajustes.js';
import { elegirPartidos } from '../comun/partidos/preferencia.js';
import { cartelito } from '../comun/objetos/cartelito.js';
import { limpio } from '../comun/objetos/piezas.js';
import { avisar } from '../comun/pantalla/avisar.js';
import { bajarFotos } from '../comun/pantalla/fotos.js';
import { armarDobladas, doblada, fotosDobladas } from './camisetas.js';
import { apoyarEn, vista } from './geometria.js';
import { LUGARES } from './medidas.js';
import { mover } from './movimiento/movimiento.js';
import { ajustesDeLaMesa, deBorrar, deRetomar } from './vistas/carteles.js';
import { carnet, enBlanco } from './vistas/vida.js';

const aca = (ruta) => new URL(ruta, import.meta.url);
const MEDIDAS = { pc: [260, 337], celular: [560, 188] }; // el tamaño con que se dibuja el carnet; las mismas de portada.css
const MESAS = { comedor: 'comedor', club: 'club', granTorneo: 'torneo' };
const DE_LA_LUZ = ['ventana', 'hojas'].map((n) => aca(`imagenes/${n}.webp`)); const DE_LAS_PELOTAS = ['pelota-comedor', 'pelota-club', 'silueta-club-pc', 'silueta-club-celular'].map((n) => aca(`imagenes/${n}.webp`));
const laUltima = (enLaMesa) => enLaMesa.find((v) => v?.ultima);

/** Lo que hay en la mesa y cuál mesa toca: la de hasta dónde llegó la última vida. Con `prueba`, unas inventadas. */
async function preparar({ vidas, datos: { prueba, retomar } }) {
  const modelo = prueba ? (await import('./prueba/ejemplos.js')).ejemplo(prueba) : { enLaMesa: await vidas.listar(), retomar };
  modelo.mesa ??= MESAS[laUltima(modelo.enLaMesa)?.hastaDonde] ?? 'comedor';
  await bajarFotos([aca(`imagenes/${modelo.mesa}-${vista()}.webp`), ...(modelo.mesa === 'comedor' ? DE_LA_LUZ : []), ...(vista() === 'pc' ? fotosDobladas(modelo.enLaMesa) : [])]);
  return modelo;
}

function montar({ enLaMesa, mesa, prueba, aviso, retomar }, { vidas, ir, senal }) {
  const escena = document.querySelector('#escena'); const cartel = document.querySelector('#cartel'); const ultima = laUltima(enLaMesa);
  escena.dataset.mesa = mesa; if (!prueba) try { localStorage.setItem('una-vida-de-mesa:mesa', mesa); } catch { /* la carga mostrará la del comedor */ }
  escena.innerHTML = `<div class="mundo"><div class="foto"></div><div class="ambiente"></div><canvas class="pelotas"></canvas>${enLaMesa.map((v, i) => (v ? doblada(v, i) : '')).join('')}${enLaMesa.map((v) => (v ? carnet(v) : enBlanco)).join('')}</div>
    <div class="titulo"><h1><span>Una Vida</span> <span>de Mesa</span></h1><p>De la mesa chica a la mesa grande</p></div>
    <div class="acciones">${ultima ? `<button class="oro" data-a="abrir:${ultima.lugar}">Continuar<small>${limpio(ultima.nombre)}</small></button>` : '<button class="oro" data-a="nueva">Empezar</button>'}${cartelito({ dibujo: 'ajustes', texto: 'Ajustes', accion: 'ajustes' })}</div>`;
  const acomodarElAmbiente = mover(escena, mesa, senal);
  const acomodar = () => {
    escena.querySelectorAll('.vida').forEach((v, i) => apoyarEn(v, ...MEDIDAS[vista()], LUGARES[vista()][v.classList.contains('nueva') ? 'blanco' : 'vida'][i], escena));
    armarDobladas(escena, enLaMesa); acomodarElAmbiente();
  };
  acomodar(); const vigia = new ResizeObserver(acomodar); vigia.observe(escena); senal.addEventListener('abort', () => vigia.disconnect()); // con cualquier cambio de tamaño de la mesa, no solo de la ventana
  prueba?.(); if (aviso) avisar(aviso.texto, aviso);

  const mostrar = (html) => { cartel.innerHTML = html; if (!cartel.open) cartel.showModal(); cartel.focus(); cartel.scrollTop = 0; };
  const deNuevo = (texto) => ir('portada', {}, { reemplaza: true, aviso: { texto, bien: true } });
  const ACCIONES = {
    nueva: () => ir('crear'),
    abrir: (lugar) => (enLaMesa[lugar - 1]?.rescate ? mostrar(deRetomar(enLaMesa[lugar - 1])) : ir('casa', { vida: lugar })),
    async retomar(lugar) { await vidas.retomar(lugar); await ir('casa', { vida: lugar }); },
    async desdeLoGuardado(lugar) { await vidas.soltar(Number(lugar)); await ir('casa', { vida: lugar }); },
    borrar: (lugar) => mostrar(deBorrar(enLaMesa[lugar - 1])),
    async borrarYa(lugar) { await vidas.borrar(Number(lugar)); await deNuevo(`Se borró la vida de ${enLaMesa[lugar - 1].nombre}.`); },
    ajustes: async () => mostrar(ajustesDeLaMesa(await vidas.ajustar(), vidas, enLaMesa)),
    async dificultad(cual) { await vidas.ajustar(cual); await otraVez(); }, async partidos(cual) { elegirPartidos(cual); await otraVez(); }, async automatico(cual) { vidas.automatico = cual; await otraVez(); },
    async copiar(lugar) {
      const nombre = await bajarCopia(vidas, Number(lugar)); cartel.close(); avisar(`Copia guardada en las descargas: ${nombre}`, { bien: true });
    },
    cerrar: () => cartel.close(),
  };
  /** Los ajustes dibujados de nuevo, sin moverse de donde estaban. */
  async function otraVez() { const arriba = cartel.scrollTop; await ACCIONES.ajustes(); cartel.scrollTop = arriba; }
  if (enLaMesa[retomar - 1]?.rescate) mostrar(deRetomar(enLaMesa[retomar - 1]));
  let ocupado = false;
  /** De a una cosa por vez; lo que falla se dice y deja todo como estaba. */
  async function hacer(que) { if (ocupado) return; ocupado = true; try { await que(); } catch (e) { cartel.close(); avisar(e.message); } finally { ocupado = false; } }
  addEventListener('click', ({ target }) => {
    const b = target.closest('[data-a]'); if (!b) return; const [que, dato] = b.dataset.a.split(':');
    if (prueba && !['nueva', 'ajustes', 'cerrar'].includes(que)) avisar('Es un ejemplo para mirar la mesa: no se abre ni se borra.'); else hacer(() => ACCIONES[que](dato));
  }, { signal: senal });
  cartel.addEventListener('change', ({ target }) => { if (target.type === 'file' && target.files[0]) hacer(async () => { const lugar = await vidas.traer(target.files[0]); await deNuevo(`La vida ya está en la mesa, en el lugar ${lugar}.`); }); });
}

export const pantalla = {
  hojas: ['../comun/objetos/base', '../comun/objetos/cartelito', 'estilos/portada', 'estilos/movimiento'].map((h) => ({ href: aca(`${h}.css`) })),
  cuerpo: '<main id="escena"></main><p id="aviso" role="status"></p><dialog id="cartel" class="de-papel" tabindex="-1"></dialog>',
  fotos: () => [...DE_LA_LUZ, ...DE_LAS_PELOTAS], deEstilo: (selector) => !selector.includes('[data-mesa='), // la foto de la mesa la abre `preparar`: solo la que toca
  despues: ['crear', 'habitacion'],
  adelantar: ({ vidas }) => preparar({ vidas, datos: {} }), preparar, montar,
};
