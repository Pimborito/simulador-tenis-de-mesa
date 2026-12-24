// La coreografía de la semana: qué pasa en la hoja, en qué orden y cuánto dura. No sabe de la API: recibe la semana ya jugada.

import { planilla } from '../../comun/avisos/planilla.js';
import { barra, cabeza, foto, fotoGrande, franjas } from './paginas.js';

const DURA = { dia: 350, cambio: 1700, sesion: 450, barra: 950, numero: 750, mirarBarras: 800, foto: 1300, vuelo: 420, partido: 330, planilla: 1300, ultimo: 700, semanaTranquila: 650 };
const enTotal = ({ valor, progreso }) => valor + progreso;
const RESORTE = 'cubic-bezier(.2,.8,.3,1)';

/** @param {{ mesa: HTMLElement, papeles: HTMLElement, ritmo: ReturnType<import('./ritmo.js').crearRitmo>, todasLasBarras: () => boolean }} op */
export function crearRecorrido({ mesa, papeles, ritmo, todasLasBarras }) {
  const $ = (que) => mesa.querySelector(que); const fila = (d) => $(`.dia[data-dia="${d.dia}"]`);
  const animar = (pieza, cuadros, ms) => (ritmo.seMueve ? pieza.animate(cuadros, { duration: ms, easing: RESORTE }) : null);
  const decir = (que) => { $('.hoy-pasa > header').innerHTML = cabeza(que); };

  /** Lleva una barra hasta un valor. Si pasa de número, primero se llena y después vuelve a empezar. */
  async function llenar({ atributo, despues }) {
    const f = $(`.barra-de[data-clave="${atributo}"]`); if (!f) return; const [suma, tenia, numero] = ['.suma', '.tenia', 'b'].map((c) => f.querySelector(c));
    const ir = (n, pieza = suma) => { pieza.style.setProperty('--n', `${n * 100}%`); }; const largo = (pieza) => parseFloat(pieza.style.getPropertyValue('--n')); if (enTotal(despues) > Number(numero.textContent) + largo(suma) / 100) f.classList.add('sumo');
    if (despues.valor > Number(numero.textContent)) {
      ir(1); await ritmo.esperar(DURA.barra);
      f.classList.add('quieta', 'paso'); ir(0, tenia); ir(0); numero.textContent = despues.valor; f.getBoundingClientRect(); // que el salto a cero se dibuje antes de volver a llenar
      f.classList.remove('quieta'); ir(despues.progreso); await ritmo.esperar(DURA.numero); return;
    }
    numero.textContent = despues.valor; if (despues.progreso * 100 < largo(tenia)) ir(despues.progreso, tenia); ir(despues.progreso);
    await ritmo.esperar(DURA.barra);
  }

  async function sesion(s, d) {
    decir({ titulo: `${d.nombre} · ${d.franjas.find((f) => f.franja === s.franja)?.cuando ?? ''}`, texto: s.tipoTexto, sello: s.estadoDia });
    animar($('.sello'), [{ transform: 'scale(2.4) rotate(-14deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], 240);
    if (!todasLasBarras()) $('.barras').innerHTML = s.ganancias.map((g) => barra({ clave: g.atributo, nombre: g.nombre, antes: g.antes })).join('') || '<p class="nada">Hoy no salió nada para sumar.</p>';
    for (const g of s.ganancias) $(`.barra-de[data-clave="${g.atributo}"]`)?.classList.add('entrena');
    await ritmo.esperar(DURA.sesion); await Promise.all(s.ganancias.map(llenar)); await ritmo.esperar(DURA.mirarBarras);
    for (const b of mesa.querySelectorAll('.barra-de')) b.classList.remove('entrena', 'paso');
    if (!todasLasBarras()) { const b = $('.barras'); if (ritmo.seMueve) await b.animate([{ opacity: 1 }, { opacity: 0 }], 160).finished; b.innerHTML = ''; }
  }

  /** La foto entra en grande, se mira y se achica hasta su lugar en el día. */
  async function sacarFoto(d, i) {
    const lugar = fila(d).querySelector('.lugar'); lugar.outerHTML = foto(d.foto, i); if (ritmo.salteado) return;
    const chica = fila(d).querySelector('.foto-chica'); chica.style.visibility = 'hidden';
    const caja = document.createElement('div'); caja.innerHTML = fotoGrande(d.foto); const grande = caja.firstElementChild;
    await Promise.all([grande, chica].map((f) => f.querySelector('img').decode().catch(() => {}))); document.body.append(grande); // recién abierta se muestra: nunca el marco vacío
    const hoja = $('.dias').closest('section').getBoundingClientRect(); grande.style.width = `${Math.min(hoja.width * 0.94, 460)}px`;
    const { width, height } = grande.getBoundingClientRect(); Object.assign(grande.style, { left: `${hoja.x + (hoja.width - width) / 2}px`, top: `${hoja.y + (hoja.height - height) * 0.46}px` });
    animar(grande, [{ transform: 'translateY(40px) rotate(-9deg) scale(.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], 280);
    await ritmo.esperar(DURA.foto);
    const [de, a] = [grande.getBoundingClientRect(), chica.getBoundingClientRect()];
    await animar(grande, [{ transform: 'none' }, { transform: `translate(${a.x + a.width / 2 - de.x - de.width / 2}px, ${a.y + a.height / 2 - de.y - de.height / 2}px) scale(${a.width / de.width})` }], DURA.vuelo)?.finished;
    grande.remove(); chica.style.visibility = '';
  }

  /** La planilla del torneo, con los partidos que se van anotando. */
  async function torneo(t) {
    if (ritmo.salteado) return;
    papeles.innerHTML = planilla(t); papeles.hidden = false; const hoja = papeles.firstElementChild; hoja.classList.add('anotando');
    animar(hoja, [{ transform: 'translateY(40px) rotate(-3deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], 260); await ritmo.esperar(420);
    for (const li of hoja.querySelectorAll('li')) { li.classList.add('anotado'); li.scrollIntoView({ block: 'nearest' }); await ritmo.esperar(DURA.partido); }
    hoja.classList.add('cerrada'); await ritmo.esperar(DURA.planilla); papeles.hidden = true; papeles.innerHTML = '';
  }

  return {
    decir,
    /** Pone en la hoja lo que se hizo de verdad, que puede no ser lo planeado. */
    escribirDias({ dias, fecha }, escudo) {
      $('.titulo').textContent = fecha;
      for (const d of dias) { const f = fila(d); f.classList.remove('hoy', 'paso'); f.querySelector('.franjas').innerHTML = franjas(d, escudo); }
    },
    async mostrar({ dias }) {
      for (const [i, d] of dias.entries()) {
        const f = fila(d); f.classList.add('hoy'); decir({ titulo: d.nombre, texto: d.franjas.filter((x) => x.actividad.tipo !== 'libre').map((x) => x.texto).join(' · ') }); await ritmo.esperar(DURA.dia);
        if (d.cambios.length) { decir({ titulo: `${d.nombre} · Cambio de planes`, texto: d.cambios.join(' ') }); await ritmo.esperar(DURA.cambio); }
        for (const s of d.sesiones) await sesion(s, d);
        for (const t of d.torneos) await torneo(t);
        if (d.foto) await sacarFoto(d, i);
        f.classList.replace('hoy', 'paso');
      }
      await ritmo.esperar(DURA.ultimo);
    },
    /** Una semana de las que se saltean: los días pasan juntos. */
    async mostrarTranquila({ dias, antes, despues }, cuantas) {
      const movidos = antes.atributos.map((a, i) => ({ clave: a.clave, nombre: a.nombre, antes: a, atributo: a.clave, despues: despues.atributos[i] })).filter((a) => a.antes.valor !== a.despues.valor || a.antes.progreso !== a.despues.progreso);
      decir({ titulo: cuantas === 1 ? 'Pasó 1 semana' : `Pasaron ${cuantas} semanas`, texto: 'Todo tranquilo.' }); for (const d of dias) fila(d).classList.add('paso');
      if (!todasLasBarras()) $('.barras').innerHTML = movidos.slice(0, 7).map(({ clave, nombre, antes: a }) => barra({ clave, nombre, antes: a })).join('');
      $('.barras').getBoundingClientRect(); await Promise.all(movidos.map(llenar)); await ritmo.esperar(DURA.semanaTranquila); for (const b of mesa.querySelectorAll('.barra-de')) b.classList.remove('paso');
    },
  };
}
