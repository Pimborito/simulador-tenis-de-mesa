// Qué foto queda de cada día. Una por día, sin repetir mientras haya otra, y primero lo que menos veces hizo en la semana.

import { LAMINAS } from '../../cuaderno-01/dibujos.js';

const [DERECHA, SAQUE, REVES, TACTICA] = [0, 1, 2, 3].map((n) => ['golpes', n]);
const CON_EL_PROFE = ['gestos', 3];
/** La foto del entrenamiento en el club sale de lo que más trabajó. */
const DEL_ATRIBUTO = { derecha: DERECHA, saque: SAQUE, recepcion: SAQUE, reves: REVES, bloqueo: REVES, defensa: REVES, lecturaTactica: TACTICA, cabeza: TACTICA };
/** Las otras fotos que también cuentan una actividad. */
const TAMBIEN = { club: [CON_EL_PROFE, DERECHA, REVES, SAQUE, ['deporte', 1], TACTICA], porCuenta: [SAQUE, DERECHA, REVES], videojuegos: [['ocio', 2]], fisico: [['gestos', 0]] };

const actividadDe = ({ actividad }) => actividad.hobby ?? actividad.tipo;
const mismo = (lamina) => lamina.join();

function laminasDe(franja, sesiones) {
  const clave = actividadDe(franja); const sesion = sesiones.find((s) => s.franja === franja.franja);
  const [mejor] = [...(sesion?.ganancias ?? [])].sort((a, b) => b.valor - a.valor);
  return [clave === 'club' ? DEL_ATRIBUTO[mejor?.atributo] : LAMINAS[clave]?.slice(0, 2), ...(TAMBIEN[clave] ?? [])].filter(Boolean);
}

/** @returns {Array<{ lamina: Array, texto: string } | null>} una por día; `null` si ese día no hizo nada con foto */
export function fotosDeLaSemana(dias) {
  const veces = new Map(); for (const f of dias.flatMap((d) => d.franjas)) veces.set(actividadDe(f), (veces.get(actividadDe(f)) ?? 0) + 1);
  const usadas = new Set();
  return dias.map((d) => {
    const hechas = d.franjas.map((f) => ({ f, laminas: laminasDe(f, d.sesiones) })).filter((x) => x.laminas.length).sort((a, b) => veces.get(actividadDe(a.f)) - veces.get(actividadDe(b.f)));
    if (!hechas.length) return null;
    const nuevas = hechas.map((x) => ({ ...x, lamina: x.laminas.find((l) => !usadas.has(mismo(l))) })).filter((x) => x.lamina);
    const { f, lamina } = nuevas[0] ?? { f: hechas[0].f, lamina: hechas[0].laminas[0] };
    usadas.add(mismo(lamina)); return { lamina, texto: `${d.nombre} · ${f.texto}` };
  });
}
