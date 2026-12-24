// La pantalla principal: la mesa con las vidas guardadas. Abrir una lleva a su habitación, un lugar en blanco lleva a crear al jugador, y desde acá se borra, se ajusta y se hacen copias.
import { limpio } from '../comun/objetos/piezas.js';
import { crearVidas, PANTALLAS } from '../comun/vidas/vidas.js';
import { armarDobladas, doblada } from './camisetas.js';
import { apoyarEn, vista } from './geometria.js';
import { LUGARES } from './medidas.js';
import { mover } from './movimiento/movimiento.js';
import { carnet, enBlanco } from './vistas/vida.js';
import { deAjustes, deBorrar } from './vistas/carteles.js';

const MEDIDAS = { pc: [260, 337], celular: [560, 188] }; // el tamaño con que se dibuja el carnet; las mismas de portada.css
const MESAS = { comedor: 'comedor', club: 'club', granTorneo: 'torneo' };
const $ = (que) => document.querySelector(que);
const escena = $('#escena'); const cartel = $('#cartel'); const prueba = new URLSearchParams(location.search).get('prueba');
const vidas = crearVidas(); let mesa; let enLaMesa; let acomodarElAmbiente;

function avisar(texto, bien = false) { const a = $('#aviso'); a.textContent = texto; a.className = bien ? '' : 'error'; clearTimeout(avisar.reloj); avisar.reloj = setTimeout(() => { a.textContent = ''; }, 4500); }

function dibujar() {
  const ultima = enLaMesa.find((v) => v?.ultima);
  escena.dataset.mesa = mesa;
  escena.innerHTML = `<div class="mundo"><div class="foto"></div><div class="ambiente"></div><canvas class="pelotas"></canvas>${enLaMesa.map((v, i) => (v ? doblada(v, i) : '')).join('')}${enLaMesa.map((v) => (v ? carnet(v) : enBlanco)).join('')}</div>
    <div class="titulo"><h1><span>Una Vida</span> <span>de Mesa</span></h1><p>De la mesa chica a la mesa grande</p></div>
    <div class="acciones">${ultima ? `<button class="oro" data-a="abrir:${ultima.lugar}">Continuar<small>${limpio(ultima.nombre)}</small></button>` : '<button class="oro" data-a="nueva">Empezar</button>'}<button class="chico" data-a="ajustes">Ajustes</button></div>`;
  acomodarElAmbiente = mover(escena, mesa); acomodar();
}
function acomodar() {
  if (!enLaMesa) return;
  escena.querySelectorAll('.vida').forEach((v, i) => apoyarEn(v, ...MEDIDAS[vista()], LUGARES[vista()][v.classList.contains('nueva') ? 'blanco' : 'vida'][i], escena));
  armarDobladas(escena, enLaMesa); acomodarElAmbiente();
}

async function traerVidas() {
  enLaMesa = await vidas.listar(); mesa = MESAS[enLaMesa.find((v) => v?.ultima)?.hastaDonde] ?? 'comedor';
}
const mostrar = (html) => { cartel.innerHTML = html; if (!cartel.open) cartel.showModal(); cartel.scrollTop = 0; };

const ACCIONES = {
  nueva: () => { location.href = PANTALLAS.crear; },
  abrir: (lugar) => { location.href = PANTALLAS.habitacion(lugar); },
  borrar: (lugar) => mostrar(deBorrar(enLaMesa[lugar - 1])),
  async borrarYa(lugar) { const { nombre } = enLaMesa[lugar - 1]; await vidas.borrar(lugar); location.replace(`${location.pathname}?borrada=${encodeURIComponent(nombre)}`); },
  ajustes: async () => mostrar(deAjustes(await vidas.ajustar(), enLaMesa)),
  dificultad: async (cual) => { const arriba = cartel.scrollTop; mostrar(deAjustes(await vidas.ajustar(cual), enLaMesa)); cartel.scrollTop = arriba; },
  async copiar(lugar) {
    const { archivo, nombre } = await vidas.copiar(lugar); const a = document.createElement('a'); a.href = URL.createObjectURL(archivo); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    cartel.close(); avisar(`Copia guardada en las descargas: ${nombre}`, true);
  },
  cerrar: () => cartel.close(),
};
let ocupado = false;
addEventListener('click', async ({ target }) => {
  const b = target.closest('[data-a]'); if (!b || ocupado) return; const [que, dato] = b.dataset.a.split(':');
  if (prueba && !['nueva', 'ajustes', 'cerrar'].includes(que)) { avisar('Es un ejemplo para mirar la mesa: no se abre ni se borra.'); return; }
  ocupado = true; try { await ACCIONES[que](dato); } catch (e) { cartel.close(); avisar(e.message); } finally { ocupado = false; }
});
cartel.addEventListener('change', async ({ target }) => {
  if (target.type !== 'file' || !target.files[0]) return;
  try { await vidas.traer(target.files[0]); location.replace(location.pathname); } catch (e) { cartel.close(); avisar(e.message); }
});
addEventListener('resize', acomodar);
addEventListener('pageshow', ({ persisted }) => { if (persisted) location.reload(); }); // al volver atrás, las vidas pueden ser otras

try {
  await vidas.iniciar();
  if (prueba) ({ vidas: enLaMesa, mesa } = (await import('./prueba/ejemplos.js')).ejemplo(prueba)); else await traerVidas();
  dibujar(); $('#cargando').hidden = true;
  const borrada = new URLSearchParams(location.search).get('borrada'); if (borrada) { avisar(`Se borró la vida de ${borrada}.`, true); history.replaceState(null, '', location.pathname); }
} catch (error) { $('#cargando').textContent = error.message; }
