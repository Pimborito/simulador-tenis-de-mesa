// El partido sobre la mesa de la portada: se mueven la pelota y las dos paletas, y las caras cambian de gesto. No hay personajes.

import { crearCamara } from './camara.js';
import { crearEscena } from './escena.js';
import { leerElSaque } from './leer.js';
import { crearEleccion, loQueSeOfrece } from '../eleccion.js';
import { alTocar, armar, foto, MEDIDAS, montar, noLlega } from '../pagina.js';
import { EFECTOS, finalDe } from '../textos.js';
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
  let notas; let quieroJugar; let leyo = null; // lo que creyó del saque y lo que era de verdad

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
      ({ notas, quieroJugar } = op); yo.querySelector('b').textContent = op.usuario; el.querySelector('b').textContent = op.rival; gestos('neutral', 'neutral'); anotar(op.tanto); await esperar(500);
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
    async leer(saque, { efecto, opciones, lectura }) {
      const cree = await leerElSaque(escenario, { vista, paleta: roja, efecto, opciones, lectura, pelota: saque.pelota, escala: nitidez }); leyo = { efecto, cree }; return cree;
    },
    async elegirGolpe(decision, tanto) {
      anotar(tanto); solo(false); const { golpes, zonas } = loQueSeOfrece(decision, Boolean(leyo) && !leyo.cree); const { pelotaQueLlega } = decision.situacion;
      if (leyo) decir(leyo.cree ? `Para vos: ${EFECTOS[leyo.cree].nombre.toLowerCase()}` : 'No le viste el efecto'); else decir(pelotaQueLlega?.texto ?? '');
      abajo.innerHTML = `<div class="golpes de${golpes.length}">${golpes.map((g) => `<button data-golpe="${g.clave}" class="${g.tono}"><b>${g.nombre}</b><span>${g.texto}</span><em>${[0, 1, 2].map((n) => `<u class="${n <= g.riesgo ? 'x' : ''}"></u>`).join('')}</em></button>`).join('')}</div>`;
      const eleccion = crearEleccion(({ tipo, zona }) => { for (const b of abajo.querySelectorAll('button')) b.classList.toggle('si', b.dataset.golpe === tipo); for (const z of zonas) z.elegida = z.clave === zona; abajo.classList.toggle('faltaLado', Boolean(tipo) && !zona); escena.poner({ eligiendo: Boolean(tipo) }); });
      const tocar = (e) => { const b = e.target.closest('[data-golpe]'); if (b) { eleccion.golpe(b.dataset.golpe); return; } const r = escenario.getBoundingClientRect(); const z = escena.zonaEn((e.clientX - r.left) / escala(), (e.clientY - r.top) / escala()); if (z) eleccion.zona(z); };
      escena.poner({ zonas, eligiendo: false }); abajo.classList.add('se'); escenario.addEventListener('click', tocar); const elegido = await eleccion.listo;
      escenario.removeEventListener('click', tocar); abajo.classList.remove('se', 'faltaLado'); escena.poner({ zonas: null });
      if (leyo) { const bien = leyo.cree === leyo.efecto; decir(bien ? `¡La leíste! ${EFECTOS[leyo.efecto].nombre}` : `Era ${EFECTOS[leyo.efecto].nombre.toLowerCase()}`, bien ? 'bien' : 'mal'); leyo = null; await esperar(bien ? 500 : 1000); }
      return elegido;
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
