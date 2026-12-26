// Avanzar la semana de principio a fin: la hoja gira, pasan los días, gira otra vez con el balance y llegan los avisos.

import { avisoDelMotor } from '../../comun/avisos/avisos.js';
import { planilla } from '../../comun/avisos/planilla.js';
import { bajarFotos } from '../../comun/pantalla/fotos.js';
import { fotoDe, llegadaDe, postal, regresoDe } from '../../comun/europa/postal.js';
import { enPc } from '../vista.js';
import { anioCerrado, balanceDe, comoEsta, contestar, diasDelPlan, jugarSemana, torneosDeLaSemana } from './datos.js';
import { crearSinPlata, dichoSinPlata, enRojo, torneoQueFrena } from './frenos.js';
import { pasarA } from './giro.js';
import { cierre, competencias, dias, fotoGrande, hoy, mejoras } from './paginas.js';
import { crearRecorrido } from './recorrido.js';
import { crearRitmo } from './ritmo.js';

/** La postal que toca si esta semana se fue a Europa. */
const seFue = ({ antes, despues }) => llegadaDe(antes.europa, despues.europa);
const VER_TODO = '<button class="ver-todo" data-a="verTodo">Ver todo</button>';
const SEGUIR = '<button class="goldbtn seguir" data-a="seguir">Seguir</button>';
const CON_TORNEOS = `<div class="dos-botones"><button class="ver-torneos" data-a="verTorneos">Ver torneos</button>${SEGUIR}</div>`; // cuando frenó por un torneo para anotarse

/** @param {{ mesa: HTMLElement, papeles: HTMLElement, alTerminar: () => Promise<void> }} op `alTerminar`: con todo contestado, el jugador queda en la semana nueva */
export function crearAvance({ mesa, papeles, alTerminar }) {
  const ritmo = crearRitmo(); const recorrido = crearRecorrido({ mesa, papeles, ritmo, todasLasBarras: () => enPc.matches });
  let semanas = []; let escudo = ''; let freno = null; let corriendo = false; let mirando = false; let motivos = []; let hayTorneo = false; let postales = []; let regreso = null; const sinPlata = crearSinPlata();

  const hojasDeLaSemana = (titulo, lista, { atributos }) => ({ izquierda: dias({ titulo, dias: lista, escudo }), derecha: hoy({ titulo: 'Empieza la semana', texto: '', atributos: enPc.matches ? atributos : [] }), boton: VER_TODO });
  function hojasDelBalance() { const b = balanceDe(semanas, { motivos }); return { izquierda: mejoras(b), derecha: cierre(b) + competencias(b), boton: hayTorneo ? CON_TORNEOS : SEGUIR }; }

  /** Lo que tienen en común avanzar una semana y varias. `d`: lo que se ve en el cuaderno al tocar el botón. */
  async function andar(d, tarea) {
    semanas = []; motivos = []; hayTorneo = false; postales = []; regreso = null; escudo = d.escudo; corriendo = true; ritmo.empezar();
    try {
      const antes = await comoEsta(); const primera = jugarSemana(antes); // el motor juega mientras la hoja gira
      await Promise.all([primera, pasarA(mesa, hojasDeLaSemana(antes.fecha, diasDelPlan(d.plan.dias), antes))]);
      await tarea(await primera);
    } finally { corriendo = false; }
    await pasarA(mesa, hojasDelBalance()); freno = semanas.at(-1).freno; postales = [seFue(semanas.at(-1))].filter(Boolean);
  }
  async function contar(semana) { recorrido.escribirDias(semana, escudo); await recorrido.mostrar(semana); }

  /** Si esta semana frena por lo que ya pasó en ella. Un aviso de plata que ya se dio se contesta solo. */
  async function paroPor(semana) {
    const nuevoSinPlata = sinPlata.esNuevo(semana); if (nuevoSinPlata) motivos.push(dichoSinPlata(semana));
    while (semana.freno?.tipo === 'sinPlata' && !nuevoSinPlata) semana.freno = await contestar(semana.freno, semana.freno.porDefecto);
    motivos.push(...enRojo(semana)); return Boolean(semana.freno || semana.torneos.length);
  }

  /** @param {{ elegidos: object, inicio: { clubId: string } }} d lo que el jugador eligió que lo frene */
  async function varias(primera, { elegidos, inicio: { clubId } }) {
    let semana = primera;
    for (let cuantas = 1; ; cuantas++) {
      semanas.push(semana);
      if (await paroPor(semana) || seFue(semana)) {
        if (cuantas > 1) await pasarA(mesa, hojasDeLaSemana(semana.fecha, semana.dias, semana.antes), { gira: !ritmo.salteado });
        return contar(semana);
      }
      recorrido.escribirDias(semana, escudo); await recorrido.mostrarTranquila(semana, cuantas);
      const torneo = torneoQueFrena(await torneosDeLaSemana(), elegidos, clubId); if (torneo) { hayTorneo = true; motivos.push(torneo); }
      if (motivos.length || cuantas >= elegidos.maximo) return undefined;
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
    if (freno?.tipo === 'volvioDeEuropa') { regreso = regresoDe(freno.datos); freno = await contestar(freno, freno.porDefecto ?? freno.opciones[0].clave); return avisar(); } // va como postal y al final: entre los avisos que siguen puede estar la renovación
    if (!freno && regreso) { postales.push(regreso); regreso = null; }
    const toca = postales.shift(); if (toca) { await bajarFotos([fotoDe(toca)]); return ponerPapel(`${postal(toca)}<button class="goldbtn" data-a="seguir">Seguir</button>`); }
    if (!freno) { sacarPapel(); return alTerminar(); }
    return ponerPapel(avisoDelMotor(freno, { escudo, equipoAnterior: semanas.at(-1).antes.europa?.equipo, conDestino: true, anio: freno.tipo === 'finDeAnio' ? await anioCerrado(freno.datos.anio) : null }));
  }

  return {
    get corriendo() { return corriendo; },
    avanzar: (d) => andar(d, async (semana) => { semanas.push(semana); sinPlata.esNuevo(semana); await contar(semana); }),
    hastaQuePaseAlgo: (d) => andar(d, (semana) => varias(semana, d)),
    seguir: avisar,
    async contestar(clave) { if (freno.tipo === 'ofertaEuropa' && clave.startsWith('aceptar')) regreso = null; freno = await contestar(freno, clave); await avisar(); },
    verTorneo(i) { ponerPapel(`${planilla(semanas.flatMap((s) => s.torneos)[i])}<button class="goldbtn" data-a="sacarPapel">Cerrar</button>`); },
    ponerPapel, sacarPapel,
    /** Cambió la forma de la pantalla: el balance se vuelve a escribir; si estaba andando, va directo al final. */
    acomodar: () => pasarA(mesa, hojasDelBalance(), { gira: false }),
    /** Un toque con la semana andando: ver todo, frenar en una foto o adelantar lo que se está mostrando. */
    tocar(que, dato) {
      if (mirando) { mirando = false; sacarPapel(); ritmo.seguir(); } else if (que === 'verTodo') ritmo.saltear();
      else if (que === 'foto') { mirando = true; ritmo.pausar(); ponerPapel(fotoGrande(semanas.at(-1).dias[dato].foto)); } else ritmo.adelantar();
    },
  };
}
