// Crear al jugador: primero cómo es y después quién es. Todo lo que se elige sale de `estado.opciones` del motor; con `paso: 2` abre en la planilla.
import { avisar } from '../comun/pantalla/avisar.js';
import { bajarFotos } from '../comun/pantalla/fotos.js';
import { pintarPersona, preparar as prepararPiezas, ropaDe } from '../comun/persona/persona.js';
import { carnet } from './vistas/carnet.js';
import { comoEs, marcar, pintarCopias } from './vistas/comoEs.js';
import { EDADES, quienEs } from './vistas/quienEs.js';
import { zonas } from './vistas/zonas.js';

const aca = (ruta) => new URL(ruta, import.meta.url);
const parada = matchMedia('(max-aspect-ratio: 1/1)');
const alAzar = (lista) => lista[Math.floor(Math.random() * lista.length)].clave;

let adelantado = null; // a quién se muestra al entrar: se arma antes, desde la pantalla principal, y se usa una sola vez
function adelantar({ vidas }) {
  adelantado ??= armar(vidas); adelantado.catch(() => { adelantado = null; }); return adelantado;
}
async function armar(vidas) {
  const [{ persona, opciones }] = await Promise.all([vidas.servicio.enviar('sortear'), prepararPiezas(), bajarFotos([aca(`../portada-01/imagenes/comedor-${parada.matches ? 'celular' : 'pc'}.webp`)])]);
  const vida = { sexo: persona.sexo, aspecto: persona.aspecto, nombre: '', zona: persona.zona, arranque: 'deChico', edad: EDADES.deGrande, estilo: persona.estilo, familia: 'media' };
  const { club } = opciones.zonas.find((z) => z.clave === vida.zona);
  await pintarPersona(document.createElement('canvas'), { aspecto: vida.aspecto, sexo: vida.sexo, ropa: await ropaDe(club) }, { encuadre: 'busto' }).catch(() => {}); // deja sus piezas bajadas y pintadas
  return { opciones, vida };
}

async function preparar({ vidas, datos }) {
  const [armado, libre] = await Promise.all([adelantar({ vidas }), vidas.lugarLibre()]); adelantado = null;
  return { ...armado, paso: datos.paso === '2' ? 2 : 1, hayLugar: libre !== null };
}

async function montar({ opciones, vida, paso, hayLugar }, { vidas, ir, senal }) {
  const $ = (que) => document.querySelector(que);
  const { servicio } = vidas; const main = $('main'); let grupo = 'pelo'; let creando = false;

  const club = () => opciones.zonas.find((z) => z.clave === vida.zona).club;
  const edad = () => (vida.arranque === 'deGrande' ? vida.edad : EDADES[vida.arranque]);
  const quien = async () => ({ aspecto: vida.aspecto, sexo: vida.sexo, ropa: await ropaDe(club()) });

  async function dibujar() {
    document.body.dataset.paso = paso;
    main.innerHTML = `<h1>${paso === 1 ? '¿Cómo es?' : '¿Quién es?'}</h1><section class="carnet"></section><section class="${paso === 1 ? 'copias' : 'planilla'}"></section>
      <footer><button class="chico" data-a="volver">Volver</button><button class="chico" data-a="azar">Al azar</button><button class="oro" data-a="seguir">${paso === 1 ? 'Seguir' : 'Empezar'}</button></footer>`;
    if (paso === 1) $('.copias').innerHTML = comoEs(opciones);
    await actualizar();
  }

  /** Vuelve a poner el carnet y lo elegido, sin tocar lo que se está escribiendo. */
  async function actualizar({ planilla = true } = {}) {
    const viejo = $('.retrato canvas'); $('.carnet').innerHTML = carnet({ paso, vida, opciones, club: club(), edad: edad() }); if (viejo) $('.retrato canvas').replaceWith(viejo); // el mismo lienzo: no parpadea
    if (paso === 1) marcar($('.copias'), vida.aspecto, grupo); else if (planilla) $('.planilla').innerHTML = quienEs({ vida, opciones, club: club() });
    await retratar();
  }

  async function retratar() {
    const persona = await quien(); const lienzo = $('.retrato canvas'); const encuadre = paso === 1 ? 'busto' : 'cara';
    if (paso === 1) pintarCopias($('.copias'), persona);
    try { await pintarPersona(lienzo, persona, { encuadre }); } catch { await pintarPersona(lienzo, persona, { encuadre, enChico: true }); avisar('No se pudo bajar una de las fotos: se ve en chico.'); }
  }

  async function sortear() {
    const { persona } = await servicio.enviar('sortear');
    if (paso === 1) Object.assign(vida, { sexo: persona.sexo, aspecto: persona.aspecto });
    else { while (true) { const { persona: otra } = await servicio.enviar('sortear'); if (otra.sexo === vida.sexo) { vida.nombre = otra.nombre; break; } } Object.assign(vida, { zona: persona.zona, estilo: persona.estilo, arranque: alAzar(opciones.arranques), familia: alAzar(opciones.familias) }); }
  }

  /** Crea la vida, la guarda en el primer lugar libre de la mesa y entra a su habitación. */
  async function empezar() {
    vida.nombre = vida.nombre.trim().replace(/\s+/g, ' ');
    if (!vida.nombre) { avisar('Falta el nombre.'); $('[name=nombre]').focus(); return; }
    creando = true; document.body.classList.add('ocupado');
    try {
      const lugar = await vidas.lugarLibre(); if (!lugar) { sinLugar(); return; }
      await vidas.empezar(lugar, { ...vida, edad: edad() });
      await ir('habitacion', { vida: lugar }, { reemplaza: true }); // volver atrás no puede crear la misma vida otra vez
    } finally { creando = false; if (!senal.aborted) document.body.classList.remove('ocupado'); }
  }
  function sinLugar() {
    $('#lista').className = '';
    $('#lista').innerHTML = `<h2>No queda lugar en la mesa</h2><p>Ya hay tres vidas guardadas. Para empezar otra, borrá una desde la pantalla principal.</p><button class="oro" data-a="salir">Ir a la pantalla principal</button>`;
    $('#lista').showModal();
  }

  function elegirZona() {
    const lista = $('#lista'); lista.className = 'elegir'; lista.innerHTML = zonas(opciones, vida.zona); lista.showModal();
    lista.querySelector('[aria-current=true]').scrollIntoView({ block: 'center' });
  }

  const ACCIONES = {
    zona: (cual) => { vida.zona = cual; $('#lista').close(); },
    sexo: (cual) => { vida.sexo = cual; }, aspecto: (parte, valor) => { vida.aspecto = { ...vida.aspecto, [parte]: parte === 'anteojos' ? valor === 'true' : valor }; }, grupo: (cual) => { grupo = cual; },
    arranque: (cual) => { vida.arranque = cual; }, estilo: (cual) => { vida.estilo = cual; }, familia: (cual) => { vida.familia = cual; }, edad: (cuanto) => { vida.edad += Number(cuanto); }, azar: sortear,
  };
  async function atender([que, ...datos]) {
    if (creando) return undefined;
    if (que === 'volver') { if (paso === 1) return ir('portada'); paso = 1; return dibujar(); }
    if (que === 'seguir') { if (paso === 2) return empezar(); paso = 2; return dibujar(); }
    if (que === 'zonas') return elegirZona();
    if (que === 'salir') return ir('portada');
    if (que === 'cerrar') return $('#lista').close();
    const conFoco = document.activeElement?.dataset?.a; await ACCIONES[que](...datos); await actualizar(); if (conFoco) document.querySelector(`[data-a="${conFoco}"]`)?.focus({ preventScroll: true }); return undefined;
  }
  addEventListener('click', ({ target }) => { const b = target.closest('[data-a]'); if (b) atender(b.dataset.a.split(':')).catch((e) => avisar(e.message)); }, { signal: senal });
  main.addEventListener('input', ({ target }) => { if (target.name === 'nombre') { vida.nombre = target.value; $('.datos h2').textContent = vida.nombre.trim() || 'Sin nombre'; } });
  main.addEventListener('keydown', ({ key, target }) => { if (key === 'Enter' && target.name === 'nombre') target.blur(); });
  parada.addEventListener('change', () => retratar(), { signal: senal });

  await dibujar(); if (!hayLugar) sinLugar();
}

export const pantalla = {
  hojas: ['crear', 'como-es', 'quien-es', 'zonas'].map((h) => aca(`estilos/${h}.css`)),
  cuerpo: '<div id="mesa"></div><main></main><p id="aviso" role="status"></p><dialog id="lista"></dialog>',
  despues: ['habitacion'],
  adelantar, preparar, montar,
};
