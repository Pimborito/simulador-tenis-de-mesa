// Lo escrito encima de la escena: el marcador, la elección, el resultado y los ajustes de la prueba.
import { GOLPES, ZONAS, SITUACION } from './punto/guion.js';

const $ = (s) => document.querySelector(s);
const html = (piezas, ...valores) => String.raw({ raw: piezas }, ...valores);

export function crearPantalla({ alElegirGolpe, alElegirZona, alSeguir, alRepetir, alCambiarJugadores }) {
  const panel = $('#panel');
  const letreros = $('#letreros');
  let botones = {};

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-hace]');
    if (!b) return;
    ({ golpe: () => alElegirGolpe(b.dataset.id), zona: () => alElegirZona(b.dataset.id), seguir: alSeguir, repetir: alRepetir, jugadores: () => alCambiarJugadores(b.dataset.id) })[b.dataset.hace]();
  });

  const vista = (nombre, contenido = '') => { document.body.dataset.vista = nombre; panel.innerHTML = contenido; };
  return {
    marcador(vos, rival) { $('#vos').textContent = vos; $('#rival').textContent = rival; },
    jugadores(modo) { for (const b of document.querySelectorAll('[data-hace=jugadores]')) b.setAttribute('aria-pressed', b.dataset.id === modo); },
    fluidez(texto) { $('#fluidez').textContent = texto; },
    inicio() { vista('inicio', html`<h1>10 iguales</h1><p>Quinto set. Sacás vos.</p><button class="oro" data-hace="seguir">Jugar el punto</button>`); $('#cargando').hidden = true; },
    jugando() { letreros.innerHTML = ''; vista('jugando'); },
    decidir() {
      vista('decidir', html`<p class="situacion">${SITUACION}</p><div class="golpes" role="group" aria-label="Golpe">${GOLPES.map((g) => html`<button data-hace="golpe" data-id="${g.id}" aria-pressed="false"><b>${g.nombre}</b><span>${g.ayuda}</span><i class="${g.id}">${g.riesgo}</i></button>`).join('')}</div><p class="paso" aria-live="polite">Elegí el golpe</p>`);
      letreros.innerHTML = '';
      botones = {};
    },
    golpeElegido(id) {
      for (const b of panel.querySelectorAll('[data-hace=golpe]')) b.setAttribute('aria-pressed', b.dataset.id === id);
      panel.querySelector('.paso').textContent = 'Ahora tocá la mesa: adónde va';
      if (letreros.childElementCount) return;
      letreros.innerHTML = Object.entries(ZONAS).map(([zona, z]) => html`<button data-hace="zona" data-id="${zona}" style="--tono:${z.tono}"><b>${z.nombre}</b><span>${z.estado}</span></button>`).join('');
      botones = Object.fromEntries([...letreros.children].map((b) => [b.dataset.id, b]));
    },
    /** Pone el nombre de cada zona sobre su lugar de la mesa. */
    ubicar(lugares) { for (const { zona, x, y } of lugares) if (botones[zona]) botones[zona].style.translate = `calc(${(x * 100).toFixed(2)}vw - 50%) calc(${(y * 100).toFixed(2)}dvh - 50%)`; },
    final({ gano, cuenta }) { letreros.innerHTML = ''; vista('final', html`<h1 class="${gano ? 'bien' : 'mal'}">${gano ? 'Punto tuyo' : 'Punto del rival'}</h1><p>${cuenta}</p><div class="dos"><button class="oro" data-hace="seguir">Otra vez</button><button class="linea" data-hace="repetir">Ver repetición</button></div>`); },
    repitiendo() { vista('repitiendo', '<p class="cinta">Repetición</p>'); },
    error(texto) { $('#cargando').hidden = false; $('#cargando').textContent = texto; },
  };
}
