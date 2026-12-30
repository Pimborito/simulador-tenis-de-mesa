// Avanzar la semana de principio a fin: la hoja gira, pasan los días, gira otra vez con el balance y llegan los avisos.

import { DESPUES_DEL_RESUMEN } from '../../comun/vidas/vidas.js';
import { avisoDeConcentracion, avisoDelMotor } from '../../comun/avisos/avisos.js';
import { planilla } from '../../comun/avisos/planilla.js';
import { bajarFotos } from '../../comun/pantalla/fotos.js';
import { fotoDe, llegadaDe, postal, regresoDe } from '../../comun/europa/postal.js';
import { enPc } from '../vista.js';
import { anioCerrado, balanceDe, comoEsta, contestar, diasDelPlan, empiezaConcentracion, jugarSemana, noIrAConcentrarse, torneosDeLaSemana } from './datos.js';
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

/**
 * @param {{ mesa: HTMLElement, papeles: HTMLElement, partidos: object, alTerminar: () => Promise<void> }} op `alTerminar`: con todo contestado, queda en la semana nueva; `partidos`: los que
 *   se juegan en pantalla (ver jugarSemana)
 */
export function crearAvance({ mesa, papeles, partidos, alTerminar }) {
  const ritmo = crearRitmo(); const recorrido = crearRecorrido({ mesa, papeles, ritmo, todasLasBarras: () => enPc.matches });
  let semanas = []; let escudo = ''; let freno = null; let terminada = false; let corriendo = false; let mirando = false; let motivos = []; let hayTorneo = false; let llegada = null; let concentracion = null; const sinPlata = crearSinPlata();

  const hojasDeLaSemana = (titulo, lista, { atributos }) => ({ izquierda: dias({ titulo, dias: lista, escudo }), derecha: hoy({ titulo: 'Empieza la semana', texto: '', atributos: enPc.matches ? atributos : [] }), boton: VER_TODO });
  function hojasDelBalance() { const b = balanceDe(semanas, { motivos }); return { izquierda: mejoras(b), derecha: cierre(b) + competencias(b), boton: hayTorneo ? CON_TORNEOS : SEGUIR }; }

  /** Lo que tienen en común avanzar una semana y varias. `d`: lo que se ve en el cuaderno al tocar el botón. */
  async function andar(d, tarea, frenada = null) {
    semanas = []; motivos = []; hayTorneo = false; llegada = null; concentracion = null; escudo = d.escudo; corriendo = true; ritmo.empezar();
    let final; // el aviso con que se terminó su carrera de jugador en el medio de la semana
    try {
      const antes = await comoEsta(); const giro = pasarA(mesa, hojasDeLaSemana(antes.fecha, diasDelPlan(d.laSemana), antes));
      const primera = jugarSemana(antes, despuesDe(giro), frenada); // el motor juega mientras la hoja gira; un partido en pantalla espera a que termine
      await Promise.all([primera, giro]);
      final = await tarea(await primera);
      motivos.push(...semanas.filter((s) => s.noSalio).map((s) => `Lo que elegiste en las pruebas no salió. ${s.noSalio}.`));
    } finally { corriendo = false; }
    terminada = Boolean(final); if (terminada) { freno = final; return avisar(); } // sin balance: derecho a los avisos
    await pasarA(mesa, hojasDelBalance()); freno = semanas.at(-1).freno; llegada = seFue(semanas.at(-1)); concentracion = empiezaConcentracion(semanas.at(-1));
  }
  const despuesDe = (giro) => ({ ...partidos, jugar: async (estado) => { await giro; return partidos.jugar(estado); } });
  async function contar(semana) { recorrido.escribirDias(semana, escudo); await recorrido.mostrar(semana); }

  /** Si esta semana frena por lo que ya pasó en ella. Un aviso de plata que ya se dio se contesta solo. */
  async function paroPor(semana) {
    const nuevoSinPlata = sinPlata.esNuevo(semana); if (nuevoSinPlata) motivos.push(dichoSinPlata(semana));
    while (semana.freno?.tipo === 'sinPlata' && !nuevoSinPlata) semana.freno = await contestar(semana.freno, semana.freno.porDefecto);
    motivos.push(...enRojo(semana)); return Boolean(semana.freno || semana.torneos.length || empiezaConcentracion(semana));
  }

  /** Una sola. Devuelve el aviso del final si en ella se le terminó la carrera. */
  async function una(semana) {
    if (semana.final) return semana.final;
    semanas.push(semana); sinPlata.esNuevo(semana); await contar(semana); return undefined;
  }

  /** @param {{ elegidos: object, inicio: { clubId: string } }} d lo que el jugador eligió que lo frene */
  async function varias(primera, { elegidos, inicio: { clubId } }) {
    let semana = primera;
    for (let cuantas = 1; ; cuantas++) {
      if (semana.final) return semana.final;
      semanas.push(semana);
      if (await paroPor(semana) || seFue(semana)) {
        if (cuantas > 1) await pasarA(mesa, hojasDeLaSemana(semana.fecha, semana.dias, semana.antes), { gira: !ritmo.salteado });
        return contar(semana);
      }
      recorrido.escribirDias(semana, escudo); await recorrido.mostrarTranquila(semana, cuantas);
      const torneo = torneoQueFrena(await torneosDeLaSemana(), elegidos, clubId); if (torneo) { hayTorneo = true; motivos.push(torneo); }
      if (motivos.length || cuantas >= elegidos.maximo) return undefined;
      semana = await jugarSemana(semana.despues, partidos);
    }
  }

  function ponerPapel(html) {
    papeles.innerHTML = html; papeles.hidden = false;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) papeles.firstElementChild.animate([{ transform: 'translateY(60vh) rotate(9deg)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.3,1)' });
    papeles.querySelector('button')?.focus({ preventScroll: true });
  }
  function sacarPapel() { papeles.hidden = true; papeles.innerHTML = ''; }

  async function ponerPostal(cual, alSeguir) { await bajarFotos([fotoDe(cual)]); ponerPapel(`${postal(cual)}<button class="goldbtn" data-a="${alSeguir}">Seguir</button>`); }

  /** El aviso que sigue o, si no queda ninguno, el final. */
  async function avisar() {
    if (llegada) { const de = llegada; llegada = null; return ponerPostal(de, 'seguir'); }
    if (freno?.tipo === 'volvioDeEuropa') return ponerPostal(regresoDe(freno.datos), `contestar:${freno.porDefecto}`);
    if (!freno || DESPUES_DEL_RESUMEN.includes(freno.tipo)) { // lo de entrenar va después del resumen de la carrera
      if (concentracion) { const c = concentracion; concentracion = null; return ponerPapel(avisoDeConcentracion(c)); }
      sacarPapel(); return alTerminar();
    }
    return ponerPapel(avisoDelMotor(freno, { escudo, conDestino: !terminada, anio: freno.tipo === 'finDeAnio' ? await anioCerrado(freno.datos.anio) : null }));
  }

  return {
    get corriendo() { return corriendo; },
    avanzar: (d) => andar(d, una),
    /** La semana que quedó a mitad de un partido: se termina de jugar y se cuenta. */
    retomar: (d, frenada) => andar(d, una, frenada),
    hastaQuePaseAlgo: (d) => andar(d, (semana) => varias(semana, d)),
    seguir: avisar,
    async noIrAConcentrarse() { await noIrAConcentrarse(); await avisar(); },
    async contestar(clave) { freno = await contestar(freno, clave); await avisar(); },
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
