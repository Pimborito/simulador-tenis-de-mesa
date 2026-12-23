// El manejo de una pantalla que es un lugar con objetos (el placard, la lata): se toca uno, sale de su lugar y al lado se ve su papel.
// Cada pantalla trae sus vistas, cómo lee la API y sus acciones; acá no hay nada propio de ninguna.

import { limpio } from './piezas.js';

const $ = (s) => document.querySelector(s);

/**
 * @param {object} op
 * @param {{ iniciar: Function, enviar: Function }} op.servicio la conexión con la API (ver `comun/servicio.js`)
 * @param {Array<object>} op.casos los casos de prueba
 * @param {() => Promise<object>} op.leer devuelve los datos ya listos para las vistas, con `fecha` y `saldo` (lo que va resaltado al lado de la fecha)
 * @param {(datos: object, estado: object) => string} op.vista el lugar con todos sus objetos
 * @param {Record<string, { vista: (dato: object, estado: object) => string }>} op.objetos
 * @param {() => object} [op.alAbrir] lo elegido dentro de un objeto, que vuelve a cero cada vez que se abre o se guarda uno
 * @param {() => object} [op.alEmpezar] lo que vuelve a cero al abrir otra partida, como la página de un álbum
 * @param {(pantalla: object) => Record<string, Function>} op.acciones qué hace cada botón propio
 * @param {(estado: object, campo: HTMLInputElement, deCerca: HTMLElement) => void} [op.alEscribir] cuando se mueve una barra o se escribe
 * @param {(escena: HTMLElement) => void} [op.alDibujar] después de dibujar el lugar, para acomodar lo que va sobre la foto
 */
export function crearPantalla({ servicio, casos, leer, vista, objetos, alAbrir = () => ({}), alEmpezar = () => ({}), acciones, alEscribir = null, alDibujar = null }) {
  const deCerca = $('#de-cerca'); const escena = $('#escena'); const aviso = $('#aviso'); const dialogo = $('#casos');
  const s = { datos: null, objeto: null, caso: casos[0].clave, ...alEmpezar(), ...alAbrir() };
  let ocupado = false; let relojDelAviso;

  function decir(texto, error = false) {
    clearTimeout(relojDelAviso);
    aviso.textContent = texto;
    aviso.classList.toggle('error', error);
    if (texto) relojDelAviso = setTimeout(() => decir(''), 4500);
  }

  /** @param {{ entra?: boolean }} como `entra`: el objeto recién se saca de su lugar */
  function dibujar({ entra = false } = {}) {
    $('#fecha').textContent = s.datos.fecha;
    $('#saldo').textContent = s.datos.saldo;
    escena.innerHTML = vista(s.datos, s);
    alDibujar?.(escena);
    escena.inert = Boolean(s.objeto);
    document.body.classList.toggle('mirando', Boolean(s.objeto));
    deCerca.hidden = !s.objeto;
    if (!s.objeto) { deCerca.innerHTML = ''; return; }
    const corrido = entra ? [0, 0] : [deCerca.scrollTop, deCerca.querySelector('.papel')?.scrollTop ?? 0];
    deCerca.innerHTML = objetos[s.objeto].vista(s.datos[s.objeto], s);
    deCerca.dataset.objeto = s.objeto;
    [deCerca.scrollTop, deCerca.querySelector('.papel').scrollTop] = corrido;
    if (entra) sacar();
  }

  /** El objeto sale de su lugar y se agranda. */
  function sacar() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const desde = escena.querySelector(`[data-a="abrir:${s.objeto}"]`).getBoundingClientRect();
    const pieza = deCerca.querySelector('.objeto'); const hasta = pieza.getBoundingClientRect();
    const corre = [desde.x + desde.width / 2 - hasta.x - hasta.width / 2, desde.y + desde.height / 2 - hasta.y - hasta.height / 2];
    pieza.animate([{ transform: `translate(${corre[0]}px, ${corre[1]}px) scale(${Math.min(1, desde.width / hasta.width)})` }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.3,1)' });
    deCerca.querySelector('.papel').animate([{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: 140, fill: 'backwards', easing: 'ease-out' });
  }

  const releer = async () => { s.datos = await leer(); };

  function volver() {
    const era = s.objeto;
    Object.assign(s, { objeto: null }, alAbrir());
    dibujar();
    escena.querySelector(`[data-a="abrir:${era}"]`)?.focus({ preventScroll: true });
  }

  /** Manda un mensaje a la API, vuelve a leer todo y avisa. */
  async function mandar(tipo, datos, texto) {
    await servicio.enviar(tipo, datos);
    Object.assign(s, alAbrir());
    await releer(); dibujar(); decir(texto);
  }

  async function abrirCaso(clave) {
    Object.assign(s, { caso: clave, objeto: null }, alEmpezar(), alAbrir());
    dialogo.close();
    $('#cargando').hidden = false;
    await servicio.enviar('caso', { clave });
    await releer(); dibujar();
    $('#cargando').hidden = true;
  }

  const ACCIONES = {
    abrir(objeto) { decir(''); Object.assign(s, { objeto }, alAbrir()); dibujar({ entra: true }); deCerca.querySelector('.volver').focus({ preventScroll: true }); },
    volver,
    async jugarSemana() { decir(''); await servicio.enviar('jugarSemana'); s.objeto = null; await releer(); dibujar(); decir('Pasó una semana.'); },
    casos() { $('#lista-de-casos').innerHTML = casos.map((c) => `<button class="caso" data-a="caso:${c.clave}" aria-current="${c.clave === s.caso}"><b>${limpio(c.nombre)}</b><small>${limpio(c.texto)}</small></button>`).join(''); dialogo.showModal(); },
    caso: abrirCaso,
    cerrar: () => dialogo.close(),
    ...acciones({ estado: s, dibujar, decir, mandar, releer }),
  };

  /** Una cosa por vez: mientras la API contesta, los demás toques no hacen nada. */
  async function hacer(tarea) {
    if (ocupado) return;
    ocupado = true;
    document.body.classList.add('ocupado');
    try { await tarea(); } catch (error) { $('#cargando').hidden = true; decir(error.message, true); } finally { ocupado = false; document.body.classList.remove('ocupado'); }
  }

  document.addEventListener('click', (e) => {
    const boton = e.target.closest('[data-a]');
    if (!boton) { if (e.target === deCerca || e.target.matches('.vitrina')) volver(); return; }
    const [que, ...resto] = boton.dataset.a.split(':');
    hacer(() => ACCIONES[que](resto.join(':')));
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && s.objeto && !dialogo.open) volver(); });
  if (alEscribir) document.addEventListener('input', ({ target }) => alEscribir(s, target, deCerca));

  hacer(async () => {
    await servicio.iniciar();
    await abrirCaso(new URLSearchParams(location.search).get('caso') ?? s.caso);
  });
}
