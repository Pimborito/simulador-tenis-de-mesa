// Arma una pantalla del juego que es un lugar con objetos (la lata, el álbum): se toca uno, sale de su lugar y al lado se ve su papel.
// También la que es un solo papel con pestañas (el perfil, el club): con `primero`, siempre hay uno a la vista y no se guarda en ningún lado.
// Cada lugar trae sus vistas, cómo lee la API y sus acciones; acá no hay nada propio de ninguno.

import { BOTON_DEL_MENU, HOJAS_DEL_BOTON } from '../menu/boton.js';
import { botonDeVolver, HOJA_DE_VOLVER } from '../volver/volver.js';
import { HOJA_DEL_CARTELITO } from './cartelito.js';
import { bajarFotos } from '../pantalla/fotos.js';
import { loQueSePerdio } from './piezas.js';

const aca = (ruta) => new URL(ruta, import.meta.url);
/** Según la etapa de la vida: a dónde lleva la puerta y qué conviene dejar listo. */
const ETAPAS = {
  jugador: { vuelve: { pantalla: 'habitacion', lugar: 'Habitación' }, despues: ['habitacion', 'cuaderno'] },
  entrenador: { vuelve: { pantalla: 'oficina', lugar: 'Oficina' }, despues: ['oficina'] },
};

/**
 * @param {object} op
 * @param {{ titulo: string, nombre: string }} op.lugar el título de arriba y cómo se nombra para quien no ve la pantalla
 * @param {URL[]} op.hojas sus hojas de estilo; la base de los lugares va sola
 * @param {(servicio: { enviar: Function, ver: Function }) => Promise<object>} op.leer devuelve los datos ya listos para las vistas, con `fecha` y `saldo` (lo que va resaltado al lado de la fecha)
 * @param {(datos: object, estado: object) => string} op.vista el lugar con todos sus objetos
 * @param {Record<string, { vista: (dato: object, estado: object) => string }>} op.objetos
 *   Si hay varios del mismo tipo (los alumnos), se abren con `abrir:tipo:cual` y la vista recibe `cual` al final.
 * @param {string} [op.primero] el que se ve al entrar, si siempre hay uno a la vista
 * @param {'jugador'|'entrenador'} [op.etapa] de qué etapa es: de ahí sale a dónde lleva la puerta
 * @param {{ pantalla: string, lugar: string, adonde: string }} [op.puerta] si la puerta no lleva a la casa de su etapa; `adonde`: cómo se dice ("a Mi club")
 * @param {(cual: string, estado: object) => Promise<void>} [op.antesDeAbrir] lo que hay que tener listo antes de sacar un objeto
 * @param {() => object} [op.alAbrir] lo elegido dentro de un objeto, que vuelve a cero cada vez que se abre o se guarda uno
 * @param {(parte?: string) => object} [op.alEmpezar] lo que vuelve a cero al entrar, como la página de un álbum; `parte`: a dónde se mandó a quien llega, si es una hoja
 * @param {(pantalla: { estado: object, dibujar: Function, decir: Function, mandar: Function, releer: Function, enviar: Function, irA: (pantalla: string, datos?: object) => Promise<void>, apuntes: () => object, apuntar: (cambios: object) => void, vidas: object }) => Record<string, Function>} op.acciones qué hace cada botón propio; `apuntes` es lo que la pantalla recuerda de cada vida
 * @param {(estado: object, campo: HTMLInputElement, deCerca: HTMLElement) => void} [op.alEscribir] cuando se mueve una barra o se escribe
 * @param {(escena: HTMLElement, datos: object) => void} [op.alDibujar] después de dibujar el lugar, para acomodar lo que va sobre la foto
 * @param {(senal: AbortSignal, pantalla: { estado: object, dibujar: Function }) => void} [op.alMontar] escuchas propias, que terminan con `senal`
 * @param {string} [op.pie] lo que va en el pie, al lado de la puerta
 * @param {() => string[]} [op.fotos] todas las que ponen sus vistas, para la carga del principio
 * @param {(datos: object) => string[]} [op.fotosDe] las que hacen falta con estos datos: se abren antes de mostrarlo
 * @param {(op: { vidas: object }) => Promise<void>} [op.adelantar]
 * @returns {object} la pantalla, como las pide `juego-01/LEEME.md`
 */
export function crearPantalla({ lugar, hojas, leer, vista, objetos, primero = null, etapa = 'jugador', puerta = null, antesDeAbrir = async () => {}, alAbrir = () => ({}), alEmpezar = () => ({}), acciones, alEscribir = null, alDibujar = null, alMontar = null, pie = '', fotos = () => [], fotosDe = () => [], adelantar = async () => {} }) {
  const vuelve = puerta ?? ETAPAS[etapa].vuelve; const despues = puerta ? [puerta.pantalla] : ETAPAS[etapa].despues;
  async function leerConFotos(servicio) { const datos = await leer(servicio); await bajarFotos(fotosDe(datos)); return datos; }

  /** `objeto`: el que se abre al llegar, cuando un aviso manda a verlo, y `parte`, a qué altura de su papel (`data-parte`). */
  async function preparar({ vidas, datos: { vida, objeto, parte } }) { await vidas.abrir(Number(vida)); return { vida: Number(vida), objeto: objeto in objetos ? objeto : primero, parte, datos: await leerConFotos(vidas.servicio) }; }

  function montar({ vida, objeto, parte, datos }, { vidas, ir, volver: irse, senal }) {
    const $ = (que) => document.querySelector(que); const { servicio } = vidas;
    const deCerca = $('#de-cerca'); const escena = $('#escena'); const aviso = $('#aviso');
    const s = { datos, objeto, ...alEmpezar(parte), ...alAbrir() };
    let ocupado = false; let relojDelAviso;
    let perdido = []; // lo que el último cambio dejó afuera de la semana: queda arriba del papel hasta que se mira otra cosa

    function decir(texto, error = false) {
      clearTimeout(relojDelAviso);
      aviso.textContent = texto;
      aviso.classList.toggle('error', error);
      if (texto) relojDelAviso = setTimeout(() => decir(''), 4500);
    }

    /** @param {{ entra?: boolean, arriba?: boolean }} como `entra`: el objeto recién se saca de su lugar */
    function dibujar({ entra = false, arriba = entra } = {}) {
      $('#fecha').textContent = s.datos.fecha;
      $('#saldo').textContent = s.datos.saldo;
      escena.innerHTML = vista(s.datos, s);
      alDibujar?.(escena, s.datos);
      escena.inert = Boolean(s.objeto);
      document.body.classList.toggle('mirando', Boolean(s.objeto));
      deCerca.hidden = !s.objeto;
      if (!s.objeto) { deCerca.innerHTML = ''; return; }
      const corrido = arriba ? [0, 0] : [deCerca.scrollTop, deCerca.querySelector('.papel')?.scrollTop ?? 0];
      const [que, cual] = s.objeto.split(':');
      deCerca.innerHTML = objetos[que].vista(s.datos[que], s, cual);
      deCerca.dataset.objeto = que;
      if (perdido.length) deCerca.querySelector('.papel').insertAdjacentHTML('afterbegin', loQueSePerdio(perdido));
      [deCerca.scrollTop, deCerca.querySelector('.papel').scrollTop] = corrido;
      if (entra) sacar();
    }

    /** El objeto sale de su lugar y se agranda. */
    function sacar() {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const de = document.querySelector(`[data-a="abrir:${s.objeto}"]`); if (!de) return; // se abrió desde una lista que no está en el lugar
      const desde = de.getBoundingClientRect();
      const pieza = deCerca.querySelector('.objeto'); const hasta = pieza.getBoundingClientRect();
      const corre = [desde.x + desde.width / 2 - hasta.x - hasta.width / 2, desde.y + desde.height / 2 - hasta.y - hasta.height / 2];
      pieza.animate([{ transform: `translate(${corre[0]}px, ${corre[1]}px) scale(${Math.min(1, desde.width / hasta.width)})` }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.3,1)' });
      deCerca.querySelector('.papel').animate([{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: 140, fill: 'backwards', easing: 'ease-out' });
    }

    /** Después de cambiar algo en la partida: se anota que está sin guardar y se vuelve a leer. */
    async function releer() { vidas.cambio(); s.datos = await leerConFotos(servicio); }

    function volver() {
      const era = s.objeto; perdido = [];
      Object.assign(s, { objeto: null }, alAbrir());
      dibujar();
      escena.querySelector(`[data-a="abrir:${era}"]`)?.focus({ preventScroll: true });
    }

    /** Manda un mensaje a la API, vuelve a leer todo y avisa. Con `arriba`, vuelve al principio del papel: cambió lo que se mira. Si algo de la semana se perdió, también, y lo dice ahí. */
    async function mandar(tipo, contenido, texto, { arriba = false } = {}) {
      perdido = (await servicio.enviar(tipo, contenido)).sePerdio ?? [];
      Object.assign(s, alAbrir());
      await releer(); dibujar({ arriba: arriba || perdido.length > 0 }); decir(texto);
    }

    const ACCIONES = {
      async abrir(cual) { decir(''); await antesDeAbrir(cual, s); perdido = []; Object.assign(s, { objeto: cual }, alAbrir()); if (primero) { dibujar({ arriba: true }); deCerca.querySelector(`[data-a="abrir:${cual}"]`).focus({ preventScroll: true }); return; } dibujar({ entra: true }); deCerca.querySelector('.volver').focus({ preventScroll: true }); },
      volver,
      salir: () => irse(vuelve.pantalla, { vida }),
      ...acciones({ estado: s, dibujar, decir, mandar, releer, enviar: servicio.enviar, irA: (cual, conQue) => ir(cual, { vida, ...conQue }, { reemplaza: true }), apuntes: () => vidas.apuntes(vida), apuntar: (cambios) => vidas.apuntar(vida, cambios), vidas }),
    };

    /** Una cosa por vez: mientras la API contesta, los demás toques no hacen nada. */
    addEventListener('click', async ({ target }) => {
      const boton = target.closest('[data-a]');
      if (!boton) { if (!primero && (target === deCerca || target.matches('.vitrina'))) volver(); return; }
      const [que, ...resto] = boton.dataset.a.split(':'); if (ocupado || !ACCIONES[que]) return;
      ocupado = true; document.body.classList.add('ocupado');
      try { await ACCIONES[que](resto.join(':')); } catch (error) { decir(error.message, true); } finally { ocupado = false; document.body.classList.remove('ocupado'); }
    }, { signal: senal });
    addEventListener('keydown', ({ key }) => { if (key === 'Escape' && !primero && s.objeto && !document.querySelector('dialog[open]')) volver(); }, { signal: senal });
    if (alEscribir) addEventListener('input', ({ target }) => { if (s.objeto) alEscribir(s, target, deCerca); }, { signal: senal });

    dibujar(); if (s.objeto && parte) deCerca.querySelector(`[data-parte="${CSS.escape(parte)}"]`)?.scrollIntoView({ block: 'start' });
    alMontar?.(senal, { estado: s, dibujar });
    return { alVolver() { if (primero || !s.objeto) return false; volver(); return true; } };
  }

  return {
    hojas: [aca('base.css'), aca('de-cerca.css'), HOJA_DEL_CARTELITO, HOJA_DE_VOLVER, ...HOJAS_DEL_BOTON, ...hojas].map((href) => ({ href })),
    cuerpo: `${BOTON_DEL_MENU}<main id="escena" aria-label="${lugar.nombre}"></main><header><h1>${lugar.titulo}</h1><p><span id="fecha"></span><b id="saldo"></b></p></header>
      <section id="de-cerca" hidden></section><p id="aviso" role="status"></p><footer>${botonDeVolver(vuelve.lugar, vuelve.adonde)}${pie}</footer>`,
    etapa, despues, fotos, adelantar, preparar, montar,
  };
}
