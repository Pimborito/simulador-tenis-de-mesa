// Pasar la semana: se juega, se da vuelta la hoja y queda el balance. Al seguir llegan los avisos, cada uno con su papel, y después la semana nueva.

import { avisoDelMotor } from '../comun/avisos/avisos.js';
import { escudoDe } from '../comun/escudo.js';
import { balanceALaVista } from './balance.js';

const DEL_BALANCE = ['accionesDeLaSemana', 'entrenamientoDeAlumnos', 'historialEconomia', 'nivelDeVida'];
const enLista = (nombres) => (nombres.length > 1 ? `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)}` : nombres[0]);
const sinMovimiento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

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

export function crearAvance({ estado, dibujar, decir, releer, enviar }) {
  const ver = async (pantalla) => (await enviar('ver', { pantalla })).datos;
  let freno = null; let antes = null;

  const sacarPapel = () => { document.querySelector('#papeles')?.remove(); document.querySelector('#escena').inert = false; };
  function ponerPapel(html) {
    sacarPapel();
    document.body.insertAdjacentHTML('beforeend', `<div id="papeles">${html}</div>`);
    const papeles = document.querySelector('#papeles'); document.querySelector('#escena').inert = true;
    if (!sinMovimiento()) papeles.firstElementChild.animate([{ transform: 'translateY(60vh) rotate(9deg)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.3,1)' });
    papeles.querySelector('button')?.focus({ preventScroll: true });
  }
  /** El aviso que sigue o, si no queda ninguno, la semana nueva. */
  async function avisar({ contestado = false } = {}) {
    if (freno) {
      const { id, nombre, identidad } = estado.datos.escudo;
      const anio = freno.tipo === 'finDeAnio' ? (await ver('historia')).anios.find((a) => a.anio === freno.datos.anio && a.partidos) ?? null : null;
      return ponerPapel(avisoDelMotor(conNombres(freno, { fichas: { ...antes.fichas, ...estado.datos.fichas } }), { escudo: escudoDe(id, nombre, identidad), anio }));
    }
    sacarPapel(); if (contestado) await releer(); dibujar(); document.querySelector('.hoja-blanca').scrollTop = 0;
  }

  return {
    async avanzar() {
      antes = estado.datos; decir('Pasando la semana…');
      const r = await enviar('continuar');
      if (!r.ok) return decir(r.motivo, true);
      freno = r.estado.freno ?? null;
      const leidas = await Promise.all(DEL_BALANCE.map(ver));
      await releer();
      estado.balance = balanceALaVista(antes, estado.datos, { ...Object.fromEntries(DEL_BALANCE.map((clave, i) => [clave, leidas[i]])), titulos: r.titulos ?? [] });
      estado.hoja = 'semana'; decir(''); darVuelta(dibujar);
    },
    async seguirSemana() { estado.balance = null; const pendiente = Boolean(freno); if (!pendiente) return darVuelta(dibujar); dibujar(); await avisar(); },
    async contestar(clave) {
      const r = await enviar('responder', { freno: freno.id, clave });
      if (!r.ok) return decir(r.motivo, true);
      freno = r.estado.freno ?? null; await avisar({ contestado: true });
    },
  };
}
