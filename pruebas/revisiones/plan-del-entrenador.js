// Revisión de los planes tácticos que el entrenador les da a sus alumnos (v0.114.0): a quién le va cada uno, el automático y la explicación.
// Mira engine/entrenador/ajusteDelPlan.js y timeout.js, y lo que muestran la ficha del alumno y el banco.
// Uso: node pruebas/revisiones/plan-del-entrenador.js [partidos]
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0". Agresivo le sirve al que ataca y le cuesta al que defiende, Seguro al
// revés, y ninguno conviene siempre. Que quien no tiene entrenador juegue como siempre lo dice pruebas/calibracion.js.
// Para medir cuánto rinde un plan en el mundo hacen falta muchas parejas (600 o más) con pocos partidos cada una: el efecto cambia mucho de una a otra.

import { crearAzar } from '../../engine/azar.js';
import { crearJugador } from '../../engine/jugador.js';
import { jugarPartido } from '../../engine/partido/partido.js';
import { ajusteAlAtaque, empujeDelPlan, planQueConviene, explicarPlan } from '../../engine/entrenador/ajusteDelPlan.js';
import { planInicialDelAlumno, planEnTimeOut } from '../../engine/entrenador/timeout.js';
import { decidirDesdeElBanco } from '../../engine/entrenador/presencia.js';
import { planesParaElAlumno } from '../../api/vistas/comun.js';
import { PLANES_TACTICOS } from '../../data/golpes.js';
import { CLAVES_ATRIBUTOS } from '../../data/atributos.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const PARTIDOS = argumento(0, 3000);
const PLANES = Object.keys(PLANES_TACTICOS);

const jugador = (azar, cambios = {}, estilo = 'allround') => {
  const j = crearJugador({ azar, edad: 22, nivelBase: 60, techoMedio: 99, estilo, sexo: 'm' });
  for (const c of CLAVES_ATRIBUTOS) j.atributos[c] = 60 + (cambios[c] ?? 0);
  Object.assign(j.estado, { energia: 80, animo: 65, estres: 20, cansancio: 10, ritmo: 50, lesion: null });
  return j;
};
const ATACA = { derecha: 12, reves: 12, bloqueo: -8, defensa: -8 };
const DEFIENDE = { derecha: -8, reves: -8, bloqueo: 8, defensa: 12 };
const z = crearAzar(4);
const [atacante, defensor, parejo] = [jugador(z, ATACA), jugador(z, DEFIENDE), jugador(z, { derecha: 3, reves: 3 })];

console.log('1. A quién le va cada plan');
verificar(ajusteAlAtaque(atacante) > 0.5 && ajusteAlAtaque(defensor) < -0.5 && Math.abs(ajusteAlAtaque(parejo)) < 0.1, 'el que ataca, el que defiende y el parejo quedan de su lado');
verificar(ajusteAlAtaque(parejo, atacante) > ajusteAlAtaque(parejo) && ajusteAlAtaque(parejo, defensor) < ajusteAlAtaque(parejo), 'contra uno que defiende poco conviene atacar más; contra uno que defiende bien, menos');
verificar(empujeDelPlan('agresivo', atacante, parejo) > empujeDelPlan('agresivo', parejo, parejo) && empujeDelPlan('seguro', defensor, parejo) > empujeDelPlan('seguro', parejo, parejo), 'cada plan le suma más al que le va');
verificar(['equilibrado', 'atacarReves', 'atacarDerecha'].every((p) => empujeDelPlan(p, atacante, defensor) === 0), 'los de lado y el equilibrado rinden solo por adónde va la pelota');

console.log(`\n2. En la mesa (${PARTIDOS} partidos por caso)`);
{
  const azar = crearAzar(31);
  const gana = (mio, suyo, plan) => {
    let ganados = 0;
    for (let n = 0; n < PARTIDOS; n++) {
      const [a, b] = [jugador(azar, mio), jugador(azar, suyo)];
      if (plan) a.planDelEntrenador = { inicial: plan, siPierde: plan, cumple: 1, lectura: 60 };
      const soyA = n % 2 === 0;
      const x = jugarPartido({ jugadorA: soyA ? a : b, jugadorB: soyA ? b : a, azar });
      if ((x.ganador === 0) === soyA) ganados += 1;
    }
    return (100 * ganados) / PARTIDOS;
  };
  const tabla = (mio, suyo) => Object.fromEntries([['sin', null], ['agresivo', 'agresivo'], ['seguro', 'seguro']].map(([k, p]) => [k, gana(mio, suyo, p)]));
  const [conAtacante, conDefensor] = [tabla(ATACA, {}), tabla(DEFIENDE, {})];
  const decir = (t) => `sin plan ${t.sin.toFixed(1)}, agresivo ${t.agresivo.toFixed(1)}, seguro ${t.seguro.toFixed(1)}`;
  verificar(conAtacante.agresivo > conAtacante.seguro, `al que ataca le va mejor Agresivo que Seguro (${decir(conAtacante)})`);
  verificar(conDefensor.seguro > conDefensor.agresivo, `y al que defiende, al revés (${decir(conDefensor)})`);
  verificar([conAtacante, conDefensor].every((t) => ['agresivo', 'seguro'].every((p) => Math.abs(t[p] - t.sin) < 12)), 'ningún plan decide un partido solo');
}

console.log('\n3. El plan automático');
{
  const flojoDeReves = jugador(z, { derecha: 10, reves: -10 });
  verificar(planQueConviene(parejo, flojoDeReves) === 'atacarReves', 'contra un revés flojo, al revés');
  verificar(planQueConviene(atacante, parejo) === 'agresivo' && planQueConviene(defensor, parejo) === 'seguro', 'contra uno parejo de lados, lo que pide su juego');
  const elegidos = (lectura) => {
    const azar = crearAzar(8);
    const alumno = { ...atacante, planDelEntrenador: { inicial: 'auto', siPierde: 'auto', cumple: 1, lectura } };
    const veces = Array.from({ length: 1000 }, () => planInicialDelAlumno(alumno, parejo, azar));
    return { alumno, azar, aciertos: veces.filter((p) => p === 'agresivo').length / 10 };
  };
  const [poca, mucha] = [elegidos(10), elegidos(60)];
  verificar(poca.aciertos < mucha.aciertos - 20, `con más lectura táctica acierta más (${Math.round(poca.aciertos)} % y ${Math.round(mucha.aciertos)} %)`);
  const enPausa = Array.from({ length: 200 }, () => planEnTimeOut(mucha.alumno, parejo, [0, 1], 0, mucha.azar));
  verificar(enPausa.every((p) => p === null || p === 'agresivo') && enPausa.includes('agresivo') && planEnTimeOut(mucha.alumno, parejo, [1, 0], 0, mucha.azar) === null, 'si va perdiendo lo vuelve a mirar, y nunca pasa a uno que no le va');
  verificar(decidirDesdeElBanco({ tipo: 'punto', timeOutsQuedan: 1, marcador: [2, 8] }, { alumno: defensor, rival: parejo, lado: 0 }).timeOut === 'seguro', 'el banco automático usa la misma cuenta');
}

console.log('\n4. Lo que se muestra');
{
  const rivales = [null, atacante, defensor, parejo, jugador(z, { reves: -12 }), jugador(z, { derecha: -12 })];
  const todas = [atacante, defensor, parejo].flatMap((a) => rivales.flatMap((r) => PLANES.map((p) => ({ a, r, p, ...explicarPlan(p, a, r) }))));
  verificar(todas.every((x) => ['bien', 'igual', 'mal', 'depende'].includes(x.leVa) && /^[A-ZÁÉÍÓÚ].*[a-záéíóú]\.$/.test(x.texto) && !/: ?[.,]/.test(x.texto) && !/undefined|\{|\}/.test(x.texto)), `las ${todas.length} explicaciones salen completas`);
  verificar(todas.filter((x) => ['agresivo', 'seguro'].includes(x.p) && x.r && x.leVa !== 'igual').every((x) => (x.leVa === 'bien') === (empujeDelPlan(x.p, x.a, x.r) > empujeDelPlan(x.p, parejo, parejo))), 'y coinciden con lo que hace el plan en el partido');
  const opciones = planesParaElAlumno(atacante);
  verificar(opciones.length === PLANES.length + 1 && opciones.every((o) => o.clave && o.nombre && o.leVa && o.texto), `la ficha trae los planes con su porqué: ${opciones.map((o) => `${o.nombre}: ${o.texto}`).join(' | ')}`);
  console.log(`       en el banco: ${PLANES.map((p) => explicarPlan(p, atacante, rivales[4]).texto).join(' | ')}`);
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
