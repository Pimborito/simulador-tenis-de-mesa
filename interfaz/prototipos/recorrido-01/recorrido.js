// La coreografía: qué pasa en el cuaderno, en qué orden y cuánto dura. No sabe de la API: recibe la semana ya jugada.

import { enNumeros } from './datos.js';
import { correcciones, hojaDeLaSemana, dia as contenidoDelDia, sello } from './vistas/semana.js';
import { cierre, cuantoSubio, hojaDelBalance, barra } from './vistas/balance.js';
import { foto, nota, papelito } from './vistas/pegados.js';
import { planilla } from '../comun/avisos/planilla.js';
import { limpio } from '../cuaderno-01/dibujos.js';

const DURA = { dia: 300, sesion: 380, barra: 850, numero: 750, foto: 950, partido: 330, planilla: 900, cierre: 350, semanaRapida: 420, vuelo: 420 };
const $ = (s) => document.querySelector(s);

/** @param {ReturnType<import('./ritmo.js').crearRitmo>} ritmo */
export function crearRecorrido(ritmo) {
  const [hojaSemana, hojaBalance, mesa] = [$('#semana'), $('#balance'), $('#sobre-la-mesa')];
  const animar = (pieza, cuadros, ms, mas = {}) => (ritmo.instantaneo ? null : pieza.animate(cuadros, { duration: ritmo.dura(ms), easing: 'cubic-bezier(.2,.8,.3,1)', ...mas }));

  /**
   * Lleva la barra de un atributo hasta un valor. Si pasa de número, primero se llena y después vuelve a empezar.
   * `ajena`: lo que se mueve por fuera del entrenamiento va en otro color, a continuación de lo ganado.
   */
  async function llenar(clave, valor, valores, { ajena = false } = {}) {
    const fila = hojaBalance.querySelector(`[data-clave="${clave}"]`);
    if (!fila) return;
    const [previa, nueva, numero] = ['.previa', ajena ? '.ajena' : '.nueva', '.numero'].map((c) => fila.querySelector(c));
    const hoy = enNumeros(valores.get(clave)); const va = enNumeros(valor);
    valores.set(clave, valor);
    const largo = (pieza, desde, hasta) => { Object.assign(pieza.style, { left: `${desde * 100}%`, width: `${Math.max(0, hasta - desde) * 100}%` }); };
    const inicio = ajena ? hoy.progreso : parseFloat(previa.style.width) / 100;
    fila.style.setProperty('--dura', `${ritmo.dura(DURA.barra)}ms`);
    if (va.numero > hoy.numero) {
      largo(nueva, inicio, 1);
      await ritmo.esperar(DURA.barra);
      fila.style.setProperty('--dura', '0ms');
      previa.style.width = '0%'; for (const i of fila.querySelectorAll('.nueva, .ajena')) largo(i, 0, 0); numero.textContent = va.numero;
      fila.classList.add('paso-de-numero');
      nueva.getBoundingClientRect(); // que el salto a cero se dibuje antes de volver a llenar
      fila.style.setProperty('--dura', `${ritmo.dura(DURA.barra / 2)}ms`);
      largo(nueva, 0, va.progreso);
      await ritmo.esperar(DURA.numero);
    } else if (va.numero < hoy.numero || va.progreso < inicio) { // bajó
      previa.style.width = `${va.progreso * 100}%`; for (const i of fila.querySelectorAll('.nueva, .ajena')) largo(i, va.progreso, va.progreso); numero.textContent = va.numero;
    } else largo(nueva, inicio, va.progreso);
  }

  /** Una pieza entra en grande, se mira y después se pega en su lugar de la hoja. */
  async function pegar(html, mirar) {
    const lugar = hojaSemana.querySelector('.pegados');
    lugar.insertAdjacentHTML('beforeend', html);
    const pieza = lugar.lastElementChild;
    if (ritmo.instantaneo) return;
    const caja = pieza.getBoundingClientRect(); const agranda = Math.min(innerWidth * (innerWidth > innerHeight ? 0.24 : 0.62), 420) / caja.width;
    const mira = hojaSemana.getBoundingClientRect(); const enPc = innerWidth > innerHeight; // en la PC no tapa las barras
    const lejos = `translate(${(enPc ? mira.x + mira.width / 2 : innerWidth / 2) - caja.x - caja.width / 2}px, ${innerHeight * 0.44 - caja.y - caja.height / 2}px) scale(${agranda})`;
    pieza.classList.add('volando');
    animar(pieza, [{ transform: `${lejos} rotate(-6deg)`, opacity: 0 }, { transform: `${lejos} rotate(2deg)`, opacity: 1 }], 260, { fill: 'forwards' });
    await ritmo.esperar(260 + mirar);
    for (const a of pieza.getAnimations()) a.cancel();
    animar(pieza, [{ transform: lejos }, { transform: 'none' }], DURA.vuelo);
    await ritmo.esperar(DURA.vuelo);
    pieza.classList.remove('volando');
  }

  /** La planilla del torneo en grande, con los partidos que se van anotando, y después enganchada a la hoja. */
  async function torneo(t, i) {
    if (!ritmo.instantaneo) {
      mesa.innerHTML = planilla(t); mesa.hidden = false;
      const hoja = mesa.firstElementChild; hoja.classList.add('anotando');
      animar(hoja, [{ transform: 'translateY(40px) rotate(-3deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], 260);
      await ritmo.esperar(420);
      for (const fila of hoja.querySelectorAll('li')) { fila.classList.add('anotado'); await ritmo.esperar(DURA.partido); }
      hoja.classList.add('cerrada');
      await ritmo.esperar(DURA.planilla);
      mesa.hidden = true; mesa.innerHTML = '';
    }
    hojaSemana.querySelector('.pegados').insertAdjacentHTML('beforeend', papelito(t, i));
    animar(hojaSemana.querySelector('.pegados').lastElementChild, [{ transform: 'scale(1.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], 260);
  }

  async function sesion(s, fila, valores) {
    fila.querySelector('.sellos').insertAdjacentHTML('beforeend', sello(s));
    animar(fila.querySelector('.sellos').lastElementChild, [{ transform: 'scale(2.4) rotate(-14deg)', opacity: 0 }, { transform: 'rotate(-5deg)', opacity: 1 }], 240, { easing: 'cubic-bezier(.3,1.6,.6,1)' });
    await ritmo.esperar(DURA.sesion);
    await Promise.all(s.ganancias.map((g) => { hojaBalance.querySelector(`[data-clave="${g.atributo}"]`)?.classList.add('entrenando'); return llenar(g.atributo, valores.get(g.atributo) + g.valor, valores); }));
    await ritmo.esperar(DURA.barra);
    for (const b of hojaBalance.querySelectorAll('.entrenando')) b.classList.remove('entrenando');
  }

  /** Cómo queda la hoja de la derecha al terminar. */
  async function cerrar(semana, valores) {
    for (const a of semana.entrenados) {
      await llenar(a.clave, a.antes + a.ganado, valores);
      await llenar(a.clave, a.despues, valores, { ajena: true });
      const cuanto = hojaBalance.querySelector(`[data-clave="${a.clave}"] .cuanto`);
      if (!a.limite) cuanto.textContent = cuantoSubio(a);
    }
    const lugar = hojaBalance.querySelector('.cierre');
    lugar.innerHTML = cierre(semana);
    hojaBalance.scrollTo({ top: hojaBalance.scrollHeight, behavior: ritmo.instantaneo ? 'auto' : 'smooth' }); // con el celular acostado, el balance queda más abajo
    for (const parte of lugar.children) { animar(parte, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], 240); await ritmo.esperar(DURA.cierre); }
  }

  const prepararHojas = (semana, titulo, escudo) => { hojaSemana.innerHTML = hojaDeLaSemana({ titulo, dias: semana.dias, escudo }); hojaBalance.innerHTML = hojaDelBalance(semana); return new Map(semana.entrenados.map((a) => [a.clave, a.antes])); };

  return {
    /** La semana día por día. `antesPasaron`: cuántas semanas tranquilas se saltearon para llegar acá. */
    async mostrar(semana, { escudo, antesPasaron = 0 }) {
      const valores = prepararHojas(semana, semana.fecha, escudo);
      if (antesPasaron) hojaSemana.querySelector('h2').insertAdjacentHTML('afterend', `<p class="tranquilas">Antes pasaron ${antesPasaron} ${antesPasaron === 1 ? 'semana tranquila' : 'semanas tranquilas'}</p>`);
      const yaDicho = new Set();
      for (const d of semana.dias) {
        const fila = hojaSemana.querySelector(`[data-dia="${d.dia}"]`);
        fila.classList.add('hoy');
        await ritmo.esperar(DURA.dia);
        for (const s of d.sesiones) await sesion(s, fila, valores);
        for (const m of d.momentos) await pegar(foto(m), DURA.foto);
        for (const t of d.torneos) await torneo(t, semana.torneos.indexOf(t));
        const cambios = correcciones(d).filter((c) => !yaDicho.has(c));
        for (const c of cambios) yaDicho.add(c);
        if (cambios.length) hojaSemana.querySelector('.pegados').insertAdjacentHTML('beforeend', `<p class="correccion">${limpio(cambios.join(' '))}</p>`);
        fila.classList.replace('hoy', 'paso');
      }
      await cerrar(semana, valores);
    },

    /** Una semana tranquila de las que se saltean: los días pasan juntos y las barras siguen desde donde estaban. */
    async mostrarRapido(semana, acumulado, { escudo, cuantas }) {
      const titulo = `${cuantas} ${cuantas === 1 ? 'semana' : 'semanas'}`;
      if (cuantas === 1) acumulado.valores = prepararHojas(semana, titulo, escudo);
      hojaSemana.querySelector('h2').textContent = titulo;
      for (const d of semana.dias) hojaSemana.querySelector(`[data-dia="${d.dia}"]`).innerHTML = contenidoDelDia(d, escudo);
      const filas = hojaSemana.querySelectorAll('.dia'); filas.forEach((f) => { f.className = 'dia'; });
      hojaSemana.getBoundingClientRect();
      filas.forEach((f) => f.classList.add('paso'));
      for (const a of semana.entrenados) {
        if (!acumulado.valores.has(a.clave)) { hojaBalance.querySelector('.barras .nada')?.remove(); hojaBalance.querySelector('.barras').insertAdjacentHTML('beforeend', barra(a)); acumulado.valores.set(a.clave, a.antes); }
        llenar(a.clave, a.despues, acumulado.valores);
      }
      await ritmo.esperar(DURA.semanaRapida);
    },

    /** El balance de todas las semanas que se saltearon juntas y por qué se paró. */
    async terminarRapido(total, acumulado, motivo) { hojaSemana.querySelector('.pegados').innerHTML = nota(motivo); await cerrar(total, acumulado.valores); },
  };
}
