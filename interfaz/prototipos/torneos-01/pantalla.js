// La laptop: el escritorio con las cuatro secciones y qué hace cada botón. Los datos están en modelo.js y lo que se ve lo arman las vistas.

import { bajarFotos } from '../comun/pantalla/fotos.js';
import { crearGuardador } from '../comun/pantalla/guardar.js';
import { cartelDe } from './carteles.js';
import { destinoDe, maximoDeCategorias, medallaDe, pideCategoria } from './datos.js';
import { imagen, TODAS } from './imagenes.js';
import { copiarEleccion, empezar, hayCambios, leerJugados, leerTodo, masJugados, s, torneoElegido } from './modelo.js';
import { conectar, enviar } from './servicio.js';
import { vistaDeLaSemana } from './vistas/semana.js';
import { vistaDeAfuera } from './vistas/afuera.js';
import { vistaDeMiPlan } from './vistas/plan.js';
import { vistaDeMisTorneos } from './vistas/jugados.js';

const aca = (ruta) => new URL(ruta, import.meta.url);
const PESTANAS = { semana: ['Esta semana', 'semana'], afuera: ['De afuera', 'afuera'], juego: ['Mi plan', 'plan'], jugados: ['Mis torneos', 'medallas'] };
const VISTAS = { semana: vistaDeLaSemana, afuera: vistaDeAfuera, juego: vistaDeMiPlan, jugados: vistaDeMisTorneos };
/** Las fotos de cada sección: se abren antes de mostrarla. */
const FOTOS = {
  semana: () => s.torneos.map((t) => cartelDe(t).imagen), afuera: () => s.afuera.torneos.map((t) => imagen(`destino-${destinoDe(t)}`)), juego: () => TODAS.filter((f) => f.includes('/jugada-')),
  jugados: () => [...s.conMedalla.map((t) => imagen(`medalla-${medallaDe(t)}`)), ...[...s.jugados.torneos, ...s.conMedalla].map((t) => cartelDe(t).imagen)],
};

const adelantar = () => bajarFotos([...Object.values(PESTANAS).map(([, icono]) => imagen(`icono-${icono}`))]);

async function preparar({ vidas, datos: { vida } }) {
  await Promise.all([vidas.abrir(Number(vida)), adelantar()]); conectar(vidas.servicio);
  empezar(); await leerTodo(); await bajarFotos(FOTOS.semana());
  return { vida: Number(vida) };
}

/** @returns {{ alVolver: () => boolean }} si el botón de volver del celular se resuelve acá adentro */
function montar({ vida }, { vidas, volver, senal }) {
  const $ = (que) => document.querySelector(que); const pagina = $('#pagina'); const aviso = $('#aviso');
  const corridas = { lista: 0, detalle: 0 }; // hasta dónde se corrió cada parte, para no perderlo al volver a dibujar
  let ocupado = false; let reloj; const guardado = crearGuardador(vidas, vida, (texto) => decir(texto, true));

  /** @param {{ arriba?: boolean }} como `arriba` vuelve al principio la lista y el detalle */
  function dibujar({ arriba = false } = {}) {
    for (const parte of Object.keys(corridas)) corridas[parte] = arriba ? 0 : pagina.querySelector(`.${parte}`)?.scrollTop ?? corridas[parte];
    $('#club').innerHTML = s.escudo; $('#fecha').textContent = s.fecha; $('#saldo').textContent = s.saldoTexto;
    pagina.innerHTML = VISTAS[s.pestana]({ ...s, elegido: s.elegido[s.pestana], cambio: s.pestana === 'semana' && hayCambios() });
    s.recien = false; $('#pantalla').dataset.seccion = s.pestana;
    for (const parte of Object.keys(corridas)) { const e = pagina.querySelector(`.${parte}`); if (e) e.scrollTop = corridas[parte]; }
    for (const b of document.querySelectorAll('[role=tab]')) b.setAttribute('aria-selected', b.dataset.a === `pestana:${s.pestana}`);
  }
  function decir(texto, error = false) { clearTimeout(reloj); aviso.textContent = texto; aviso.classList.toggle('error', error); if (texto) reloj = setTimeout(() => decir(''), 4500); }
  /** Después de cambiar algo en la partida: se guarda y se vuelve a leer. */
  async function cambio() { guardado.pedir(); await leerTodo(); }
  function alaLista() { s.enDetalle = false; dibujar(); }

  async function anotar(anotado) {
    const t = torneoElegido();
    const { categorias, dobles } = s.borrador;
    if (anotado && pideCategoria(t) && !categorias.length) { decir('Elegí al menos una categoría.', true); return; }
    await enviar('inscribir', anotado ? { clave: t.clave, categorias, ...(t.dobles?.disponible ? { dobles } : {}) } : { clave: t.clave, anotado: false });
    s.elegido.semana = t.clave;
    await cambio();
    const recien = anotado && !t.inscripto;
    s.recien = recien;
    dibujar();
    if (recien) pagina.querySelector('.sello').scrollIntoView({ block: 'center' });
    else decir(anotado ? 'Cambios guardados.' : 'Te borraste del torneo.');
  }

  const ACCIONES = {
    async pestana(cual) { decir(''); await bajarFotos(FOTOS[cual]()); Object.assign(s, { pestana: cual, enDetalle: false }); dibujar({ arriba: true }); },
    elegir(cual) { s.elegido[s.pestana] = cual; s.enDetalle = true; if (s.pestana === 'semana') copiarEleccion(); dibujar(); pagina.querySelector('.detalle').scrollTop = 0; },
    volver: alaLista,
    anotar: () => anotar(true),
    borrar: () => anotar(false),
    async pedirDobles(si) { await enviar('pedirDobles', { pedir: si === 'si' }); await cambio(); dibujar(); decir(si === 'si' ? 'Se lo pediste al capitán.' : 'Dejaste de pedirlo.'); },
    async afuera(si) {
      const id = s.elegido.afuera ?? s.afuera.torneos[0].id;
      await enviar('anotarseAfuera', { id, anotado: si === 'si' });
      s.elegido.afuera = id; await cambio(); s.recien = si === 'si'; dibujar(); decir(si === 'si' ? 'El viaje se paga solo si entrás.' : 'Te borraste del torneo.');
    },
    async plan(cual) { const { elegido } = s.plan; await enviar('elegirPlanTactico', { plan: cual === elegido ? null : cual }); await cambio(); dibujar(); },
    async invitar(id) { const { respuesta } = await enviar('invitarPareja', { id }); await cambio(); dibujar(); decir(respuesta.texto, !respuesta.acepto); },
    async cortar() { await enviar('cortarPareja'); await cambio(); dibujar(); decir('Terminaste la pareja.'); },
    masCandidatos() { s.candidatosALaVista = Infinity; dibujar(); },
    async tipo(cual) { await leerJugados(cual); await bajarFotos(FOTOS.jugados()); dibujar(); },
    async masTorneos() { await masJugados(); await bajarFotos(FOTOS.jugados()); dibujar(); },
    async salir() { await guardado.listo; await volver('habitacion', { vida }); },
  };

  /** Una cosa por vez: mientras la API contesta, los demás toques no hacen nada. */
  addEventListener('click', async ({ target }) => {
    const [accion, ...resto] = target.closest('[data-a]')?.dataset.a.split(':') ?? []; if (!ACCIONES[accion] || ocupado) return;
    ocupado = true; document.body.classList.add('ocupado');
    try { await ACCIONES[accion](resto.join(':')); } catch (error) { decir(error.message, true); } finally { ocupado = false; document.body.classList.remove('ocupado'); }
  }, { signal: senal });

  pagina.addEventListener('change', ({ target }) => {
    if (!s.borrador) return;
    if (target.name === 'dobles') s.borrador.dobles = target.checked;
    if (target.name === 'categoria') {
      const maximo = maximoDeCategorias(torneoElegido());
      if (target.checked && s.borrador.categorias.length >= maximo) { target.checked = false; decir(`Podés elegir hasta ${maximo}.`, true); return; }
      s.borrador.categorias = target.checked ? [...s.borrador.categorias, target.value] : s.borrador.categorias.filter((c) => c !== target.value);
    }
    dibujar();
  });

  dibujar({ arriba: true });
  return { alVolver() { if (!s.enDetalle) return false; alaLista(); return true; } };
}

export const pantalla = {
  letras: [aca('estilos/letras.css')],
  hojas: ['laptop', 'escritorio', 'afiches', 'pasajes', 'pizarra', 'medallas'].map((h) => ({ href: aca(`estilos/${h}.css`) })),
  cuerpo: `<div id="laptop" aria-hidden="true"></div>
    <main id="pantalla"><header><span id="club"></span><h1>Torneos</h1><p><span id="fecha"></span><b id="saldo"></b></p></header>
      <nav role="tablist">${Object.entries(PESTANAS).map(([clave, [nombre, icono]]) => `<button role="tab" data-a="pestana:${clave}"><img src="${imagen(`icono-${icono}`)}" alt="">${nombre}</button>`).join('')}</nav>
      <section id="pagina"></section><p id="aviso" role="status"></p></main>
    <footer><button class="chico" data-a="salir">Volver a la habitación</button></footer>`,
  despues: ['habitacion', 'cuaderno'], fotos: () => TODAS,
  adelantar, preparar, montar,
};
