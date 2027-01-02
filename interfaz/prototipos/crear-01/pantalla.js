// Crear al jugador: primero cómo es y después quién es. Lo que se elige sale de `estado.opciones` del motor, y la familia que toca y los clubes, de `proximaVida`; con `paso: 2` abre en la planilla.
// Con `renacer` (el lugar de una vida terminada) y `modo` (`nuevo` o `heredero`) arma la vida que sigue en ese mismo mundo (ver `heredado.js`).
import { cartelito } from '../comun/objetos/cartelito.js';
import { avisar } from '../comun/pantalla/avisar.js';
import { bajarFotos } from '../comun/pantalla/fotos.js';
import { archivos, pintarPersona, preparar as prepararPiezas, ropaDe } from '../comun/persona/persona.js';
import { carnet } from './vistas/carnet.js';
import { clubes } from './vistas/clubes.js';
import { comoEs, marcar, pintarCopias } from './vistas/comoEs.js';
import { EDADES, edadDe, esDeAyudante, quienEs, rangosDeEdad } from './vistas/quienEs.js';
import { loHeredado } from './heredado.js';

const aca = (ruta) => new URL(ruta, import.meta.url);
const parada = matchMedia('(max-aspect-ratio: 1/1)');
const alAzar = (lista) => lista[Math.floor(Math.random() * lista.length)];
/** Lo que el motor necesita saber de la vida que se está armando: el pasado, solo si empieza de ayudante. */
const paraElMotor = ({ edades, pasado, ...vida }, opciones) => ({ ...vida, edad: edadDe({ ...vida, edades }), ...(esDeAyudante(vida, opciones) && { pasado }) });
/** La familia que le toca a la próxima vida y las zonas con sus clubes. La plata que queda en cada uno depende de la edad con que empieza. */
const proximaVida = ({ servicio }, vida, opciones) => { const { arranque, edad, pasado, modo } = paraElMotor(vida, opciones); return servicio.enviar('proximaVida', { arranque, edad, pasado, ...(modo && { modo }) }); };
/** Un club cualquiera de la zona `cual` o, sin zona, de cualquiera. La del heredero viene como la del mapa, y ahí CABA es una sola: acá se ofrece en partes. */
function clubAlAzar(zonas, cual) {
  const suyas = zonas.filter((z) => z.clave === cual || (cual === 'caba' && z.clave.startsWith('caba'))); const zona = alAzar(suyas.length ? suyas : zonas); return { zona: zona.clave, clubId: alAzar(zona.clubes).id };
}

let adelantado = null; // a quién se muestra al entrar: se arma antes, desde la pantalla principal, y se usa una sola vez
function adelantar({ vidas }) {
  adelantado ??= armar(vidas); adelantado.catch(() => { adelantado = null; }); return adelantado;
}
/** `sigue`: `{ modo, anterior }`, cuando se arma la vida que sigue a una terminada (esa tiene que estar abierta). */
async function armar(vidas, sigue = null) {
  const [{ persona, opciones }] = await Promise.all([vidas.servicio.enviar('sortear'), prepararPiezas(), bajarFotos([aca(`imagenes/fondo-${parada.matches ? 'celular' : 'pc'}.webp`)])]);
  const vida = { sexo: persona.sexo, aspecto: persona.aspecto, nombre: '', arranque: 'deChico', edades: { deGrande: EDADES.deGrande, [opciones.deAyudante.arranque]: opciones.deAyudante.edad.min }, pasado: opciones.deAyudante.pasados[0].clave, estilo: persona.estilo };
  const heredado = loHeredado(sigue); Object.assign(vida, sigue && { modo: sigue.modo }, heredado.alEmpezar(persona));
  const proxima = await proximaVida(vidas, vida, opciones); Object.assign(vida, clubAlAzar(proxima.zonas, heredado.zona));
  const club = proxima.zonas.find((z) => z.clave === vida.zona).clubes.find((c) => c.id === vida.clubId);
  const quien = { aspecto: vida.aspecto, sexo: vida.sexo, ropa: await ropaDe(club) }; const copias = document.createElement('div'); copias.innerHTML = comoEs(opciones);
  await Promise.all([pintarPersona(document.createElement('canvas'), quien, { encuadre: 'busto' }), pintarCopias(copias, quien, parada.matches ? 'pelo' : undefined)]).catch(() => {}); // deja las piezas pintadas
  return { opciones, vida, proxima, heredado };
}

/** Inventar a alguien le lleva un rato al motor: siempre hay uno ya inventado, y el que sigue se pide con la pantalla quieta. */
function sorteador(servicio, senal, pintarAntes) {
  const listas = new Map(); const inventar = (sexo) => servicio.enviar('sortear', { sexo }).then(({ persona }) => { pintarAntes(persona); return persona; });
  const adelantarse = (sexo) => setTimeout(() => { if (senal.aborted || listas.has(sexo)) return; const p = inventar(sexo); listas.set(sexo, p); p.catch(() => listas.delete(sexo)); }, 700);
  return { adelantarse, otra(sexo) { const lista = listas.get(sexo) ?? inventar(sexo); listas.delete(sexo); adelantarse(sexo); return lista; } };
}

/** La vida que sigue usa el lugar de la terminada y sale del mundo que dejó: no sirve la que se fue adelantando. */
async function prepararLaQueSigue(vidas, { renacer, modo }) {
  const lugar = Number(renacer); await vidas.abrir(lugar); const { estado: { etapa, persona } } = await vidas.servicio.enviar('estado');
  if (etapa !== 'retirado') throw new Error('Esa vida todavía no terminó.');
  return { ...(await armar(vidas, { modo, anterior: persona })), renace: lugar, hayLugar: true };
}
async function preparar({ vidas, datos }) {
  const paso = datos.paso === '2' ? 2 : 1;
  if (datos.renacer) return { ...(await prepararLaQueSigue(vidas, datos)), paso };
  const [armado, libre] = await Promise.all([adelantar({ vidas }), vidas.lugarLibre()]); adelantado = null;
  return { ...armado, paso, hayLugar: libre !== null };
}

async function montar({ opciones, vida, proxima, heredado, paso, hayLugar, renace = null }, { vidas, ir, senal }) {
  const $ = (que) => document.querySelector(que);
  const { servicio } = vidas; const aparte = document.createElement('canvas'); const personas = sorteador(servicio, senal, async (persona) => { if (paso === 1) pintarPersona(aparte, { ...persona, ropa: await ropaDe(club()) }).catch(() => {}); }); const main = $('main'); let grupo = 'pelo'; let creando = false;

  const zona = () => proxima.zonas.find((z) => z.clave === vida.zona); const club = () => zona().clubes.find((c) => c.id === vida.clubId);
  const revisarLaPlata = async () => { proxima = await proximaVida(vidas, vida, opciones); };
  const quien = async () => ({ aspecto: vida.aspecto, sexo: vida.sexo, ropa: await ropaDe(club()), edad: paso === 1 ? undefined : edadDe(vida) }); // cómo es se elige sobre la figura joven; después, el retrato va con la edad con que empieza

  const elQueSeVe = () => (parada.matches ? grupo : undefined); // en PC se ven todos los grupos
  /** Cambia de paso. El retrato y las copias se pintan antes, con lo anterior todavía a la vista. */
  async function dibujar() {
    const persona = await quien(); const retrato = document.createElement('canvas'); const copias = Object.assign(document.createElement('section'), { className: 'copias', innerHTML: paso === 1 ? comoEs(opciones) : '' });
    await Promise.all([pintarPersona(retrato, persona, { encuadre: paso === 1 ? 'busto' : 'cara' }), paso === 1 && pintarCopias(copias, persona, elQueSeVe())]).catch(() => {}); // si algo no se pudo bajar, lo dice `retratar`
    document.body.dataset.paso = paso;
    main.innerHTML = `<h1>${paso === 1 ? '¿Cómo es?' : '¿Quién es?'}</h1><section class="carnet"></section><section class="${paso === 1 ? 'copias' : 'planilla'}"></section>
      <footer>${cartelito({ dibujo: 'atras', texto: 'Volver', accion: 'volver' })}${cartelito({ dibujo: 'dado', texto: 'Al azar', accion: 'azar' })}<button class="oro" data-a="seguir">${paso === 1 ? 'Seguir' : 'Empezar'}</button></footer>`;
    if (paso === 1) { $('.copias').replaceWith(copias); marcar(copias, vida.aspecto, grupo); } personas.adelantarse(paso === 1 ? undefined : vida.sexo);
    await actualizar({ retrato });
  }

  /** Vuelve a poner el carnet y lo elegido, sin tocar lo que se está escribiendo. */
  async function actualizar({ retrato = $('.retrato canvas') } = {}) {
    $('.carnet').innerHTML = carnet({ paso, vida, opciones, zona: zona(), club: club(), edad: edadDe(vida) }); $('.retrato canvas').replaceWith(retrato); // el mismo lienzo: no parpadea
    if (paso === 2) $('.planilla').innerHTML = quienEs({ vida, opciones, familia: proxima.familia, arranca: proxima, zona: zona(), club: club() });
    await retratar();
  }

  async function retratar() {
    const persona = await quien(); const lienzo = $('.retrato canvas'); const encuadre = paso === 1 ? 'busto' : 'cara';
    const grande = pintarPersona(lienzo, persona, { encuadre }); grande.catch(() => {}); // primero el retrato, que es lo que se está mirando
    if (paso === 1) { const cual = grupo; await pintarCopias($('.copias'), persona, elQueSeVe()); if (paso === 1 && cual === grupo) marcar($('.copias'), vida.aspecto, grupo); } // el grupo que se eligió aparece ya pintado
    try { await grande; } catch { await pintarPersona(lienzo, persona, { encuadre, enChico: true }); avisar('No se pudo bajar una de las fotos: se ve en chico.'); }
  }

  async function sortear() {
    if (paso === 1) { const { sexo, aspecto } = await personas.otra(); Object.assign(vida, { sexo, aspecto: heredado.aspecto(aspecto) }); }
    else {
      const persona = await personas.otra(vida.sexo); Object.assign(vida, { nombre: heredado.nombre(persona.nombre), ...clubAlAzar(proxima.zonas, heredado.zona), estilo: persona.estilo });
      // quien eligió empezar de ayudante sigue siéndolo: cambia el pasado que trae
      if (esDeAyudante(vida, opciones)) vida.pasado = alAzar(opciones.deAyudante.pasados).clave; else vida.arranque = alAzar(opciones.arranques).clave;
      await revisarLaPlata();
    }
  }

  /** Crea la vida, la guarda en el primer lugar libre de la mesa y entra a su habitación. */
  async function empezar() {
    vida.nombre = vida.nombre.trim().replace(/\s+/g, ' ');
    if (!vida.nombre) { avisar('Falta el nombre.'); $('[name=nombre]').focus(); return; }
    creando = true; document.body.classList.add('ocupado');
    try {
      const lugar = renace ?? await vidas.lugarLibre(); if (!lugar) { sinLugar(); return; }
      await (renace ? vidas.renacer(lugar, paraElMotor(vida, opciones)) : vidas.empezar(lugar, paraElMotor(vida, opciones)));
      await ir('casa', { vida: lugar, ...(esDeAyudante(vida, opciones) && { porElPasado: 'si' }) }, { reemplaza: true }); // volver atrás no puede crear la misma vida otra vez
    } finally { creando = false; if (!senal.aborted) document.body.classList.remove('ocupado'); }
  }
  function sinLugar() {
    $('#lista').className = '';
    $('#lista').innerHTML = `<h2>No queda lugar en la mesa</h2><p>Ya hay tres vidas guardadas. Para empezar otra, borrá una desde la pantalla principal.</p><button class="oro" data-a="salir">Ir a la pantalla principal</button>`;
    $('#lista').showModal();
  }

  function elegirClub() {
    const lista = $('#lista'); lista.className = 'elegir'; lista.innerHTML = clubes(proxima, vida); lista.showModal();
    lista.querySelector('[aria-current=true]').scrollIntoView({ block: 'center' });
  }

  const ACCIONES = {
    club: (cual, clubId) => { Object.assign(vida, { zona: cual, clubId }); $('#lista').close(); },
    sexo: (cual) => { vida.sexo = cual; }, aspecto: (parte, valor) => { vida.aspecto = { ...vida.aspecto, [parte]: parte === 'anteojos' ? valor === 'true' : valor }; }, grupo: (cual) => { grupo = cual; },
    arranque: (cual) => { vida.arranque = cual; return revisarLaPlata(); }, pasado: (cual) => { vida.pasado = cual; return revisarLaPlata(); },
    edad: (cuanto) => { const { min, max } = rangosDeEdad(opciones)[vida.arranque]; vida.edades[vida.arranque] = Math.min(max, Math.max(min, edadDe(vida) + Number(cuanto))); return revisarLaPlata(); }, estilo: (cual) => { vida.estilo = cual; }, azar: sortear,
  };
  async function atender([que, ...datos]) {
    if (creando) return undefined;
    if (que === 'volver') { if (paso === 1) return renace ? ir('casa', { vida: renace }) : ir('portada'); paso = 1; return dibujar(); }
    if (que === 'seguir') { if (paso === 2) return empezar(); paso = 2; return dibujar(); }
    if (que === 'clubes') return elegirClub();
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
  hojas: ['../comun/objetos/base', '../comun/objetos/cartelito', 'estilos/crear', 'estilos/como-es', 'estilos/quien-es', 'estilos/clubes'].map((h) => ({ href: aca(`${h}.css`) })),
  cuerpo: '<div id="mesa"></div><main></main><p id="aviso" role="status"></p><dialog id="lista"></dialog>',
  despues: ['habitacion'], fotos: archivos,
  adelantar, preparar, montar,
};
