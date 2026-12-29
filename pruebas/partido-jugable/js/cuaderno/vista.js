// El partido en el cuaderno. En PC, la mesa en una página y el resto en la otra; en el celular, todo en una hoja, con lo que se vio del rival en un señalador. Cada golpe se dibuja con el
// lápiz, y en los puntos que importan la hoja se acerca, el lápiz aprieta y todo alrededor se oscurece.

import { crearEleccion, loQueSeOfrece } from '../eleccion.js';
import { alTocar, armar, botonDeAyuda, botonDeLectura, montar } from '../pagina.js';
import { RITMOS } from '../ritmo.js';
import { finalDe, golpeDicho, LE_CUESTA, loQueTrae } from '../textos.js';
import { loQueMarca } from '../profe.js';
import { esperar, pausar, saltear } from '../tiempo.js';
import { MINUTO } from '../../../../data/minuto.js';
import { abrirAyuda } from './ayuda.js';
import { crearCamara } from './camara.js';
import { columnas, pelotaDe } from './golpes.js';
import { pasarA } from './giro.js';
import { antesDelPartido, comoSale, elMinuto, elMinutoDelRival, finDelPartido, finDelSet } from './hojas.js';
import { palitos } from './mano.js';
import { marcaDe } from './persona.js';
import { crearPlano, dibujito } from './plano.js';

const PREGUNTA = { saque: '¿Cómo sacás?', recepcion: '¿Cómo la devolvés?', tercera: '¿Cómo la seguís?', peloteo: '¿Y ahora?' };
const ULTIMOS = 12;
const GENTE = { usuario: { nombre: 'Nico', fotos: 'nico' }, rival: { nombre: 'Medina', fotos: 'medina' } };
/** Cómo salió del minuto, en dos palabras, mientras dura. */
const ANIMOS = { tranquilo: 'más tranquilo', conEmpuje: 'con empuje', apretado: 'nervioso', frio: 'frío' };
const instantanea = (quien, gesto, animo) => `<div class="instantanea ${quien}"><i class="cinta"></i><img src="imagenes/${GENTE[quien].fotos}-${gesto}.webp" alt=""><b>${marcaDe(quien)}${GENTE[quien].nombre}</b>${animo ? `<em class="animo ${animo.clave}">${ANIMOS[animo.clave]}</em>` : ''}</div>`;
/** Las dos fotos con el tanteador en el medio. */
const tablero = ([a, b], debajo, [mio, suyo] = ['neutral', 'neutral'], importa = false, animo = null) => `<header class="tablero">${instantanea('usuario', mio, animo)}<div class="tanto"><p><b>${a}</b><i>–</i><b>${b}</b></p><small class="${importa ? 'importa' : ''}">${debajo}</small></div>${instantanea('rival', suyo)}</header>`;

export async function crearVistaDelCuaderno(vista) {
  const escenario = armar(`<main class="cuaderno"><div class="libro"><img class="fondo" src="imagenes/cuaderno-${vista}.webp" alt=""><section class="hoja izquierda"></section><section class="hoja derecha"></section><div class="giro"></div></div><div class="sombra toda"></div><div class="sombra mesa"></div></main>`);
  const { sacar } = montar(escenario, vista); const q = (s) => escenario.querySelector(s); const libro = q('.libro'); const camara = crearCamara(escenario, libro, vista);
  let op; let ultimos = []; let plano;
  let marca = null; // lo que dijo el profe, para señalarlo en la hoja (ver loQueMarca)
  let animo = null; // cómo salió del minuto y cuántos puntos le quedan: `{ clave, quedan }`
  let repintar = null; // mientras elige, cómo volver a mostrar los golpes si cambia la lectura
  let cerrarAyuda = null;

  /** Da vuelta a la hoja de un set que empieza: la mesa vacía y el tanteador en cero. */
  async function hojaDeLosPuntos({ set, sets }, gira) {
    const mesa = armar('<svg class="plano"></svg>'); crearPlano(mesa, vista);
    await pasarA(libro, vista, {
      izquierda: `<header class="arriba"><b class="set">Set ${set}</b><span>Final · Súper Serie, 3ra</span></header>${mesa.outerHTML}<div class="final"></div>`,
      derecha: `<div class="arriba">${tablero([0, 0], dondeVan(set, sets))}</div><div class="ultimos"></div><button class="senalador">Lo que vi</button><div class="visto papel">${loVisto()}</div><div class="abajo"></div>`,
    }, { clase: 'del-punto', gira });
    ultimos = []; plano = crearPlano(q('.plano'), vista); q('.senalador').addEventListener('click', () => q('.visto').classList.add('abierto')); q('.visto').addEventListener('click', () => q('.visto').classList.remove('abierto'));
  }
  const dondeVan = (set, sets) => `Set ${set}${set > 1 ? ` · ${sets[0]} a ${sets[1]}` : ''}`;
  function loVisto() {
    const flojo = op.notas.ladoFlojo();
    return `<i class="cinta"></i><b>Lo que vi de Medina</b>${op.notas.saques(3).map(([donde, n]) => `<p>saca ${donde} ${palitos(n)}</p>`).join('') || '<p>todavía nada</p>'}${flojo ? `<p class="flojo">${LE_CUESTA[flojo]}</p>` : ''}`;
  }
  const carasDe = (gano) => (gano ? ['sonriente', 'neutral'] : ['neutral', 'sonriente']);
  const gestosDe = (tension) => (tension ? ['concentrado', 'concentrado'] : ['neutral', 'neutral']);
  function anotar({ marcador, sets, set, enJuego, tension }, gestos = gestosDe(tension)) {
    camara.tension(tension); q('.derecha .arriba').innerHTML = tablero(marcador, enJuego ?? dondeVan(set, sets), gestos, Boolean(enJuego), animo); q('.set').textContent = `Set ${set}`;
    q('.ultimos').innerHTML = ultimos.map(dibujito).join(''); q('.visto').innerHTML = loVisto();
  }
  /** Mientras el punto se juega solo: a qué velocidad verlo, jugarlo uno o ir al próximo. */
  function solo() {
    const abajo = q('.abajo'); if (abajo.querySelector('.solo')) return; abajo.classList.remove('hecho');
    const pintar = () => { abajo.innerHTML = `<div class="solo"><p>Este punto se juega solo</p><div class="ritmos">${Object.entries(RITMOS).map(([clave, r]) => `<button data-ritmo="${clave}" class="${clave === op.ritmo.clave ? 'si' : ''}">${r.nombre}</button>`).join('')}</div><button class="grande" data-solo="saltear">Ir a mi próximo punto</button><button class="grande" data-solo="quiero">El que viene lo juego yo</button></div>`; };
    pintar(); abajo.onclick = ({ target: { dataset, classList } }) => {
      if (dataset.ritmo) { op.ritmo.poner(dataset.ritmo); pintar(); }
      if (dataset.solo === 'saltear') saltear();
      if (dataset.solo === 'quiero') { op.quieroJugar(); classList.add('si'); }
    };
  }
  const vaciarAbajo = () => { const abajo = q('.abajo'); abajo.onclick = null; abajo.innerHTML = ''; };
  let abierto = false; // la primera hoja ya está abierta: no gira
  /** Da vuelta la hoja y espera que elija cómo seguir. `sigue`: el set que viene, si el partido no terminó. */
  async function hojaDe(hojas, sigue) {
    camara.tension(0); camara.mirar('todo'); await pasarA(libro, vista, hojas, { clase: 'del-set', gira: abierto }); abierto = true;
    const que = await alTocar(q('.hoja.derecha'), 'sigue'); if (sigue) await hojaDeLosPuntos(sigue); return que;
  }

  /** Un papel encima de la hoja; devuelve cómo sacarlo. */
  function papel(html) { const p = armar(`<div class="encima">${html}</div>`); escenario.append(p); return p; }

  return {
    cerrar: () => { cerrarAyuda?.(); sacar(); },
    empezar(opciones) {
      op = opciones;
      escenario.append(botonDeLectura(op.lectura, () => repintar?.()), botonDeAyuda(() => { pausar(); cerrarAyuda = abrirAyuda(escenario, () => { cerrarAyuda = null; pausar(false); }); }));
    },
    /** Lo que dijo el profe: queda señalado hasta que diga otra cosa. */
    marcar(nueva) { marca = nueva; },
    async arrancaElPunto({ solo: esSolo, ritmo, ...tanto }) {
      camara.mirar(esSolo ? 'todo' : 'mesa'); anotar(tanto); plano.limpiar(op.notas.piques(), tanto.tension); if (esSolo) solo(); else vaciarAbajo(); await esperar(ritmo.arranque);
    },
    /** @param {{ solo: boolean, ritmo: object, espera?: { posicion, posicionRival }, frena?: boolean }} como `espera`: dónde está cada uno, si después de este golpe hay que decidir */
    async golpe(golpes, i, { solo: esSolo, ritmo, espera, frena }) {
      const golpe = golpes[i];
      if (!esSolo) camara.mirar('mesa');
      await plano.golpe(golpe, { vuelo: ritmo.vuelo, sigue: espera?.posicion ?? golpes[i + 1]?.posicion ?? null, vuelve: espera?.posicionRival ?? golpes[i + 1]?.posicionRival ?? null, frena: frena ? () => camara.frenar(plano.enPantalla(golpe)) : null, dicho: ritmo.nombra ? golpeDicho(golpe) : '' });
      if (!espera) await esperar(ritmo.entre);
    },
    async cierraElPunto(punto, { ritmo, cierraSet, solo: esSolo, ...tanto }) {
      await camara.soltar(); const gano = punto.ganoElUsuario; if (animo && !(animo.quedan -= 1)) animo = null; ultimos = [...ultimos, punto].slice(-ULTIMOS); anotar({ ...tanto, tension: Number(escenario.dataset.tension) }, carasDe(gano));
      const cartel = q('.final'); cartel.innerHTML = `<b>${finalDe(punto)}</b>${cierraSet ? `<span>Set para ${gano ? 'vos' : 'Medina'}</span>` : ''}`; cartel.className = `final se ${gano ? 'gana' : 'pierde'}`;
      await esperar(cierraSet ? 1900 : ritmo.cierre); cartel.className = 'final';
    },
    async elegirGolpe(decision, tanto) {
      const { tipo: fase } = decision; const { puntoEnCurso } = decision.situacion; const abajo = q('.abajo');
      anotar(tanto); if (puntoEnCurso.length) plano.anotar(loQueTrae(decision.situacion.pelotaQueLlega), puntoEnCurso.at(-1)); camara.mirar('todo');
      const pintar = () => {
        const { tipo, zona } = eleccion.elegido; const visto = loQueSeOfrece(decision, op.lectura.pistas); const dicho = loQueMarca(marca, decision);
        const golpes = visto.golpes.map((g) => ({ ...g, profe: dicho.golpes.includes(g.clave) })); const zonas = visto.zonas.map((z) => ({ ...z, profe: z.clave === dicho.zona })); plano.zonas(zonas, zona, tipo && pelotaDe(fase, tipo), eleccion.zona); abajo.innerHTML = `<h2>${PREGUNTA[fase]}</h2>${columnas(fase, golpes, tipo)}`;
      };
      const eleccion = crearEleccion(pintar);
      abajo.classList.remove('hecho'); pintar(); repintar = pintar; abajo.onclick = (e) => { const b = e.target.closest('[data-golpe]'); if (b) eleccion.golpe(b.dataset.golpe); };
      const elegido = await eleccion.listo; abajo.onclick = null; repintar = null; plano.sinZonas(); abajo.classList.add('hecho'); return elegido;
    },

    /** Su profe pidió minuto. @returns {Promise<string|null>} el plan que le propone, si le hace caso */
    async minuto(datos) {
      camara.tension(0); camara.mirar('todo'); const p = papel(elMinuto(datos)); const que = await alTocar(p, 'sigue');
      if (que !== 'igual') marca = { plan: que };
      animo = ANIMOS[datos.sale.clave] ? { clave: datos.sale.clave, quedan: MINUTO.dura } : null;
      p.innerHTML = comoSale(datos); await esperar(1700); p.remove(); return que === 'igual' ? null : que;
    },
    async minutoDelRival() { camara.tension(0); camara.mirar('todo'); const p = papel(elMinutoDelRival()); await esperar(1500); p.remove(); },

    /** @returns {Promise<string>} el plan elegido */
    antesDelPartido: (datos) => hojaDe(antesDelPartido({ ...datos, tablero: tablero([0, 0], 'Todavía no empezó') }), { set: 1, sets: [0, 0] }),
    /** @returns {Promise<string>} el plan elegido, o `igual` si no había para elegir */
    entreSets: ({ marcador, sets, ...datos }) => hojaDe(finDelSet({ ...datos, tablero: tablero(marcador, `Set para ${datos.gano ? 'vos' : 'Medina'} · ${sets[0]} a ${sets[1]}`, carasDe(datos.gano)) }), { set: datos.set + 1, sets }),
    /** @returns {Promise<string>} `otra` o `menu` */
    terminar: ({ marcador, ...datos }) => hojaDe(finDelPartido({ ...datos, tablero: tablero(marcador, 'Terminado', carasDe(datos.gano)) }), null),
  };
}
