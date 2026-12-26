// Los partidos del usuario en la semana, los que sigue en vivo y los que no: el gancho `jugarPartidoDe` (ver crearFuncionJugar) les suma lo que trae él, su plan de base
// (planTactico.js) y su profe en el banco, que pide el minuto (engine/partido/minuto.js), y el profe del rival. Si nadie los juega antes, los juega el motor con eso.

import { MINUTO } from '../../data/minuto.js';
import { jugarPartido, jugarPartidoDobles } from '../partido/partido.js';
import { nivelGeneral } from '../jugador.js';
import { clubDe } from '../mundo.js';
import { limitar } from '../util.js';
import { profeDelConsejo } from './consejos.js';
import { conSuEquipo } from './equipoPersonal.js';
import { planParaElPartido } from './planTactico.js';
import { profeEnSuClub, relacionActual } from './profe.js';

const enElBanco = ({ nivel, especialidad, caracter }, relacion) => ({ nivel, especialidad, caracter, relacion });

/** El profe del usuario en el banco: el mismo que le da los consejos, con el nivel de su equipo personal si es mejor. Null si no tiene. */
function bancoDelUsuario(partida) {
  const { usuario } = partida; const { profe } = conSuEquipo(usuario, { profe: profeDelConsejo(partida) });
  return profe ? enElBanco(profe, relacionActual(usuario)) : null;
}
/** El del rival: el suyo en su club o, si no tiene uno en este mundo, uno que va con su nivel. */
function bancoDelRival({ mundo }, rival) {
  const profe = profeEnSuClub(clubDe(mundo, rival), rival); if (profe) return enElBanco(profe, relacionActual(rival));
  const { nivelMinimo, nivelMaximo, relacion, ...suyo } = MINUTO.deAfuera; return enElBanco({ ...suyo, nivel: limitar(nivelGeneral(rival), nivelMinimo, nivelMaximo) }, relacion);
}

/**
 * El gancho de la semana para los partidos del usuario. Cada resultado lleva `planDelUsuario` si salió con un plan.
 * @param {function} [jugarPartidoDe] el de la semana (los partidos en vivo de la API): recibe `info.plan` e `info.bancos` y devuelve el resultado, o null si no lo juega
 */
export function jugarLosDelUsuario(partida, jugarPartidoDe) {
  const { usuario, azar } = partida;
  return (a, b, info) => {
    const lados = [a, b].map((l) => [l].flat()); const lado = lados.findIndex((l) => l.includes(usuario)); if (lado < 0) return jugarPartidoDe?.(a, b, info) ?? null;
    const dobles = lados[0].length === 2; const plan = usuario.planTactico ? planParaElPartido(partida, lados, lado) : null; const suyo = plan ? { plan } : {};
    const bancos = dobles ? null : lados.map(([j], i) => (i === lado ? bancoDelUsuario(partida) : bancoDelRival(partida, j))); // en dobles no hay minuto
    const resultado = jugarPartidoDe?.(a, b, { ...info, ...suyo, bancos })
      ?? jugarConTodo(lados, { azar, mejorDe: info.mejorDe, ajusteNervios: info.ajusteNervios, decidirAbandono: info.decidirAbandono, bancos, ...(plan ? { [lado === 0 ? 'planA' : 'planB']: plan } : {}) });
    return plan ? { planDelUsuario: plan, ...resultado } : resultado;
  };
}
const jugarConTodo = ([a, b], op) => (a.length === 2 ? jugarPartidoDobles({ ...op, parejaA: a, parejaB: b }) : jugarPartido({ ...op, jugadorA: a[0], jugadorB: b[0] }));
