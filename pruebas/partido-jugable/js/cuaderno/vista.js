// El partido en el cuaderno: la mesa de arriba en una hoja y, en la otra, el tanteador, lo que se vio del rival y los golpes. Cada golpe se dibuja con el lápiz.

import { crearEleccion, loQueSeOfrece } from '../eleccion.js';
import { alTocar, armar, botonDeLectura, montar, noLlega } from '../pagina.js';
import { finalDe, loQueLlega, RIESGO } from '../textos.js';
import * as sonido from '../sonido.js';
import { esperar, saltear } from '../tiempo.js';
import { palitos } from './mano.js';
import { crearPlano, HOJA, rayasDe } from './plano.js';

const PREGUNTA = { saque: '¿Cómo sacás?', recepcion: '¿Cómo la devolvés?', tercera: '¿Cómo la seguís?', peloteo: '¿Y ahora?' };
const golpesVistos = (punto) => (punto.motivo === 'ganador' ? punto.golpes.slice(0, -1) : punto.golpes);
const dibujito = (punto) => `<svg viewBox="${HOJA}" class="${punto.ganoElUsuario ? 'gana' : 'pierde'}"><rect x="30" y="62" width="268" height="396"/><path d="M14 260H314"/><g>${rayasDe(golpesVistos(punto))}</g></svg>`;

export async function crearVistaDelCuaderno(vista) {
  const escenario = armar(`<main class="cuaderno"><img class="fondo" src="imagenes/cuaderno-${vista}.webp" alt="">
    <section class="hoja dibujo"><header><b class="set"></b><span class="juego"></span></header><svg class="plano" viewBox="${HOJA}"></svg><div class="final"></div></section>
    <section class="hoja cosas"><header class="tanto"><span>Vos</span><b>0</b><i>–</i><b>0</b><span>Medina</span><small></small></header><div class="ultimos"></div><div class="visto"></div><div class="abajo"></div></section></main>`);
  const { sacar } = montar(escenario, vista); const q = (s) => escenario.querySelector(s); const plano = crearPlano(q('.plano')); const abajo = q('.abajo');
  let notas; let ultimos; let quieroJugar; let lectura; let repintar = null; // mientras elige, cómo volver a mostrar los golpes si cambia la lectura

  function anotar({ marcador, sets, set, enJuego }) {
    const [a, b] = escenario.querySelectorAll('.tanto b'); [a.textContent, b.textContent] = marcador; q('.tanto small').innerHTML = `sets<br><b>${sets[0]} a ${sets[1]}</b>`;
    q('.set').textContent = `Set ${set}`; const juego = q('.juego'); juego.textContent = enJuego ?? 'Final · Súper Serie, 3ra'; juego.classList.toggle('importa', Boolean(enJuego));
    q('.ultimos').innerHTML = ultimos.map(dibujito).join(''); const flojo = notas.ladoFlojo();
    q('.visto').innerHTML = `<i></i><b>Lo que vi de Medina</b>${notas.saques(vista === 'pc' ? 3 : 2).map(([donde, n]) => `<p>saca ${donde} ${palitos(n)}</p>`).join('') || '<p>todavía nada</p>'}${flojo ? `<p class="flojo">${flojo}</p>` : ''}`;
  }
  function solo() {
    if (abajo.querySelector('.solo')) return;
    abajo.classList.remove('hecho'); abajo.innerHTML = '<div class="solo"><p>Este punto se juega solo</p><button data-solo="quiero">Este lo juego yo</button><button data-solo="saltear">Ir a mi próximo punto</button></div>';
    abajo.querySelector('.solo').addEventListener('click', (e) => { const que = e.target.dataset.solo; if (que === 'saltear') saltear(); if (que === 'quiero') { quieroJugar(); e.target.classList.add('si'); saltear(); } });
  }
  const cerrarCon = (html) => { abajo.classList.remove('hecho'); abajo.innerHTML = `<div class="cierre">${html}</div>`; };

  return {
    cerrar: sacar,
    async empezar(op) { ({ notas, quieroJugar, lectura } = op); escenario.append(botonDeLectura(lectura, () => repintar?.())); ultimos = [...op.ultimos]; anotar(op.tanto); await esperar(500); },
    async arrancaElPunto({ rapido, ...tanto }) { anotar(tanto); plano.limpiar(notas.piques()); if (rapido) solo(); else abajo.innerHTML = ''; if (tanto.enJuego && !rapido) sonido.latido(); await esperar(rapido ? 60 : 350); },
    async golpe(golpes, i, { rapido, punto, espera }) {
      if (noLlega(punto, i)) return;
      await plano.golpe(golpes[i], { rapido, sigue: golpes[i].resultado === 'error' ? null : espera ?? (noLlega(punto, i + 1) ? null : golpes[i + 1]?.posicion ?? null) });
    },
    async cierraElPunto(punto, { rapido, cierraSet, ...tanto }) {
      const gano = punto.ganoElUsuario; ultimos = [...ultimos, punto].slice(-10); anotar(tanto); if (!rapido || cierraSet) sonido.gente(gano);
      const cartel = q('.final'); cartel.innerHTML = `<b>${finalDe(punto)}</b>${cierraSet ? `<span>Set para ${gano ? 'vos' : 'Medina'}</span>` : ''}`; cartel.className = `final se ${gano ? 'gana' : 'pierde'}`;
      await esperar(cierraSet ? 1900 : rapido ? 420 : 1350); cartel.className = 'final';
    },
    async elegirGolpe(decision, tanto) {
      anotar(tanto); const { puntoEnCurso } = decision.situacion; if (puntoEnCurso.length) plano.anotar(loQueLlega(decision.situacion).toLowerCase(), puntoEnCurso.at(-1));
      const pintar = () => {
        const { tipo, zona } = eleccion.elegido; const { golpes, zonas } = loQueSeOfrece(decision, lectura.pistas); plano.zonas(zonas, zona, eleccion.zona);
        abajo.innerHTML = `<h2>${PREGUNTA[decision.tipo]}</h2><div class="golpes de${golpes.length}">${golpes.map((g) => `<button data-golpe="${g.clave}" class="${g.tono} ${g.clave === tipo ? 'si' : ''}"><b>${g.nombre}</b><span>${g.texto.toLowerCase()}</span><em class="r${g.riesgo}">${RIESGO[g.riesgo]}</em><svg viewBox="0 0 400 60" preserveAspectRatio="none"><path pathLength="1" d="M4 6Q200 -5 392 5Q406 32 390 54Q190 65 6 55Q-10 30 9 2"/></svg></button>`).join('')}</div>`;
      };
      const eleccion = crearEleccion(() => { sonido.lapiz(0.18); pintar(); }); const tocar = (e) => { const b = e.target.closest('[data-golpe]'); if (b) eleccion.golpe(b.dataset.golpe); };
      abajo.classList.remove('hecho'); pintar(); repintar = pintar; abajo.addEventListener('click', tocar);
      const elegido = await eleccion.listo; abajo.removeEventListener('click', tocar); repintar = null; plano.sinZonas(); abajo.classList.add('hecho'); return elegido;
    },
    async elegirPlan(decision, tanto) {
      anotar({ ...tanto, marcador: [0, 0] }); plano.limpiar(); cerrarCon(`<h2>${decision.titulo}: ¿cómo lo jugás?</h2>${decision.elecciones.planes.map((p) => `<button data-plan="${p.clave}">${p.nombre}</button>`).join('')}`);
      const plan = await alTocar(abajo, 'plan'); abajo.innerHTML = ''; return plan;
    },
    async terminar({ gano, sets }) {
      sonido.gente(gano); cerrarCon(`<h2 class="${gano ? 'gana' : 'pierde'}">${gano ? '¡Ganaste!' : 'Ganó Medina'}</h2><p>${sets.map(([a, b]) => `${a}-${b}`).join(' · ')}</p><button data-sale="otra">Jugarlo otra vez</button><button data-sale="cambiar">Probarlo en la mesa</button><button data-sale="menu">Volver al menú</button>`);
      return alTocar(abajo, 'sale');
    },
  };
}
