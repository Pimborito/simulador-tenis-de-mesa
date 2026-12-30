// Abrir una pantalla del juego suelta, con sus casos de prueba: partidas armadas y sin guardar nada.
import { crearServicio } from '../servicio.js';
import { bajarFotos, bajarLetras, fotosDeLasHojas } from './fotos.js';

/** @param {{ pantalla: object, casos: Array<{ clave: string, nombre: string, texto: string }>, trabajador: URL, conSemana?: boolean }} op `pantalla`: la misma del juego; `conSemana`: con un botón para avanzar la semana y ver qué cambia */
export async function abrirSuelta({ pantalla, casos, trabajador, conSemana = false }) {
  const servicio = crearServicio(trabajador); let apuntes = {};
  const vidas = { servicio, abrir: async () => {}, cambio() {}, pasoLaSemana: async () => {}, rescatar: async () => {}, apuntes: () => apuntes, apuntar: (_, cambios) => { apuntes = { ...apuntes, ...cambios }; } };
  let caso = new URLSearchParams(location.search).get('caso') ?? casos[0].clave; let puesta = null; let borrarNota = 0;
  const lista = () => `<h2>Casos de prueba</h2><p>Esto no es parte del juego. Cada caso empieza de nuevo.</p>${casos.map((c) => `<button data-caso="${c.clave}" aria-current="${c.clave === caso}"><b>${c.nombre}</b><small>${c.texto}</small></button>`).join('')}<button class="cerrar" data-caso="">Cerrar</button>`;

  async function poner(nota = '') {
    const modelo = await pantalla.preparar({ vidas, datos: {} }); puesta?.abort(); puesta = new AbortController(); document.body.className = '';
    document.body.innerHTML = `${pantalla.cuerpo}<div class="botones-prueba"><button class="boton-prueba">Casos de prueba</button>${conSemana ? '<button class="semana-prueba">Avanzar semana</button>' : ''}</div><p class="nota-prueba" role="status">${nota}</p><dialog class="casos-prueba"></dialog>`; clearTimeout(borrarNota); borrarNota = setTimeout(() => document.querySelector('.nota-prueba')?.replaceChildren(), 4000); // el de la nota anterior no borra la nueva
    const irA = (clave) => poner(`En el juego, acá se abre: ${clave}.`); pantalla.montar(modelo, { vidas, senal: puesta.signal, volver: irA, ir: irA });
    if (conSemana) document.querySelector('.semana-prueba').onclick = async () => { document.body.classList.add('ocupado'); await servicio.enviar('jugarSemana'); await poner('Pasó una semana.'); };
    const dialogo = document.querySelector('.casos-prueba'); document.querySelector('.boton-prueba').onclick = () => { dialogo.innerHTML = lista(); dialogo.showModal(); };
    dialogo.onclick = async ({ target }) => { const cual = target.closest('[data-caso]')?.dataset.caso; if (cual === undefined) return; dialogo.close(); if (cual) { caso = cual; await servicio.enviar('caso', { clave: caso }); await poner(); } };
  }

  const hojas = [new URL('../letras.css', import.meta.url), ...(pantalla.letras ?? [])].map((href) => ({ href })).concat(pantalla.hojas, { href: new URL('./suelta.css', import.meta.url) });
  const bajadas = hojas.map(({ href, media = 'all' }) => new Promise((ok, mal) => { const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href, media, onload: () => ok({ hoja: l.sheet, media }), onerror: mal }); document.head.append(l); }));
  try { const [puestas] = await Promise.all([Promise.all(bajadas), servicio.iniciar()]); await Promise.all([bajarLetras(), bajarFotos(fotosDeLasHojas(puestas))]); await servicio.enviar('caso', { clave: caso }); await poner(); } catch (error) { document.querySelector('.cargando, .nota-prueba').textContent = error.message ?? 'No se pudo cargar. Probá de nuevo.'; }
}
