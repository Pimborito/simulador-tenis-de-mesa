// Revisión de provocar algo en una vida de prueba (v0.152.0): que cada aviso, decisión y evento de vida se pueda hacer salir en alguna situación, que venga bien escrito, que se pueda
// contestar con cualquiera de sus opciones y que después la vida siga. Mira engine/vidaDePrueba/provocar.js, PROVOCAR de data/vidaDePrueba.js y el mensaje `provocar` de la API.
// Uso: node pruebas/revisiones/provocar.js [semilla] [situacion]   Qué tiene que dar: todo "ok" y al final "errores 0" (unos 10 minutos). Con una
// situación (`principal`, `con club propio`…) prueba solo desde esa y no mira si falta algo.

import { TIPOS_DE_FRENO } from '../../api/frenos.js';
import { crearJuego } from '../../api/juego.js';
import { EVENTOS } from '../../data/eventosDeVida.js';
import { PROVOCAR } from '../../data/vidaDePrueba.js';
import { deberleAlVendedor } from '../../engine/club/pagoAlVendedor.js';
import { desempaquetar, empaquetar } from '../../guardado/formato.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 4);
const soloDesde = process.argv[3] ?? null;
/** Lo que está mal en los textos de un freno, o en un texto suelto. */
const malEscrito = (x) => (typeof x === 'string' ? /undefined|NaN|null|\[object|\{\w+\}|  /.exec(x)?.[0]
  : malEscrito([x.titulo, x.texto, ...x.opciones.map((o) => o.texto)].join('|')) ?? /undefined|NaN/.exec(JSON.stringify(x.datos))?.[0]);
const exigir = (r) => { if (!r.ok) throw new Error(r.motivo); return r; };

const conPartida = (partida) => { const juego = crearJuego({ partida }); juego.enviar({ tipo: 'ajustes', partidosEnVivo: 'ninguno' }); return juego; };
async function enSituacion(cual) {
  const juego = conPartida(null);
  exigir(await juego.enviar({ tipo: 'situacion', cual, semilla }));
  return juego;
}
const loQueHay = (juego) => juego.enviar({ tipo: 'ver', pantalla: 'vidaDePrueba' }).datos.provocar;
/** Contesta lo que haya con lo de siempre. */
const contestarTodo = (juego, r = juego.enviar({ tipo: 'estado' })) => { while (r.ok && r.estado.freno) r = juego.enviar({ tipo: 'responder', freno: r.estado.freno.id, clave: 'porDefecto' }); return exigir(r); };
/** Provoca algo, juega la semana y contesta con esa opción (por número); lo demás, con lo de siempre. */
function provocarYContestar(juego, que, opcion) {
  exigir(juego.enviar({ tipo: 'provocar', que }));
  let r = exigir(juego.enviar({ tipo: 'continuar' }));
  const { provocado } = r;
  const tipo = que.startsWith('evento:') ? 'eventoDeVida' : que;
  let salio = null;
  while (r.ok && r.estado.freno) {
    const f = r.estado.freno;
    const esEse = !salio && f.tipo === tipo;
    if (esEse) salio = f;
    r = exigir(juego.enviar({ tipo: 'responder', freno: f.id, clave: esEse && opcion < f.opciones.length ? f.opciones[opcion].clave : 'porDefecto' }));
  }
  return { provocado, salio };
}
const editar = (juego, cambios) => { for (const [que, valor] of Object.entries(cambios)) exigir(juego.enviar({ tipo: 'editar', que, valor })); };

// Las partidas desde donde se prueba, entre todas con lo que pide cada cosa.
const DESDE = {
  async chico() { const juego = conPartida(null); exigir(await juego.enviar({ tipo: 'nuevaPartida', semilla, dePrueba: true })); return juego; },
  async 'de la Selección'() {
    const juego = await enSituacion('convocado');
    editar(juego, { plata: 9e8, reputacionNacional: 80, relacionProfe: 80 });
    provocarYContestar(juego, 'ofertaSponsor', 0);
    for (const m of [{ tipo: 'communityManager' }, { tipo: 'equipoPersonal', nivel: 'enFormacion' }, { tipo: 'comprarBien', que: 'departamento' }]) exigir(juego.enviar(m));
    return juego;
  },
  async 'en Europa'() {
    const juego = await enSituacion('convocado');
    provocarYContestar(juego, 'ofertaEuropa', 0);
    contestarTodo(juego, exigir(juego.enviar({ tipo: 'continuar' })));
    return juego;
  },
  async 'con deuda'() { return enSituacion('conDeuda'); },
  async ayudante() { return enSituacion('ayudante'); },
  async principal() {
    const juego = await enSituacion('principal');
    editar(juego, { plata: 9e8, curso: 3, prestigio: 80 });
    provocarYContestar(juego, 'ofertaSeleccion', 0);
    provocarYContestar(juego, 'ofertaSponsor', 0);
    for (const m of [{ tipo: 'communityManager' }, { tipo: 'equipoPropio', puesto: 'asistente' }, { tipo: 'abrirEscuelita', nombre: 'La de prueba', dias: 2 }]) exigir(juego.enviar(m));
    return juego;
  },
  async 'con club propio'() {
    const juego = await enSituacion('clubPropio');
    editar(juego, { curso: 3, prestigio: 80, plata: 9e8, cajaDelClub: 5e8 });
    const { club, mundo } = juego._partida();
    deberleAlVendedor(club.caja, 5e7);
    const suyo = mundo.clubes.find((c) => c.id === club.clubId);
    suyo.altoRendimiento = { desde: { anio: mundo.anio, semana: mundo.semana }, semanas: 0, sinPagar: 0, entrenador: { tipo: 'conExperiencia', nombre: 'Marta', sexo: 'f' }, clinica: [], vinieron: [], alumnos: [{ id: mundo.jugadores.find((j) => j.clubId === suyo.id && !j.retirado).id, desde: { anio: mundo.anio, semana: mundo.semana } }] };
    return juego;
  },
  async 'por retirarse'() { const juego = await enSituacion('porRetirarse'); editar(juego, { edad: 62 }); return juego; },
};

console.log('1. La lista');
const eventos = EVENTOS.lista.map((e) => `evento:${e.id}`);
{
  const nombrados = Object.keys(PROVOCAR.nombres);
  verificar(TIPOS_DE_FRENO.filter((t) => t !== 'eventoDeVida').every((t) => nombrados.includes(t)) && nombrados.every((t) => TIPOS_DE_FRENO.includes(t)), `están todos los avisos y las decisiones (${nombrados.length})`);
  const normal = conPartida(null);
  normal.enviar({ tipo: 'nuevaPartida', semilla });
  const r = normal.enviar({ tipo: 'provocar', que: 'momentoViral' });
  verificar(!r.ok && !loQueHay(normal), `en una vida normal no anda ("${r.motivo}")`);
  const juego = await DESDE.chico();
  const no = (que) => juego.enviar({ tipo: 'provocar', que }).motivo;
  verificar([no('nada'), no('estresAlto'), no('libroDePases'), no('volvioDeEuropa')].every(Boolean), `dice por qué no: "${no('estresAlto')}", "${no('libroDePases')}", "${no('volvioDeEuropa')}"`);
  exigir(juego.enviar({ tipo: 'provocar', que: 'momentoViral' }));
  const elegido = loQueHay(juego).elegido;
  exigir(juego.enviar({ tipo: 'provocar', que: null }));
  verificar(elegido === 'momentoViral' && loQueHay(juego).elegido === null && !('provocado' in exigir(juego.enviar({ tipo: 'continuar' }))), 'se ve lo elegido y se puede arrepentir');
}

console.log('\n2. Cada cosa, desde cada situación');
const salieron = new Set();
for (const [nombre, armar] of Object.entries(DESDE).filter(([cual]) => !soloDesde || cual === soloDesde)) {
  const antes = errores;
  const base = await armar();
  contestarTodo(base);
  const foto = empaquetar(base._partida());
  const { frenos, eventos: deVida } = loQueHay(base);
  const filas = [...frenos, ...deVida];
  if (filas.some((f) => !f.texto || f.puede === Boolean(f.motivo) || malEscrito(f.motivo ?? ''))) verificar(false, `${nombre}: ${JSON.stringify(filas.find((f) => !f.texto || f.puede === Boolean(f.motivo) || malEscrito(f.motivo ?? '')))}`);
  let pruebas = 0;
  for (const { clave } of filas.filter((f) => f.puede)) {
    // La primera vez que sale, con cada una de sus opciones; en las otras situaciones, con la primera.
    let opciones = 1;
    for (let i = 0; i < opciones; i++) {
      pruebas += 1;
      try {
        const juego = conPartida(desempaquetar(foto));
        const { provocado, salio } = provocarYContestar(juego, clave, i);
        if (!provocado.salio) { if (!provocado.motivo) verificar(false, `${nombre}, ${clave}: no salió y no dice por qué`); break; }
        const mal = salio && malEscrito(salio);
        if (!salio || mal) { verificar(false, `${nombre}, ${clave}: ${salio ? `mal escrito (${mal}): ${salio.texto}` : 'no llegó a la pantalla'}`); break; }
        if (!salieron.has(clave)) opciones = Math.min(5, salio.opciones.length);
        if (i === opciones - 1) salieron.add(clave);
        if (juego._partida().etapa !== 'retirado') contestarTodo(juego, exigir(juego.enviar({ tipo: 'continuar' })));
      } catch (error) { verificar(false, `${nombre}, ${clave}, opción ${i + 1}: ${error.message}`); salieron.add(clave); }
    }
  }
  if (errores === antes) verificar(true, `${nombre}: ${filas.filter((f) => f.puede).length} de ${filas.length} se pueden (${pruebas} pruebas) y la vida sigue`);
}

if (!soloDesde) {
  console.log('\n3. Que no falte ninguna');
  const solos = Object.keys(PROVOCAR.salenSolos);
  const faltan = Object.keys(PROVOCAR.nombres).filter((t) => !salieron.has(t) && !solos.includes(t));
  verificar(!faltan.length, `todos los avisos y las decisiones que se provocan salieron alguna vez${faltan.length ? `; faltan: ${faltan.join(', ')}` : ''}`);
  console.log(`   Eventos de vida que salieron: ${eventos.filter((e) => salieron.has(e)).length} de ${eventos.length}. Los demás piden algo que no tiene ninguna de estas vidas: ${eventos.filter((e) => !salieron.has(e)).map((e) => e.slice(7)).join(', ')}`);
}
console.log(`\nerrores ${errores}`);
