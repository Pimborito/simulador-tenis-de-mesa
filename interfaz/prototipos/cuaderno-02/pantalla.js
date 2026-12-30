// El cuaderno: armar la semana y avanzarla. Acá están los botones y los mensajes; los datos están en modelo.js, lo que se ve en vista.js y el avance en avance/.
import { DESPUES_DEL_RESUMEN } from '../comun/vidas/vidas.js';
import { LAMINAS, limpio } from '../cuaderno-01/dibujos.js';
import { diaDe, franjaDe } from '../cuaderno-01/semana.js';
import { leerSeleccion, ponerAlDia } from '../cuaderno-01/editor.js';
import { DESTINOS } from '../comun/avisos/avisos.js';
import { BOTON_DEL_MENU, HOJAS_DEL_BOTON } from '../comun/menu/boton.js';
import { bajarFotos } from '../comun/pantalla/fotos.js';
import { hayPartido, jugarEnVivo } from '../partido-02/en-vivo.js';
import { crearAvance } from './avance/avance.js';
import { DE_ENTRADA, papelDelJugador } from './avance/frenos.js';
import { marcarFrenos } from '../comun/frenos/papel.js';
import { abrirRecorte, adelantarFotos, archivosDeLasFotos } from './avance/fotos.js';
import { DIBUJOS, folleto } from './campamento.js';
import { aceptarPropuesta, actualizar, datos, editar, elegirHorarioPara, estudiarAca, irDeCampamento, noEstudiarAca, pedirEjercicio, ponerAca, ponerEn, s, sumar, verPropuesta } from './modelo.js';
import { papelDeEjercicios, papelDelProfe, papelDelTurno } from './profe.js';
import { conectar } from './servicio.js';
import { dibujar, enPc, marcar } from './vista.js';

const SEGUNDOS = { corto: 4, conDeshacer: 9 };
const PC = '(min-width: 861px) and (min-height: 540px)'; const CELULAR = `not all and ${PC}`; // el mismo corte de vista.js
const aca = (ruta) => new URL(ruta, import.meta.url);
const HOJAS_DEL_LIBRO = ['hojas', 'hoja-suelta', 'hoja-sombra', 'anillos', 'escudo'].map((n) => aca(`../comun/libro/imagenes/${n}.webp`));
const TITULO = aca('imagenes/mi-semana.webp'); // solo en PC

/** Abre lo que se ve al entrar y, de a poco, las fotos de la semana. */
async function adelantar() { await bajarFotos([...HOJAS_DEL_LIBRO, ...(enPc.matches ? [TITULO] : [])]); adelantarFotos(); }

/** `poner`: la actividad que se vino a poner, cuando otra pantalla manda a elegirle el horario. */
async function preparar({ vidas, datos: { vida, poner } }) {
  const [{ estado }] = await Promise.all([vidas.abrir(Number(vida)), adelantar()]); conectar(vidas.servicio);
  Object.assign(s, { elegida: 1, vista: 'semana', poniendo: null, elegidos: { ...DE_ENTRADA, ...vidas.apuntes(vida).frenos } }); await actualizar(); if (s.plan.catalogo.some((x) => x.tipo === poner)) elegirHorarioPara(poner); return { vida: Number(vida), frenada: hayPartido(estado) ? estado : null };
}

/** @returns {{ alVolver: () => boolean }} si el botón de volver del celular se resuelve acá adentro */
function montar({ vida, frenada }, { vidas, ir, volver, senal }) {
  const $ = (que) => document.querySelector(que); const mesa = $('#mesa'); const aviso = $('#aviso');
  let ocupado = false; let apurado = null; let destino = null; // a dónde se va al terminar los avisos: `[pantalla, datos]`; si no, a la habitación
  let deshacer = null; let reloj; let formulario; let avanzando = false; let yendose = false; // ya tocó Seguir: otro toque no lo hace dos veces
  const alaCasa = () => volver('casa', { vida });
  const { enviar, ver } = vidas.servicio;
  /** Con el partido en pantalla el juego no está ocupado: se puede abrir el menú para guardar, salir o cambiar los ajustes. */
  async function jugar(estado) { document.body.classList.remove('ocupado'); try { return await jugarEnVivo({ enviar, ver, estado, senal, alResponder: () => vidas.cambio() }); } finally { document.body.classList.add('ocupado'); } }
  const partidos = { antes: () => vidas.prepararPartidos(), despues: () => vidas.terminarPartidos(), jugar };
  const avance = crearAvance({ mesa, papeles: $('#papeles'), partidos, async alTerminar() {
    if (yendose) return; yendose = true;
    const { estado } = await vidas.servicio.enviar('estado'); const dejoDeJugar = estado.etapa !== 'jugador';
    // sin club todavía queda algo por contestar, así que no se puede guardar: se guarda al elegir
    if (DESPUES_DEL_RESUMEN.includes(estado.freno?.tipo)) vidas.cambio(); else await vidas.pasoLaSemana().catch((error) => { yendose = false; throw error; });
    avanzando = false;
    if (dejoDeJugar) await ir('resumen', { vida }, { reemplaza: true }); else await (destino ? ir(destino[0], { vida, ...destino[1] }, { reemplaza: true }) : alaCasa());
  } });

  function mostrar({ arriba = true } = {}) {
    const otraVista = mesa.dataset.vista !== s.vista; if (otraVista) decir(null); // el mensaje de la pantalla anterior no tapa la nueva
    if (avanzando) { mesa.innerHTML = ''; avanzando = false; }
    formulario = dibujar(mesa, datos()); if (s.vista === 'actividad') ponerAlDia(formulario, s, s.editando); if (arriba) scrollTo(0, 0);
  }
  function decir(que, { error = false } = {}) {
    clearTimeout(reloj); deshacer = que?.deshacer ?? null; aviso.className = `mensaje ${error ? 'error' : ''}`;
    aviso.innerHTML = que ? `<span>${limpio(que.texto)}</span>${deshacer ? '<button data-a="deshacer">Deshacer</button>' : ''}` : '';
    if (que) reloj = setTimeout(() => decir(null), (deshacer ? SEGUNDOS.conDeshacer : SEGUNDOS.corto) * 1000);
  }
  let terminada = Promise.resolve(); // cuando el avance que está andando llega al balance
  async function andar(como) {
    decir(null); avanzando = true; const d = datos(); vidas.rescatar(); // cerrar el juego en el medio de la semana vuelve acá
    terminada = como(d).catch((error) => { mostrar(); throw error; }); return terminada;
  }
  /** Guarda algo, vuelve a dibujar y dice cómo quedó. */
  async function guardar(que) { const resultado = await que; mostrar(); decir(resultado); vidas.cambio(); }
  function elegirFreno(clave, valor) { s.elegidos = { ...s.elegidos, [clave]: valor }; marcarFrenos($('.papel-de-frenos'), s.elegidos); vidas.apuntar(vida, { frenos: s.elegidos }); }
  async function irA(vista, { alDia = false } = {}) { if (alDia) await actualizar(); s.vista = vista; mostrar(); }

  /** El papel de una actividad aparece con su foto ya abierta. */
  async function mostrarElegida() { if (s.vista === 'actividad') { const { hobby, tipo } = s.plan.catalogo[s.editando]; await abrirRecorte(LAMINAS[hobby ?? tipo]); } mostrar(); }

  const ponerPapel = (html) => { decir(null); avance.ponerPapel(html); }; const PAPEL = '.papel-de-frenos, .papel-suelto'; // los que se cierran tocando afuera
  /** Lo que se hace desde un papel: se guarda y, si hace falta, el papel se va. */
  const desdeUnPapel = (que) => { avance.sacarPapel(); return que(); };

  const ACCIONES = {
    async casilla(c) {
      const n = Number(c); if (s.vista === 'semana' && datos().campamento) return; if (s.poniendo?.tipo === 'estudiar' && s.vista === 'semana') { await guardar(estudiarAca(n)); return; } if (s.poniendo && s.vista === 'semana') { const no = ponerAca(n); if (no) decir({ texto: no }); else await mostrarElegida(); return; }
      if (s.vista === 'semana' && n === s.elegida) { if (editar()) await mostrarElegida(); return; }
      s.elegida = n; if (['catalogo', 'actividad'].includes(s.vista)) { s.vista = 'semana'; mostrar(); } else marcar(mesa, datos());
    },
    async editar() { if (editar()) await mostrarElegida(); }, elegir(i) { if (s.plan.catalogo[i].tipo === 'estudiar') return guardar(estudiarAca(s.elegida)); s.vista = 'actividad'; s.editando = Number(i); return mostrarElegida(); },
    noEstudiar: () => guardar(noEstudiarAca()), catalogo: () => irA('catalogo'), cuaderno: () => irA('semana'), volver: () => irA('semana', { alDia: true }), porQue() { s.porQue = !s.porQue; mostrar({ arriba: false }); }, plan() { avance.sacarPapel(); verPropuesta(); mostrar(); },
    profe: () => ponerPapel(papelDelProfe(datos())), turno: () => { const d = datos(); ponerPapel(papelDelTurno(`${diaDe(d.dias, d.elegida).nombre} · ${franjaDe(d.dias, d.elegida).nombre}`, franjaDe(d.dias, d.elegida))); }, ejercicios: () => ponerPapel(papelDeEjercicios(datos())), pedir: (clave) => desdeUnPapel(() => guardar(pedirEjercicio(clave))),
    poner: (tipo) => desdeUnPapel(() => { elegirHorarioPara(tipo); mostrar(); }), dejarDePoner() { s.poniendo = null; mostrar(); },
    async campamento(tipo) { s.mirando = tipo || null; await Promise.all(Object.values(DIBUJOS).map(abrirRecorte)); ponerPapel(folleto(datos())); }, irDeCampamento: () => desdeUnPapel(() => guardar(irDeCampamento(s.mirando))), noIrDeCampamento: () => guardar(irDeCampamento(null)),
    verLoQueViene: () => ir('laptop', { vida }),
    aceptar: () => guardar(aceptarPropuesta()), liberar: () => guardar(ponerEn([s.elegida], { tipo: 'libre' })), deshacer: () => deshacer && guardar(deshacer()),
    guardar() { const { actividad, casillas } = leerSeleccion(formulario, s.plan, s.elegida, s.editando); return guardar(ponerEn(casillas, actividad)); },
    avanzar: () => andar(avance.avanzar), saltar: () => andar(avance.hastaQuePaseAlgo), seguir: () => avance.seguir(), noIrAConcentrarse: () => avance.noIrAConcentrarse(), verTorneos() { destino = ['laptop']; return avance.seguir(); }, irDesde(cual) { const [tipo, clave] = cual.split(':'); destino = DESTINOS[tipo].a; return avance.contestar(clave); }, contestar: (clave) => avance.contestar(clave), torneo: (i) => avance.verTorneo(i), sacarPapel: () => avance.sacarPapel(),
    frenos: () => avance.ponerPapel(papelDelJugador(s.elegidos)), freno: (clave) => elegirFreno(clave, !s.elegidos[clave]), maximo: (n) => elegirFreno('maximo', Number(n)),
    salir: alaCasa,
  };
  addEventListener('click', async ({ target }) => {
    const b = target.closest('[data-a]'); const [que, ...resto] = b?.dataset.a.split(':') ?? []; const dato = resto.join(':');
    if (avance.corriendo) { avance.tocar(que, dato); return; }
    if (target.matches('#papeles') && target.querySelector(PAPEL)) { avance.sacarPapel(); return; } // tocar afuera también lo cierra
    if (ocupado) { if (que === 'seguir' || que === 'verTorneos') apurado ??= que; return; } // lo tocó con la hoja todavía girando: vale apenas termina
    if (!b || !ACCIONES[que]) return;
    ocupado = true; document.body.classList.add('ocupado');
    try { await ACCIONES[que](dato); if (apurado) { const pedido = apurado; apurado = null; await ACCIONES[pedido](); } } catch (error) { apurado = null; decir({ texto: error.message }, { error: true }); } finally { ocupado = false; document.body.classList.remove('ocupado'); }
  }, { signal: senal });
  mesa.addEventListener('change', ({ target }) => {
    if (s.vista === 'actividad') { ponerAlDia(formulario, s, s.editando); return; }
    const { name, value, checked } = target; if (name === 'siempre') s.siempre = checked; if (name === 'sugerencia') sumar(Number(value), checked);
    const hoja = () => mesa.querySelector('.detalle, .hoja-profe'); const altura = hoja()?.scrollTop; mostrar({ arriba: false }); if (hoja()) hoja().scrollTop = altura;
    mesa.querySelector(`[name=${name}]${name === 'sugerencia' ? `[value="${value}"]` : ''}`)?.focus({ preventScroll: true });
  });
  addEventListener('keydown', ({ key }) => { if (key === 'Escape' && $(PAPEL)) avance.sacarPapel(); else if (key === 'Escape' && !document.querySelector('dialog[open]') && !ocupado && !avanzando && s.vista !== 'semana') irA('semana'); }, { signal: senal });
  enPc.addEventListener('change', async () => {
    if (!s.plan) return; const enElAvance = avanzando; if (avance.corriendo) { avance.tocar('verTodo'); await terminada; }
    mesa.innerHTML = ''; mostrar(); if (enElAvance) { avanzando = true; await avance.acomodar(); }
  }, { signal: senal });

  mostrar();
  // Si se salió a mitad de un partido, se sigue desde donde estaba.
  if (frenada) { ocupado = true; document.body.classList.add('ocupado'); andar((d) => avance.retomar(d, frenada)).catch((error) => decir({ texto: error.message }, { error: true })).finally(() => { ocupado = false; document.body.classList.remove('ocupado'); }); }
  return {
    alVolver() {
      if ($(PAPEL)) { avance.sacarPapel(); return true; }
      if (avanzando) { if (!avance.corriendo) decir({ texto: 'Primero terminá de ver la semana.' }); return true; }
      if (s.poniendo) { ACCIONES.dejarDePoner(); return true; }
      if (s.vista !== 'semana') { irA('semana', { alDia: true }); return true; }
      return false;
    },
  };
}

export const pantalla = {
  etapa: 'jugador',
  hojas: [
    { href: aca('../cuaderno-01/estilos/base.css') }, { href: aca('../cuaderno-01/estilos/cuaderno.css') },
    ...['../cuaderno-01/estilos/editor.css', '../cuaderno-01/estilos/nota.css', 'estilos/celular.css'].map((h) => ({ href: aca(h), media: CELULAR })),
    ...['../comun/libro/hoja.css', '../comun/avisos/avisos.css', '../comun/avisos/planilla.css', '../comun/europa/postal.css'].map((h) => ({ href: aca(h) })),
    ...['estilos/libro.css', 'estilos/derecha.css'].map((h) => ({ href: aca(h), media: PC })), { href: aca('../comun/frenos/papel.css') }, { href: aca('estilos/avance.css') }, { href: aca('estilos/papeles.css') }, ...HOJAS_DEL_BOTON.map((href) => ({ href })),
  ],
  cuerpo: `${BOTON_DEL_MENU}<main id="mesa"></main><section id="papeles" hidden></section><div id="aviso" class="mensaje" role="status"></div>`,
  despues: ['habitacion'], fotos: () => [...HOJAS_DEL_LIBRO, TITULO, ...archivosDeLasFotos()],
  adelantar, preparar, montar,
};
