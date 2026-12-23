// Revisión de las becas y las giras que el entrenador les paga a sus alumnos (v0.98.0): engine/entrenador/becas.js y api/vistas/becas.js.
// Uso: node pruebas/revisiones/becas.js [semilla]
// Qué tiene que dar: todo "ok" y al final "errores 0". Mira los requisitos y los topes, que la gira se cobre solo si el alumno juega, que el becado viva en
// Mirandela las semanas que dice y vuelva, que nadie pase su techo, que sin usarlas todo dé igual y los mensajes de la API. Al final compara al mismo alumno con
// beca y sin ella: tiene que adelantarse, pero no convertirse en otro jugador.
import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { iniciarComoPrincipal } from '../../engine/entrenador/etapa.js';
import { jugarSemanaEntrenador } from '../../engine/entrenador/semanaDelEntrenador.js';
import { alumnosDelEntrenador } from '../../engine/entrenador/profeDelUsuario.js';
import { becaEnCurso, becasHechas, girasPosibles, girasQueQuedan, costoDeLaBeca, motivoDeNoBecar, motivoDeNoIrDeGira } from '../../engine/entrenador/becas.js';
import { nivelGeneral } from '../../engine/jugador.js';
import { crearJuego } from '../../api/juego.js';
import { BECAS as B } from '../../data/becas.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 8);

function partidaDePrincipal() {
  const p = crearPartida({ semilla, arranque: 'deGrande', edad: 30 });
  retirarse(p);
  iniciarComoPrincipal(p, p.ofertasPendientes.entrenador[0].clubId);
  jugarSemanaEntrenador(p, {});
  p.economia.saldo = 2e8;
  return p;
}
const alumnosDe = (p) => alumnosDelEntrenador(p.mundo, p.entrenador);
const elMejor = (p) => alumnosDe(p).filter((a) => !motivoDeNoBecar(p, a)).sort((a, b) => nivelGeneral(b) - nivelGeneral(a))[0];
const huella = (p) => JSON.stringify([p.azar.estado ?? null, p.mundo.jugadores.map((j) => [j.id, nivelGeneral(j), j.elo])]);
const avisosDe = (r) => r.frenos.filter((f) => f.tipo === 'becas').flatMap((f) => f.avisos);

console.log('1. La beca en Mirandela');
const con = partidaDePrincipal(), sin = partidaDePrincipal();
verificar(huella(con) === huella(sin), 'las dos partidas arrancan iguales');
const becado = elMejor(con), gemelo = sin.mundo.jugadores.find((j) => j.id === becado.id);
const nivelInicial = nivelGeneral(becado);
const costo = costoDeLaBeca(con);
let r = jugarSemanaEntrenador(con, { beca: becado.id });
jugarSemanaEntrenador(sin, {});
verificar(con.economia.semana.gastos.becas === Math.round(costo), `se paga entera al irse ($ ${Math.round(costo).toLocaleString('es-AR')})`);
verificar(becado.residencia?.tipo === 'beca' && avisosDe(r).length === 1, 'el alumno vive en Mirandela y se avisa');
const otro = alumnosDe(con).find((a) => a !== becado && a.edad >= B.beca.edad[0]);
verificar(/en curso/.test(motivoDeNoBecar(con, otro ?? becado)), 'con una beca en curso no se puede dar otra');
let semanas = 1, vuelta = null;
while (!vuelta && semanas < 60) {
  r = jugarSemanaEntrenador(con, {});
  jugarSemanaEntrenador(sin, {});
  semanas += 1;
  vuelta = avisosDe(r).find((a) => a.tipo === 'beca') ?? null;
}
verificar(vuelta && semanas === B.beca.semanas + 1 && !becado.residencia && !becaEnCurso(con.entrenador), `vuelve después de ${B.beca.semanas} semanas: "${vuelta?.texto}"`);
verificar(becado.profeId === con.entrenador.profeId, 'sigue siendo su alumno');
verificar(becasHechas(con.entrenador).length === 1 && becasHechas(con.entrenador)[0].tipo === 'beca', 'queda en el historial');
verificar(Object.keys(becado.atributos).every((k) => becado.atributos[k] <= becado.techos[k] + 1e-9), 'no pasa su techo en ningún atributo');
const [conBeca, sinBeca] = [nivelGeneral(becado) - nivelInicial, nivelGeneral(gemelo) - nivelInicial];
console.log(`   ${becado.edad} años, nivel ${nivelInicial.toFixed(1)}: con beca sube ${conBeca.toFixed(1)}; sin beca, ${sinBeca.toFixed(1)}`);
verificar(conBeca - sinBeca < 5, 'la beca adelanta pero no fabrica un campeón (menos de 5 niveles de diferencia)');
verificar(sin.entrenador.becas === undefined, 'el que no las usa no guarda nada nuevo');

console.log('2. Las giras');
const p = partidaDePrincipal();
let pagadas = 0, afuera = 0, malCobradas = 0;
for (let s = 0; s < 60; s += 1) {
  p.economia.saldo = 2e8;
  let elegida = null;
  for (const a of alumnosDe(p).filter((x) => !motivoDeNoIrDeGira(p, x))) {
    const t = girasPosibles(p, a, { semanas: 1 }).find((x) => !x.motivo);
    if (t) { elegida = { alumnoId: a.id, torneoId: t.torneo.id }; break; }
  }
  const [anio, antes] = [p.mundo.anio, girasQueQuedan(p)];
  const res = jugarSemanaEntrenador(p, elegida ? { giras: [elegida] } : {});
  if (!elegida) continue;
  const fueron = becasHechas(p.entrenador).filter((h) => h.tipo === 'gira').length - pagadas;
  const cobrado = p.economia.semana.gastos.giras ?? 0;
  if ((fueron > 0) !== (cobrado > 0) || avisosDe(res).length !== 1) malCobradas += 1;
  if (fueron) { pagadas += 1; if (p.mundo.anio === anio && girasQueQuedan(p) !== antes - 1) malCobradas += 1; } else afuera += 1;
  if (pagadas <= 2) console.log(`   ${avisosDe(res)[0]?.texto}`);
}
verificar(pagadas > 0, `hubo giras (${pagadas} jugadas, ${afuera} sin lugar en el cuadro)`);
verificar(malCobradas === 0, 'se cobra solo la que se juega, cuenta para el tope y siempre se avisa cómo salió');
const porAnio = Object.values(Object.groupBy(becasHechas(p.entrenador), (h) => h.anio)).map((x) => x.length);
verificar(porAnio.every((n) => n <= B.gira.porAnio), `nunca más de ${B.gira.porAnio} por año (${porAnio.join(', ')})`);

console.log('3. Los mensajes');
const juego = crearJuego({ partida: partidaDePrincipal(), autoguardar: false });
const ver = (op = {}) => juego.enviar({ tipo: 'ver', pantalla: 'becas', ...op });
const d = ver().datos;
const puede = d.alumnos.find((a) => a.beca.puede), noPuede = d.alumnos.find((a) => !a.beca.puede);
verificar(d.torneos === null && d.beca.costo.valor > 0 && puede, 'la pantalla trae los alumnos y lo que cuesta');
if (noPuede) { const x = juego.enviar({ tipo: 'pagarBeca', alumnoId: noPuede.id }); verificar(!x.ok && x.motivo === noPuede.beca.motivo, `rechaza con el motivo ("${x.motivo}")`); }
verificar(juego.enviar({ tipo: 'pagarBeca', alumnoId: puede.id }).ok && ver().datos.beca.elegido === puede.id && ver().datos.acciones.usadas === d.acciones.usadas + 1, 'elegir la beca gasta una acción');
verificar(juego.enviar({ tipo: 'pagarBeca', alumnoId: null }).ok && ver().datos.beca.elegido === null, 'y se puede sacar');
verificar(!ver({ alumnoId: 'nadie' }).ok && !juego.enviar({ tipo: 'pagarGira', alumnoId: puede.id, torneoId: 'nada' }).ok, 'un alumno o un torneo que no existen dan error');
const conTorneos = d.alumnos.filter((a) => a.gira.puede).map((a) => ({ a, t: ver({ alumnoId: a.id }).datos.torneos })).find((x) => x.t.length);
verificar(conTorneos && conTorneos.t.every((t) => t.categorias.length && t.costo.valor > 0 && (t.puedePagarla || t.motivo)), `los torneos de un alumno traen costo, chance y motivo (${conTorneos?.t.length})`);
juego._partida().economia.saldo = 1000;
verificar(!juego.enviar({ tipo: 'pagarBeca', alumnoId: puede.id }).ok, 'sin plata no se puede');
juego._partida().economia.saldo = 2e8;
juego.enviar({ tipo: 'pagarBeca', alumnoId: puede.id });
const x = juego.enviar({ tipo: 'continuar' });
const vistos = [];
let e = x;
while (e.ok && e.estado.freno) { vistos.push(e.estado.freno); e = juego.enviar({ tipo: 'responder', freno: e.estado.freno.id, clave: 'porDefecto' }); }
verificar(vistos.some((f) => f.tipo === 'becas') && ver().datos.beca.enCurso?.faltan === B.beca.semanas - 1, 'al pasar la semana sale el aviso y la beca queda en curso');
verificar(ver().datos.alumnos.find((a) => a.id === puede.id).viveEnEuropa, 'el alumno figura viviendo en Europa');

console.log(`\nerrores ${errores}`);
process.exitCode = errores ? 1 : 0;
