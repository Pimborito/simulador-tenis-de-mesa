// Avanzar la semana de principio a fin: la hoja gira, pasan los días, gira otra vez con el balance y llegan los avisos.

import { avisoDelMotor } from '../../comun/avisos/avisos.js';
import { planilla } from '../../comun/avisos/planilla.js';
import { enPc } from '../vista.js';
import { anioCerrado, balanceDe, comoEsta, contestar, diasDelPlan, jugarSemana, pasoAlgo, torneoParaAnotarse } from './datos.js';
import { pasarA } from './giro.js';
import { cierre, competencias, dias, fotoGrande, hoy, mejoras } from './paginas.js';
import { crearRecorrido } from './recorrido.js';
import { crearRitmo } from './ritmo.js';

const SEMANAS_SEGUIDAS = 12;
const VER_TODO = '<button class="ver-todo" data-a="verTodo">Ver todo</button>';
const SEGUIR = '<button class="goldbtn seguir" data-a="seguir">Seguir</button>';

/** @param {{ mesa: HTMLElement, papeles: HTMLElement, alTerminar: () => Promise<void> }} op `alTerminar`: con todo contestado, el jugador queda en la semana nueva */
export function crearAvance({ mesa, papeles, alTerminar }) {
  const ritmo = crearRitmo(); const recorrido = crearRecorrido({ mesa, papeles, ritmo, todasLasBarras: () => enPc.matches });
  let semanas = []; let escudo = ''; let freno = null; let corriendo = false; let mirando = false; let motivo = '';

  const hojasDeLaSemana = (titulo, lista, { atributos }) => ({ izquierda: dias({ titulo, dias: lista, escudo }), derecha: hoy({ titulo: 'Empieza la semana', texto: '', atributos: enPc.matches ? atributos : [] }), boton: VER_TODO });
  function hojasDelBalance() { const b = balanceDe(semanas, { motivo }); return { izquierda: mejoras(b), derecha: cierre(b) + competencias(b), boton: SEGUIR }; }

  /** Lo que tienen en común avanzar una semana y varias. `d`: lo que se ve en el cuaderno al tocar el botón. */
  async function andar(d, tarea) {
    semanas = []; motivo = ''; escudo = d.escudo; corriendo = true; ritmo.empezar();
    try {
      const antes = await comoEsta(); const primera = jugarSemana(antes); // el motor juega mientras la hoja gira
      await Promise.all([primera, pasarA(mesa, hojasDeLaSemana(antes.fecha, diasDelPlan(d.plan.dias), antes))]);
      await tarea(await primera);
    } finally { corriendo = false; }
    await pasarA(mesa, hojasDelBalance()); freno = semanas.at(-1).freno;
  }
  async function contar(semana) { recorrido.escribirDias(semana, escudo); await recorrido.mostrar(semana); }

  async function varias(primera) {
    let semana = primera;
    for (let cuantas = 1; ; cuantas++) {
      semanas.push(semana);
      if (pasoAlgo(semana)) {
        if (cuantas > 1) await pasarA(mesa, hojasDeLaSemana(semana.fecha, semana.dias, semana.antes), { gira: !ritmo.salteado });
        return contar(semana);
      }
      recorrido.escribirDias(semana, escudo); await recorrido.mostrarTranquila(semana, cuantas);
      const torneo = await torneoParaAnotarse();
      if (torneo || cuantas === SEMANAS_SEGUIDAS) { motivo = torneo ? `Te podés anotar: ${torneo}` : ''; return undefined; }
      semana = await jugarSemana(semana.despues);
    }
  }

  function ponerPapel(html) {
    papeles.innerHTML = html; papeles.hidden = false;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) papeles.firstElementChild.animate([{ transform: 'translateY(60vh) rotate(9deg)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.3,1)' });
    papeles.querySelector('button')?.focus({ preventScroll: true });
  }
  function sacarPapel() { papeles.hidden = true; papeles.innerHTML = ''; }

  /** El aviso que sigue o, si no queda ninguno, el final. */
  async function avisar() {
    if (!freno) { sacarPapel(); return alTerminar(); }
    return ponerPapel(avisoDelMotor(freno, { escudo, anio: freno.tipo === 'finDeAnio' ? await anioCerrado(freno.datos.anio) : null }));
  }

  return {
    get corriendo() { return corriendo; },
    avanzar: (d) => andar(d, async (semana) => { semanas.push(semana); await contar(semana); }),
    hastaQuePaseAlgo: (d) => andar(d, varias),
    seguir: avisar,
    async contestar(clave) { freno = await contestar(freno, clave); await avisar(); },
    verTorneo(i) { ponerPapel(`${planilla(semanas.flatMap((s) => s.torneos)[i])}<button class="goldbtn" data-a="sacarPapel">Guardar</button>`); },
    sacarPapel,
    /** Cambió la forma de la pantalla: el balance se vuelve a escribir; si estaba andando, va directo al final. */
    acomodar: () => pasarA(mesa, hojasDelBalance(), { gira: false }),
    /** Un toque con la semana andando: ver todo, frenar en una foto o adelantar lo que se está mostrando. */
    tocar(que, dato) {
      if (mirando) { mirando = false; sacarPapel(); ritmo.seguir(); } else if (que === 'verTodo') ritmo.saltear();
      else if (que === 'foto') { mirando = true; ritmo.pausar(); ponerPapel(fotoGrande(semanas.at(-1).dias[dato].foto)); } else ritmo.adelantar();
    },
  };
}
