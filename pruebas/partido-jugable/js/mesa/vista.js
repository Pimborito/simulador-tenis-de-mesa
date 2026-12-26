// El partido sobre la mesa de la portada: se mueven la pelota y las dos paletas, y las caras cambian de gesto. No hay personajes.

import { crearCamara } from './camara.js';
import { crearEscena } from './escena.js';
import { leerElSaque } from './leer.js';
import { crearEleccion, loQueSeOfrece } from '../eleccion.js';
import { alTocar, armar, botonDeLectura, foto, MEDIDAS, montar, noLlega } from '../pagina.js';
import { EFECTOS, finalDe, loQueLlega } from '../textos.js';
import * as sonido from '../sonido.js';
import { esperar, saltear } from '../tiempo.js';

const cara = (quien) => `<div class="cara">${['neutral', 'concentrado', 'sonriente'].map((g) => `<img src="imagenes/${quien}-${g}.webp" data-gesto="${g}" alt="">`).join('')}</div>`;

export async function crearVistaDeMesa(vista) {
  const [fondo, roja, negra] = await Promise.all([foto(`torneo-${vista}`), foto('paleta-roja'), foto('paleta-negra')]);
  const escenario = armar(`<main class="mesa"><img class="fondo" src="imagenes/torneo-${vista}.webp" alt=""><canvas class="juego"></canvas><div class="velo"></div>
    <div class="quien yo">${cara('nico')}<div><b></b><small></small></div></div><div class="quien el">${cara('medina')}<div><b></b><small></small></div></div>
    <div class="tanto"><b>0</b><i>–</i><b>0</b><p></p></div><div class="final"></div><div class="nota"></div>
    <div class="abajo"></div><div class="solo"><button data-solo="quiero">Este lo juego yo</button><button data-solo="saltear">A mi próximo punto</button></div></main>`);
  const { escala, sacar } = montar(escenario, vista); const q = (s) => escenario.querySelector(s);
  const nitidez = Math.min(2.5, Math.max(1, escala() * devicePixelRatio)); const lienzo = q('.juego'); [lienzo.width, lienzo.height] = MEDIDAS[vista].map((v) => Math.round(v * nitidez));
  const escena = crearEscena(lienzo, crearCamara(vista), { fondo, roja, negra });
  const [yo, el] = [q('.quien.yo'), q('.quien.el')]; const abajo = q('.abajo'); const nota = q('.nota');
  let notas; let quieroJugar; let lectura; let leyo = null; // lo que creyó del saque y lo que era de verdad
  let repintar = null; // mientras elige, cómo volver a mostrar los golpes si cambia la lectura

  const gestos = (mio, suyo) => { for (const [caja, gesto] of [[yo, mio], [el, suyo]]) for (const i of caja.querySelectorAll('img')) i.classList.toggle('se', i.dataset.gesto === gesto); };
  /** Un cartelito arriba de la pelota, sin salirse de la pantalla. */
  const decir = (texto, tono = '') => {
    nota.textContent = texto; if (!texto) { nota.className = 'nota'; return; }
    const { x, y, metro } = escena.dondeEstaLaPelota(); const media = nota.offsetWidth / 2 + 8;
    Object.assign(nota.style, { left: `${Math.max(media, Math.min(MEDIDAS[vista][0] - media, x))}px`, top: `${y - metro * 0.05 - 12}px` }); nota.className = `nota se ${tono}`;
  };
  function anotar({ marcador, sets, set, enJuego }) {
    const [a, b] = escenario.querySelectorAll('.tanto b'); [a.textContent, b.textContent] = marcador;
    const cartel = q('.tanto p'); cartel.textContent = enJuego ? `Set ${set} · ${enJuego}` : `Set ${set}`; cartel.className = enJuego ? (enJuego.endsWith('contra') ? 'peligro' : 'clave') : '';
    const [saque] = notas.saques(1); el.querySelector('small').textContent = notas.ladoFlojo() ?? (saque ? `saca ${saque[0]}` : '');
    yo.querySelector('small').textContent = `${sets[0]} a ${sets[1]} en sets`;
  }
  const solo = (se) => q('.solo').classList.toggle('se', se);
  q('.solo').addEventListener('click', (e) => { const que = e.target.dataset.solo; if (que === 'saltear') saltear(); if (que === 'quiero') { quieroJugar(); e.target.classList.add('si'); saltear(); } });

  return {
    cerrar() { escena.morir(); sacar(); },
    async empezar(op) {
      ({ notas, quieroJugar, lectura } = op); escenario.append(botonDeLectura(lectura, () => repintar?.())); yo.querySelector('b').textContent = op.usuario; el.querySelector('b').textContent = op.rival; gestos('neutral', 'neutral'); anotar(op.tanto); await esperar(500);
    },
    async arrancaElPunto({ sacaElUsuario, rapido, ...tanto }) {
      anotar(tanto); decir(''); solo(rapido); if (!rapido) q('[data-solo=quiero]').classList.remove('si');
      gestos(tanto.enJuego ? 'concentrado' : 'neutral', tanto.enJuego ? 'concentrado' : 'neutral'); if (tanto.enJuego && !rapido) sonido.latido();
      await escena.preparar(sacaElUsuario, rapido);
    },
    async golpe(golpes, i, { rapido, punto, espera }) {
      if (noLlega(punto, i)) return;
      decir(''); solo(rapido); const sigue = espera ?? (noLlega(punto, i + 1) ? null : golpes[i + 1]?.posicion ?? null);
      await escena.golpear({ golpe: golpes[i], sigue: golpes[i].resultado === 'error' ? null : sigue, rapido, espera: Boolean(espera) });
    },
    async cierraElPunto(punto, { rapido, cierraSet, ...tanto }) {
      const gano = punto.ganoElUsuario; anotar(tanto); gestos(gano ? 'sonriente' : 'neutral', gano ? 'neutral' : 'sonriente'); if (!rapido || cierraSet) sonido.gente(gano);
      const cartel = q('.final'); cartel.innerHTML = `<b>${finalDe(punto)}</b>${cierraSet ? `<span>Set para ${gano ? 'vos' : 'Medina'}</span>` : ''}`; cartel.className = `final se ${gano ? 'gana' : 'pierde'}`;
      await esperar(cierraSet ? 1900 : rapido ? 420 : 1250); cartel.className = 'final';
    },
    async leer(saque, { efecto, opciones }) {
      const cree = await leerElSaque(escenario, { vista, paleta: roja, efecto, opciones, lectura: lectura.valor, pelota: saque.pelota, escala: nitidez }); leyo = { efecto, cree };
    },
    async elegirGolpe(decision, tanto) {
      anotar(tanto); solo(false); const loReal = loQueLlega(decision.situacion);
      if (!leyo) decir(loReal);
      else if (leyo.cree === leyo.efecto) decir(`¡Lo leíste! ${loReal}`, 'bien');
      else decir(leyo.cree ? `Creíste ${EFECTOS[leyo.cree].nombre.toLowerCase()} y es: ${loReal.toLowerCase()}` : `No lo viste. Es: ${loReal.toLowerCase()}`, 'mal');
      leyo = null;
      const pintar = () => {
        const { tipo, zona } = eleccion.elegido; const { golpes, zonas } = loQueSeOfrece(decision, lectura.pistas);
        abajo.innerHTML = `<div class="golpes de${golpes.length}">${golpes.map((g) => `<button data-golpe="${g.clave}" class="${g.tono} ${g.clave === tipo ? 'si' : ''}"><b>${g.nombre}</b><span>${g.texto}</span><em>${[0, 1, 2].map((n) => `<u class="${n <= g.riesgo ? 'x' : ''}"></u>`).join('')}</em></button>`).join('')}</div>`;
        escena.poner({ zonas: zonas.map((z) => ({ ...z, elegida: z.clave === zona })), eligiendo: Boolean(tipo) });
      };
      const eleccion = crearEleccion(pintar);
      const tocar = (e) => { const b = e.target.closest('[data-golpe]'); if (b) { eleccion.golpe(b.dataset.golpe); return; } const r = escenario.getBoundingClientRect(); const z = escena.zonaEn((e.clientX - r.left) / escala(), (e.clientY - r.top) / escala()); if (z) eleccion.zona(z); };
      pintar(); repintar = pintar; abajo.classList.add('se'); escenario.addEventListener('click', tocar); const elegido = await eleccion.listo;
      escenario.removeEventListener('click', tocar); repintar = null; abajo.classList.remove('se'); escena.poner({ zonas: null }); return elegido;
    },
    async elegirPlan(decision, tanto) {
      anotar({ ...tanto, marcador: [0, 0] }); solo(false); decir(''); escena.poner({ pelota: null });
      const caja = armar(`<div class="cartel"><b>${decision.titulo}</b><p>¿Cómo lo jugás?</p>${decision.elecciones.planes.map((p) => `<button data-plan="${p.clave}">${p.nombre}</button>`).join('')}</div>`); escenario.append(caja);
      const plan = await alTocar(caja, 'plan'); caja.remove(); return plan;
    },
    async terminar({ gano, sets }) {
      solo(false); escena.poner({ pelota: null }); gestos(gano ? 'sonriente' : 'neutral', gano ? 'neutral' : 'sonriente'); sonido.gente(gano);
      const caja = armar(`<div class="cartel"><b>${gano ? '¡Ganaste!' : 'Ganó Medina'}</b><p>${sets.map(([a, b]) => `${a}-${b}`).join(' · ')}</p><button data-sale="otra">Jugarlo otra vez</button><button data-sale="cambiar">Probarlo en el cuaderno</button><button data-sale="menu">Volver al menú</button></div>`);
      escenario.append(caja); return alTocar(caja, 'sale');
    },
  };
}
