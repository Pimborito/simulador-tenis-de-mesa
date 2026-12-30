// El partido en el cuaderno. En PC, la mesa en una página y el resto en la otra; en el celular, todo en una hoja, con lo que se vio del rival en un señalador. Cada golpe se dibuja con el
// lápiz, y en los puntos que importan la hoja se acerca, el lápiz aprieta y todo alrededor se oscurece.

import { crearEleccion, loQueSeOfrece } from '../eleccion.js';
import { alTocar, armar, botonDeAyuda, montar } from '../pagina.js';
import { RITMOS } from '../ritmo.js';
import { finalDe, golpeDicho, LE_CUESTA, LES_CUESTA, loQueTrae } from '../textos.js';
import { loQueMarca } from '../marcas.js';
import { esperar, pausar, saltear } from '../tiempo.js';
import { MINUTO } from '../../../../data/minuto.js';
import { abrirAyuda } from './ayuda.js';
import { crearCamara } from './camara.js';
import { columnas, intenciones, pelotaDe } from './golpes.js';
import { pasarA } from './giro.js';
import { antesDelPartido, comoSale, elMinuto, elMinutoDelRival, finDelPartido, finDelSet, planillaDeLaSerie, pregunta } from './hojas.js';
import { palitos } from './mano.js';
import { marcaDe } from './persona.js';
import { crearPlano, dibujito } from './plano.js';

const PREGUNTA = { saque: '¿Cómo sacás?', recepcion: '¿Cómo la devolvés?', tercera: '¿Cómo la seguís?', peloteo: '¿Y ahora?' };
const ULTIMOS = 12;
/** Cómo salió del minuto, en dos palabras, mientras dura. */
const ANIMOS = { tranquilo: 'más tranquilo', conEmpuje: 'con empuje', apretado: 'nervioso', frio: 'frío' };
const instantanea = (jugador, fotos, gesto, animo) => `<div class="instantanea ${jugador.lado}"><i class="cinta"></i><img src="${fotos[gesto]}" alt=""><b>${marcaDe(jugador)}${jugador.nombre}</b>${animo ? `<em class="animo ${animo.clave}">${ANIMOS[animo.clave]}</em>` : ''}</div>`;
const FONDO = (vista) => new URL(`../imagenes/cuaderno-${vista}.webp`, import.meta.url).href;

/**
 * @param {'pc'|'celular'} vista
 * @param {{ caja: ParentNode, cancha: object, fotos: Object<string, object>, escudos: object|null, encabezado: string }} partido `caja`: dónde va el cuaderno; `cancha`: quién es quién
 *   (cancha.js); `fotos`: las tres caras (neutral, sonriente, concentrado) de cada jugador; `encabezado`: ronda y torneo
 */
export async function crearVistaDelCuaderno(vista, { caja, cancha, fotos, escudos, encabezado }) {
  /** La foto de un lado o, en dobles, las dos. */
  const delLado = (lado, gesto, animo) => { const las = cancha.delLado(lado).map((j) => instantanea(j, fotos[j.clave], gesto, j.quien === 'usuario' ? animo : null)).join(''); return dobles ? `<div class="pareja">${las}</div>` : las; };
  /** Las dos fotos con el tanteador en el medio. */
  const tablero = ([a, b], debajo, [mio, suyo] = ['neutral', 'neutral'], importa = false, animo = null) => `<header class="tablero">${delLado('usuario', mio, animo)}<div class="tanto"><p><b>${a}</b><i>–</i><b>${b}</b></p><small class="${importa ? 'importa' : ''}">${debajo}</small></div>${delLado('rival', suyo)}</header>`;
  const { dobles, ellos } = cancha; const nosotros = dobles ? 'ustedes' : 'vos'; const losOtros = dobles ? 'ellos' : ellos;
  /** En dobles, quién es quién: "Acosta" sale de su id. */
  const nombreDe = (id) => cancha.conId(id).nombre;
  let rueda = null; // en dobles, el orden en que pegan los cuatro en el punto
  const escenario = armar(`<main class="cuaderno"><div class="libro"><img class="fondo" src="${FONDO(vista)}" alt=""><section class="hoja izquierda"></section><section class="hoja derecha"></section><div class="giro"></div></div><div class="sombra toda"></div><div class="sombra mesa"></div></main>`);
  const { sacar } = montar(caja, escenario, vista); const q = (s) => escenario.querySelector(s); const libro = q('.libro'); const camara = crearCamara(escenario, libro, vista);
  let op; let ultimos = []; let plano;
  let marca = null; // lo que dijo el profe, para señalarlo en la hoja (ver loQueMarca)
  let animo = null; // cómo salió del minuto y cuántos puntos le quedan: `{ clave, quedan }`
  let cerrarAyuda = null;

  /** Da vuelta a la hoja de un set que empieza: la mesa vacía y el tanteador en cero. */
  async function hojaDeLosPuntos({ set, sets, puntos = [] }, gira) {
    const mesa = armar('<svg class="plano"></svg>'); crearPlano(mesa, vista, cancha);
    await pasarA(libro, vista, {
      izquierda: `<header class="arriba"><b class="set">Set ${set}</b><span>${encabezado}</span></header>${mesa.outerHTML}<div class="final"></div>`,
      derecha: `<div class="arriba">${tablero([0, 0], dondeVan(set, sets))}</div><div class="ultimos"></div><button class="senalador">Lo que vi</button><div class="visto papel">${loVisto()}</div><div class="abajo"></div>`,
    }, { clase: 'del-punto', gira });
    ultimos = puntos.slice(-ULTIMOS); plano = crearPlano(q('.plano'), vista, cancha); q('.senalador').addEventListener('click', () => q('.visto').classList.add('abierto')); q('.visto').addEventListener('click', () => q('.visto').classList.remove('abierto'));
  }
  const enSets = ([a, b]) => `${a}\u00a0a\u00a0${b}`; // entre dos parejas de fotos el renglón es angosto: que no se corte en el medio
  const dondeVan = (set, sets) => `Set ${set}${set > 1 ? ` · ${enSets(sets)}` : ''}`;
  function loVisto() {
    const flojo = op.notas.ladoFlojo();
    return `<i class="cinta"></i><b>Lo que vi de ${losOtros}</b>${op.notas.saques(3).map(([donde, n]) => `<p>${dobles ? 'sacan' : 'saca'} ${donde} ${palitos(n)}</p>`).join('') || '<p>todavía nada</p>'}${flojo ? `<p class="flojo">${(dobles ? LES_CUESTA : LE_CUESTA)[flojo]}</p>` : ''}`;
  }
  const carasDe = (gano) => (gano ? ['sonriente', 'neutral'] : ['neutral', 'sonriente']);
  const gestosDe = (tension) => (tension ? ['concentrado', 'concentrado'] : ['neutral', 'neutral']);
  function anotar({ marcador, sets, set, enJuego, tension }, gestos = gestosDe(tension)) {
    camara.tension(tension); q('.derecha .arriba').innerHTML = tablero(marcador, enJuego ?? dondeVan(set, sets), gestos, Boolean(enJuego), animo); q('.set').textContent = `Set ${set}`;
    pintarUltimos(); q('.visto').innerHTML = loVisto();
  }
  /** Debajo del tanteador: los últimos puntos o, en dobles, el orden de los cuatro con el que le toca. */
  function pintarUltimos(leToca) {
    const caja = q('.ultimos'); caja.classList.toggle('rueda', Boolean(rueda));
    caja.innerHTML = rueda ? rueda.map((clave) => { const j = cancha.de(clave); return `<span class="${j.lado} ${clave === leToca ? 'si' : ''}">${marcaDe(j)}${j.quien === 'usuario' ? 'Vos' : j.nombre}</span>`; }).join('<i>›</i>') : ultimos.map(dibujito).join('');
  }
  /** Mientras el punto se juega solo: a qué velocidad verlo, jugarlo uno o ir al próximo. */
  function solo() {
    const abajo = q('.abajo'); const puede = op.puedeJugar(); if (abajo.querySelector(`.solo[data-puede="${puede}"]`)) return; abajo.classList.remove('hecho');
    const pintar = () => { abajo.innerHTML = `<div class="solo" data-puede="${puede}"><p>El partido se juega solo</p><div class="ritmos">${Object.entries(RITMOS).map(([clave, r]) => `<button data-ritmo="${clave}" class="${clave === op.ritmo.clave ? 'si' : ''}">${r.nombre}</button>`).join('')}</div><button class="grande" data-solo="saltear">Saltear</button>${puede ? '<button class="grande" data-solo="quiero">El que viene lo juego yo</button>' : ''}</div>`; };
    pintar(); abajo.onclick = ({ target: { dataset, classList } }) => {
      if (dataset.ritmo) { op.ritmo.poner(dataset.ritmo); pintar(); }
      if (dataset.solo === 'saltear') op.saltear();
      if (dataset.solo === 'quiero') { op.quieroJugar(); classList.add('si'); }
    };
  }
  const vaciarAbajo = () => { const abajo = q('.abajo'); abajo.onclick = null; abajo.innerHTML = ''; };
  let abierto = false; // la primera hoja ya está abierta: no gira
  /** Da vuelta la hoja y espera que elija cómo seguir. `sigue`: el set que viene, si el partido no terminó; `serie`: si es de una serie por equipos, su planilla va encima primero. */
  async function hojaDe(hojas, sigue, serie) {
    camara.tension(0); camara.mirar('todo'); await pasarA(libro, vista, hojas, { clase: 'del-set', gira: abierto }); abierto = true;
    if (serie) await verSerie(serie);
    const que = await alTocar(q('.hoja.derecha'), 'sigue'); if (sigue && que !== 'simular') await hojaDeLosPuntos(sigue); return que;
  }

  /** Lo que va arriba de los golpes: la pregunta y, en dobles, de quién le llega y a quién se la manda. */
  function encabezadoDe(fase, { situacion: { dobles: turno } }) {
    const deQuien = turno && `${fase === 'saque' ? 'Sacás vos' : `Te llega de ${nombreDe(turno.teLlegaDe.id)}`}, se la mandás a ${nombreDe(turno.lePegasA.id)}`;
    return `<h2>${PREGUNTA[fase]}</h2>${turno ? `<p class="turno">${deQuien}</p>` : ''}`;
  }
  /** Los golpes en sus columnas y los tres lados en la mesa: con los dos tocados sale solo. */
  async function elegirGolpeYZona(abajo, decision) {
    const { tipo: fase } = decision;
    const pintar = () => {
      const { tipo, zona } = eleccion.elegido; const visto = loQueSeOfrece(decision, op.pistas); const dicho = loQueMarca(marca, decision);
      const golpes = visto.golpes.map((g) => ({ ...g, profe: dicho.golpes.includes(g.clave) })); const recibe = cancha.conId(decision.situacion.dobles?.lePegasA.id ?? cancha.delLado('rival')[0].clave); // de su mano sale de qué lado cae cada zona
      const zonas = visto.zonas.map((z) => ({ ...z, profe: z.clave === dicho.zona })); plano.zonas(zonas, zona, tipo && pelotaDe(fase, tipo), recibe.mano, eleccion.zona); abajo.innerHTML = `${encabezadoDe(fase, decision)}${columnas(fase, golpes, tipo)}`;
    };
    const eleccion = crearEleccion(pintar);
    pintar(); abajo.onclick = (e) => { const b = e.target.closest('[data-golpe]'); if (b) eleccion.golpe(b.dataset.golpe); };
    const { tipo, zona } = await eleccion.listo; return `${tipo}:${zona}`;
  }
  /** Qué busca con el golpe: un toque alcanza. */
  function elegirIntencion(abajo, decision) {
    const { tipo: fase, elecciones: { intenciones: lista } } = decision;
    const pintar = (elegida) => { abajo.innerHTML = `${encabezadoDe(fase, decision)}${intenciones(lista, elegida)}`; };
    pintar();
    return new Promise((listo) => { abajo.onclick = (e) => { const b = e.target.closest('[data-intencion]'); if (!b) return; const { intencion } = b.dataset; abajo.onclick = null; pintar(intencion); setTimeout(() => listo(`intencion:${intencion}`), 260); }; });
  }

  /** La planilla de la serie encima de la hoja, hasta que la cierra. */
  async function verSerie(serie) { camara.tension(0); camara.mirar('todo'); const p = papel(planillaDeLaSerie(serie, escudos)); await alTocar(p, 'sigue'); p.remove(); }

  /** Un papel encima de la hoja; devuelve cómo sacarlo. */
  function papel(html) { const p = armar(`<div class="encima">${html}</div>`); escenario.append(p); return p; }

  return {
    cerrar: () => { cerrarAyuda?.(); sacar(); },
    /** @param {{ pistas: object, ritmo: object, notas: object, quieroJugar: Function, saltear: Function, puedeJugar: () => boolean }} opciones */
    empezar(opciones) {
      op = opciones;
      escenario.append(botonDeAyuda(() => { pausar(); cerrarAyuda = abrirAyuda(escenario, cancha, op.detalle, () => { cerrarAyuda = null; pausar(false); }); }));
    },
    /** La hoja de los puntos de un set, sin esperar nada: para cuando se salteó o se retoma un partido. */
    async hoja(tanto) { await hojaDeLosPuntos(tanto, false); abierto = true; anotar({ ...tanto, tension: 0 }); },
    /** Lo que dijo el profe: queda señalado hasta que diga otra cosa. */
    marcar(nueva) { marca = nueva; },
    async arrancaElPunto({ solo: esSolo, ritmo, rueda: orden, ...tanto }) {
      rueda = orden; camara.mirar(esSolo ? 'todo' : 'mesa'); anotar(tanto); plano.limpiar(op.notas.piques(), tanto.tension, rueda); if (esSolo) solo(); else vaciarAbajo(); await esperar(ritmo.arranque);
    },
    /** @param {{ solo: boolean, ritmo: object, espera?: { posicion, posicionRival }, frena?: boolean }} como `espera`: dónde está cada uno, si después de este golpe hay que decidir */
    async golpe(golpes, i, { solo: esSolo, ritmo, espera, frena }) {
      const golpe = golpes[i];
      if (rueda) pintarUltimos(golpe.jugador);
      if (!esSolo) camara.mirar('mesa');
      await plano.golpe(golpe, { vuelo: ritmo.vuelo, sigue: espera?.posicion ?? golpes[i + 1]?.posicion ?? null, vuelve: espera?.posicionRival ?? golpes[i + 1]?.posicionRival ?? null, frena: frena ? () => camara.frenar(plano.enPantalla(golpe)) : null, dicho: ritmo.nombra ? golpeDicho(golpe) : '' });
      if (!espera) await esperar(ritmo.entre);
    },
    async cierraElPunto(punto, { ritmo, cierraSet, solo: esSolo, ...tanto }) {
      await camara.soltar(); const gano = punto.ganoElUsuario; if (animo && !(animo.quedan -= 1)) animo = null; ultimos = [...ultimos, punto].slice(-ULTIMOS); anotar({ ...tanto, tension: Number(escenario.dataset.tension) }, carasDe(gano));
      const cartel = q('.final'); cartel.innerHTML = `<b>${finalDe(punto, cancha)}</b>${cierraSet ? `<span>Set para ${gano ? nosotros : losOtros}</span>` : ''}`; cartel.className = `final se ${gano ? 'gana' : 'pierde'}`;
      await esperar(cierraSet ? 1900 : ritmo.cierre); cartel.className = 'final';
    },
    /** @returns {Promise<string>} la clave con la que se contesta: el golpe y la zona o, en el detalle simple, lo que se busca */
    async elegirGolpe(decision, tanto) {
      const { tipo: fase, elecciones } = decision; const { puntoEnCurso, pelotaQueLlega, dobles: turno } = decision.situacion; const abajo = q('.abajo');
      anotar(tanto); if (turno) pintarUltimos('usuario'); if (pelotaQueLlega && puntoEnCurso.length) plano.anotar(loQueTrae(pelotaQueLlega), puntoEnCurso.at(-1)); camara.mirar('todo');
      abajo.classList.remove('hecho');
      const elegido = await (elecciones.intenciones ? elegirIntencion(abajo, decision) : elegirGolpeYZona(abajo, decision));
      abajo.onclick = null; plano.sinZonas(); abajo.classList.add('hecho'); return elegido;
    },

    /** Su profe pidió minuto. @returns {Promise<string>} el plan que le propone, si le hace caso, o `igual` */
    async minuto(datos) {
      camara.tension(0); camara.mirar('todo'); const p = papel(elMinuto(datos)); const que = await alTocar(p, 'sigue');
      if (que !== 'igual') marca = { ...marca, plan: que };
      animo = ANIMOS[datos.sale.clave] ? { clave: datos.sale.clave, quedan: MINUTO.dura } : null;
      p.innerHTML = comoSale(datos, fotos.usuario); await esperar(1700); p.remove(); return que;
    },
    async minutoDelRival() { camara.tension(0); camara.mirar('todo'); const p = papel(elMinutoDelRival({ nombre: ellos, fotos: fotos.rival })); await esperar(1500); p.remove(); },
    /** Un papel encima para contestar (entrar, abandonar). @returns {Promise<string>} la clave elegida */
    async preguntar(datos) {
      camara.tension(0); camara.mirar('todo'); const p = papel(pregunta(datos)); const que = await alTocar(p, 'sigue'); p.remove(); return que;
    },

    /** @returns {Promise<string>} el plan elegido, o `simular` */
    antesDelPartido: ({ serie, ...datos }) => hojaDe(antesDelPartido({ ...datos, tablero: tablero([0, 0], 'Todavía no empezó') }), { set: 1, sets: [0, 0] }, serie),
    verSerie,
    entreSets: ({ marcador, sets, ...datos }) => hojaDe(finDelSet({ ...datos, dobles, tablero: tablero(marcador, `Set para ${datos.gano ? nosotros : losOtros} · ${enSets(sets)}`, carasDe(datos.gano)) }), { set: datos.set + 1, sets }),
    terminar: ({ marcador, ...datos }) => hojaDe(finDelPartido({ ...datos, ellos, dobles, tablero: tablero(marcador, 'Terminado', carasDe(datos.gano)) }), null),
  };
}
