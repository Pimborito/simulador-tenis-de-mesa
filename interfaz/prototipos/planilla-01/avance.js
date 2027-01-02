// Pasar una semana o varias: se juega, se da vuelta la hoja y queda el balance. Al seguir llegan los avisos, cada uno con su papel, y
// después la semana nueva. Con "Hasta que pase algo" pasan de a una hasta que algo frena (ver `saltar.js`).

import { avisoDelMotor } from '../comun/avisos/avisos.js';
import { escudoDe } from '../comun/escudo.js';
import { balanceALaVista } from './balance.js';
import { enLista } from './datos.js';
import { marcarFrenos } from '../comun/frenos/papel.js';
import { DE_ENTRADA, competenciaQueFrena, estresLlegoARojo, papelDelEntrenador, sigueDeLargo } from './saltar.js';

const DE_CADA_SEMANA = ['entrenamientoDeAlumnos', 'torneosDeAlumnos', 'historialEconomia', 'nivelDeVida'];
const MINIMO_POR_SEMANA = 500; // para que cada renglón se llegue a leer
const sinMovimiento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const esperar = (ms) => new Promise((ok) => setTimeout(ok, ms));

/** Los avisos de alumnos llegan sin decir de quién son: se completa con los nombres. */
function conNombres(freno, { fichas }) {
  const nombre = (id) => fichas[id]?.nombre ?? 'Un alumno';
  const { tipo, datos } = freno;
  if (tipo === 'alumnoLesionado') return { ...freno, titulo: `${nombre(datos.alumnoId)} se lesionó`, texto: `${datos.lesion.zona[0].toUpperCase()}${datos.lesion.zona.slice(1)}, ${datos.lesion.gravedad}: ${datos.lesion.semanasRestantes === 1 ? 'una semana' : `unas ${datos.lesion.semanasRestantes} semanas`}. ${freno.texto}` };
  if (tipo === 'alumnoEstresado' && datos.alumnoId) return { ...freno, titulo: `${nombre(datos.alumnoId)} está ${fichas[datos.alumnoId]?.sexo === 'f' ? 'estresada' : 'estresado'}` };
  if (tipo === 'alumnoSeVa') return { ...freno, texto: `${enLista(datos.alumnos.map((a) => nombre(a.id)))} ${datos.alumnos.length > 1 ? 'dejaron' : 'dejó'} de entrenar con vos.` };
  if (tipo === 'pedidoDeAlumno') { const pedidos = datos.pedidos.filter((p) => fichas[p.alumnoId]?.pedido).map((p) => `${nombre(p.alumnoId)} quiere ${fichas[p.alumnoId].pedido.toLowerCase()}`); return pedidos.length ? { ...freno, texto: `${enLista(pedidos)}. Se anota en la planilla.` } : freno; }
  return freno;
}

/** La hoja vieja se levanta hacia el broche y deja ver la nueva. */
function darVuelta(dibujar) {
  const vieja = document.querySelector('.hoja-blanca'); const arriba = vieja.scrollTop; const copia = vieja.cloneNode(true);
  dibujar();
  const nueva = document.querySelector('.hoja-blanca'); nueva.scrollTop = 0;
  if (sinMovimiento()) return;
  copia.classList.add('se-va'); copia.setAttribute('aria-hidden', 'true'); copia.inert = true; nueva.parentElement.append(copia); copia.scrollTop = arriba;
  copia.animate([{ transform: 'perspective(1600px) rotateX(0)', filter: 'brightness(1)' }, { transform: 'perspective(1600px) rotateX(96deg)', filter: 'brightness(.8)' }], { duration: 620, easing: 'cubic-bezier(.5,0,.7,.4)', fill: 'forwards' }).finished.finally(() => copia.remove());
}

/** `alTerminar`: pasaron semanas y no queda nada por contestar. `alRetirarse`: con esa semana terminó la vida, y ya no hay planilla. */
export function crearAvance({ estado, dibujar, decir, releer, enviar, apuntes, apuntar, alTerminar, alRetirarse }) {
  const ver = async (pantalla) => (await enviar('ver', { pantalla })).datos;
  const elegidos = () => ({ ...DE_ENTRADA, ...apuntes().frenosDelEntrenador });
  let freno = null; let antes = null;

  const guardar = (cambio) => { const nuevos = { ...elegidos(), ...cambio }; apuntar({ frenosDelEntrenador: nuevos }); marcarFrenos(document.querySelector('.papel-de-frenos'), nuevos); };
  const sacarPapel = () => { document.querySelector('#papeles')?.remove(); document.querySelector('#escena').inert = false; };
  function ponerPapel(html) {
    sacarPapel();
    document.body.insertAdjacentHTML('beforeend', `<div id="papeles">${html}</div>`);
    const papeles = document.querySelector('#papeles'); document.querySelector('#escena').inert = true;
    if (!sinMovimiento()) papeles.firstElementChild.animate([{ transform: 'translateY(60vh) rotate(9deg)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.3,1)' });
    papeles.querySelector('button')?.focus({ preventScroll: true });
  }
  const terminoLaVida = async () => (await enviar('estado')).estado.etapa === 'retirado';
  /** Se guarda el final y se va a su libro. */
  async function despedir() { sacarPapel(); await alTerminar(); await alRetirarse(); }
  /** El aviso que sigue o, si no queda ninguno, la semana nueva. */
  async function avisar({ contestado = false } = {}) {
    if (freno) {
      const { id, nombre, identidad } = estado.datos.escudo;
      const anio = freno.tipo === 'finDeAnio' ? (await ver('historia')).anios.find((a) => a.anio === freno.datos.anio && a.partidos) ?? null : null;
      return ponerPapel(avisoDelMotor(conNombres(freno, { fichas: { ...antes.fichas, ...estado.datos.fichas } }), { escudo: escudoDe(id, nombre, identidad), anio }));
    }
    if (await terminoLaVida()) return despedir();
    sacarPapel(); if (contestado) { await releer(); await alTerminar(); } dibujar(); document.querySelector('.hoja-blanca').scrollTop = 0;
  }

  const responder = async (clave) => { const r = await enviar('responder', { freno: freno.id, clave }); if (!r.ok) throw new Error(r.motivo); freno = r.estado.freno ?? null; };
  /** Juega una semana y junta lo que dejó. */
  async function jugar() {
    const r = await enviar('continuar');
    if (!r.ok) throw new Error(r.motivo);
    freno = r.estado.freno ?? null;
    if (r.estado.etapa === 'retirado') return { retirado: true, titulos: [] };
    const leidas = await Promise.all(DE_CADA_SEMANA.map(ver));
    return { ...Object.fromEntries(DE_CADA_SEMANA.map((clave, i) => [clave, leidas[i]])), titulos: r.titulos ?? [] };
  }
  async function cerrar(semanas, motivos) {
    const accionesDeLaSemana = semanas.accionesDeLaPrimera;
    if (await terminoLaVida()) return freno ? avisar() : despedir(); // sin balance: ya no hay semana que mostrar
    await releer(); if (!freno) await alTerminar();
    estado.balance = balanceALaVista(antes, estado.datos, semanas, { accionesDeLaSemana, motivos });
    estado.pasando = null; estado.hoja = 'semana'; decir(''); darVuelta(dibujar);
  }

  async function avanzar() {
    antes = estado.datos; decir('Pasando la semana…');
    const semanas = [await jugar()];
    if (!semanas[0].retirado) semanas.accionesDeLaPrimera = await ver('accionesDeLaSemana');
    await cerrar(semanas, []);
  }

  async function hastaQuePaseAlgo() {
    antes = estado.datos; decir('');
    const e = elegidos(); const semanas = []; const motivos = []; const pasan = { semanas: [], maximo: e.maximo };
    let frenar = false; let fecha = antes.fecha; let estres = antes.estres; let sinPlata = false;
    const mostrar = () => {
      estado.pasando = pasan; dibujar(); document.querySelector('#fecha').textContent = fecha;
      const hoja = document.querySelector('.hoja-blanca'); hoja.scrollTop = hoja.scrollHeight;
      document.querySelector('[data-frenar]').onclick = ({ currentTarget }) => { frenar = true; currentTarget.textContent = 'Frenando…'; currentTarget.disabled = true; };
      if (frenar) document.querySelector('[data-frenar]').disabled = true;
    };
    mostrar();
    while (!semanas.length || (!motivos.length && !freno && !frenar && semanas.length < e.maximo)) {
      const desde = performance.now();
      const semana = await jugar();
      if (!semanas.length && !semana.retirado) semanas.accionesDeLaPrimera = await ver('accionesDeLaSemana');
      semanas.push(semana);
      if (semana.retirado) break;
      const nombres = Object.fromEntries(antes.alumnos.map((a) => [a.id, a.nombre]));
      const pasaron = semana.titulos.map((t) => `${nombres[t.alumnoId] ?? 'Un alumno'}: campeón, ${t.texto ?? 'un título'}.`);
      // los avisos apagados se contestan solos y quedan contados; la falta de plata frena la primera vez
      let falta = false;
      while (freno && (sigueDeLargo(freno, e) || (freno.tipo === 'sinPlata' && sinPlata))) { falta ||= freno.tipo === 'sinPlata'; pasaron.push(`${conNombres(freno, antes).titulo}.`); await responder(freno.porDefecto); }
      sinPlata = falta || freno?.tipo === 'sinPlata';
      pasan.semanas.push({ fecha, pasaron });
      const sigue = (await enviar('estado')).estado.fechaEscrita; fecha = sigue ? sigue[0].toUpperCase() + sigue.slice(1) : fecha;
      const ahora = semana.nivelDeVida.estres.valor;
      if (estresLlegoARojo(estres, ahora)) motivos.push('Tu estrés llegó a rojo.');
      estres = ahora;
      const competencia = competenciaQueFrena((await ver('presencia')).competencias, e); if (competencia) motivos.push(competencia);
      mostrar();
      await esperar(Math.max(0, MINIMO_POR_SEMANA - (performance.now() - desde)));
    }
    if (freno) {
      const { titulo } = conNombres(freno, antes);
      motivos.push(`Te frenó un aviso: ${titulo}${/[.!?]$/.test(titulo) ? '' : '.'}`);
    }
    if (frenar) motivos.push('Frenaste vos.');
    else if (!motivos.length) motivos.push(`Llegaste al máximo de ${e.maximo} semanas.`);
    await cerrar(semanas, motivos);
  }

  return {
    avanzar, saltar: hastaQuePaseAlgo,
    frenos() { ponerPapel(papelDelEntrenador(elegidos())); },
    freno(clave) { guardar({ [clave]: !elegidos()[clave] }); },
    maximo(n) { guardar({ maximo: Number(n) }); },
    sacarPapel,
    async seguirSemana() { estado.balance = null; if (!freno) return darVuelta(dibujar); dibujar(); await avisar(); },
    async contestar(clave) { await responder(clave); await avisar({ contestado: true }); },
  };
}
