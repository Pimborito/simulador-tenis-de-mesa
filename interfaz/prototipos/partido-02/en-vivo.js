// El partido en vivo dentro del juego: cuando la semana se frena en un partido, se abre el cuaderno encima de la pantalla, se juegan los que haya y se vuelve.

import { crearCancha } from './cancha.js';
import { armarGente, escudosDeLaSerie } from './gente.js';
import { jugarPartido } from './orden.js';
import { queVista } from './pagina.js';
import { crearRitmo } from './ritmo.js';
import { pausar, saltear } from './tiempo.js';
import { crearVistaDelCuaderno } from './cuaderno/vista.js';

const HOJAS = ['../comun/avisos/planilla.css', './estilos.css', '../comun/libro/hoja.css'].map((ruta) => new URL(ruta, import.meta.url).href);
export const hayPartido = (estado) => estado?.freno?.tipo === 'partidoEnVivo';
const cargada = (link) => new Promise((listo) => { link.onload = link.onerror = listo; });

/**
 * La capa donde va el cuaderno: en su propia raíz, para que sus estilos y los del juego no se mezclen. Queda debajo del botón del menú, y mientras el menú está abierto el partido espera.
 */
async function crearCapa(senal) {
  const capa = document.createElement('partido-en-vivo'); const raiz = capa.attachShadow({ mode: 'open' });
  const hojas = HOJAS.map((href) => Object.assign(document.createElement('link'), { rel: 'stylesheet', href })); const listas = Promise.all(hojas.map(cargada)); raiz.append(...hojas);
  const fondo = Object.assign(new Image(), { src: new URL(`./imagenes/cuaderno-${queVista()}.webp`, import.meta.url).href });
  capa.addEventListener('click', (e) => e.stopPropagation()); // lo que se toca en el partido no le llega a la pantalla de abajo
  document.body.append(capa); await Promise.all([listas, fondo.decode().catch(() => {})]);
  addEventListener('click', (e) => { if (e.target.closest?.('.del-menu')) pausar(); }, { capture: true, signal: senal });
  addEventListener('close', () => pausar(false), { capture: true, signal: senal });
  return { raiz, sacar: () => capa.remove() };
}

/**
 * Juega en pantalla los partidos en los que se frenó la semana.
 * @param {{ enviar: Function, ver: Function, estado: object, senal: AbortSignal, alResponder: () => void }} juego `estado`: el que dejó el freno; `senal`: se corta si se sale de la
 *   pantalla; `alResponder`: el partido avanzó (lo que se guardó antes quedó viejo)
 * @returns {Promise<object>} el estado cuando ya no queda ningún partido. Si se sale de la pantalla en el medio no vuelve: el partido queda donde estaba y se retoma al entrar.
 */
export async function jugarEnVivo({ enviar, ver, estado, senal, alResponder }) {
  const cortado = () => senal.aborted; const nunca = () => new Promise(() => {});
  const responder = async (freno, clave) => { if (cortado()) return nunca(); const respuesta = await enviar('responder', { freno: freno.id, clave }); alResponder(); return respuesta; };
  const [inicio, ficha, consejos] = await Promise.all([ver('inicioJugador'), ver('fichaJugador'), ver('consejos')]);
  const valorDe = (clave) => ficha.grupos.flatMap((g) => g.atributos).find((a) => a.clave === clave).valor;
  const jugador = { nivel: ficha.nivel, lecturaTactica: valorDe('lecturaTactica') };
  const limpiar = () => { pausar(false); saltear(false); };
  limpiar(); const capa = await crearCapa(senal);
  let actual = estado;
  while (hayPartido(actual) && !cortado()) {
    const { partido, decision } = actual.freno.datos;
    const cancha = crearCancha(partido, inicio.persona, decision.situacion?.manos);
    const fotos = await armarGente({ inicio, partido, cancha }); const escudos = escudosDeLaSerie(partido.serie, inicio, partido.rivales?.[0] ?? partido.rival);
    const vista = await crearVistaDelCuaderno(queVista(), { caja: capa.raiz, cancha, fotos, escudos, encabezado: [partido.ronda, partido.torneo].filter(Boolean).join(' · ') });
    const cerrar = () => { vista.cerrar(); limpiar(); }; senal.addEventListener('abort', cerrar);
    try { actual = await jugarPartido(vista, { freno: actual.freno, cancha, responder, cortado, ritmo: crearRitmo(), profe: consejos.profe?.nombre ?? null, jugador }); } finally { senal.removeEventListener('abort', cerrar); vista.cerrar(); }
  }
  capa.sacar(); limpiar();
  return cortado() ? nunca() : actual;
}
