// Cuaderno 02 suelto, con los casos de prueba: la misma pantalla del juego, pero con partidas armadas y sin guardar nada.
import { crearServicio } from '../comun/servicio.js';
import { pantalla } from './pantalla.js';
import { CASOS } from './prueba/casos.js';

const servicio = crearServicio(new URL('./prueba/trabajador.js', import.meta.url));
let apuntes = {};
const vidas = { servicio, abrir: async () => {}, guardar: async () => {}, apuntes: () => apuntes, apuntar: (_, cambios) => { apuntes = { ...apuntes, ...cambios }; } };
let caso = new URLSearchParams(location.search).get('caso') ?? CASOS[0].clave; let puesta = null;

const lista = () => `<h2>Casos de prueba</h2><p>Esto no es parte del juego. Cada caso empieza de nuevo.</p>${CASOS.map((c) => `<button data-caso="${c.clave}" aria-current="${c.clave === caso}"><b>${c.nombre}</b><small>${c.texto}</small></button>`).join('')}<button class="cerrar" data-caso="">Cerrar</button>`;
async function poner(aviso = '') {
  const modelo = await pantalla.preparar({ vidas, datos: {} }); puesta?.abort(); puesta = new AbortController();
  document.body.innerHTML = `${pantalla.cuerpo}<button class="boton-prueba">Casos de prueba</button><dialog></dialog>`;
  pantalla.montar(modelo, { vidas, senal: puesta.signal, volver: () => poner('En el juego, acá volvés a la habitación.') });
  const a = document.querySelector('#aviso'); if (aviso) { a.innerHTML = `<span>${aviso}</span>`; setTimeout(() => { if (a.textContent === aviso) a.innerHTML = ''; }, 4000); }
  const dialogo = document.querySelector('dialog'); document.querySelector('.boton-prueba').onclick = () => { dialogo.innerHTML = lista(); dialogo.showModal(); };
  dialogo.onclick = async ({ target }) => { const cual = target.closest('[data-caso]')?.dataset.caso; if (cual === undefined) return; dialogo.close(); if (cual) { caso = cual; await servicio.enviar('caso', { clave: caso }); await poner(); } };
}

const bajadas = pantalla.hojas.map(({ href, media = 'all' }) => new Promise((ok, mal) => { document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href, media, onload: ok, onerror: mal })); }));
try { await Promise.all([servicio.iniciar(), ...bajadas]); await servicio.enviar('caso', { clave: caso }); await poner(); } catch (error) { document.querySelector('.cargando').textContent = error.message ?? 'No se pudo cargar. Probá de nuevo.'; }
