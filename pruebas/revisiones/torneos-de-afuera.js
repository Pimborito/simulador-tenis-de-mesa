// Revisión de los torneos de afuera a los que se anota el usuario (v0.89.0): engine/carrera/torneosDeAfuera.js, engine/internacional/entrada.js y
// api/vistas/torneosDeAfuera.js.
// Uso: node pruebas/revisiones/torneos-de-afuera.js [semilla] [veces]
// Qué tiene que dar: todo "ok" y al final "errores 0". Mira que la chance de entrar que se calcula sea la que da el motor jugando la semana muchas veces, que
// cada torneo tenga su id, el costo (con la Selección, con dos torneos en la misma ciudad y sin entrar), los motivos, los avisos y los partidos en vivo.
import { crearAzar } from '../../engine/azar.js';
import { jugarSemanaInternacional, torneosParaAnotarse, torneoPorId } from '../../engine/internacional/mundoExterior.js';
import { mirarElCircuito, chanceDeEntrar } from '../../engine/internacional/entrada.js';
import { proximosTorneosDeAfuera } from '../../engine/carrera/torneosDeAfuera.js';
import { crearJuego } from '../../api/juego.js';
import { argumento } from './comun.js';
import * as comun from './enVivoComun.js';
import { premiosDelCircuito } from '../../engine/economia/costos.js';
import { PREMIOS_DEL_CIRCUITO } from '../../data/internacional/circuito.js';
import { MONEDA } from '../../data/economia.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 3);
const VECES = argumento(1, 40);
const { copia } = comun;
const figura = ({ edad = 22, ...op } = {}) => { const p = comun.figura({ semilla, edad: Math.max(20, edad), ...op }); p.usuario.edad = edad; return p; };
const semanaDe = (id) => torneoPorId(id).semana;
const seleccionar = (p) => { p.mundo.internacional.seleccion.porAnio[p.mundo.anio] ??= {}; p.mundo.internacional.seleccion.porAnio[p.mundo.anio]['mayores-m'] = { titulares: [p.usuario.id], suplentes: [] }; };

console.log('1. El calendario');
{
  const torneos = [2027, 2028].flatMap((anio) => torneosParaAnotarse(anio).map((t) => `${anio} ${t.id}`));
  verificar(new Set(torneos).size === torneos.length, `cada torneo del año tiene su id (${torneos.length / 2})`);
  verificar(torneosParaAnotarse(2027).every((t) => torneoPorId(t.id).semana === t.semana && torneoPorId(t.id).ciudad == t.ciudad), 'y con el id se encuentra ese mismo torneo');
}

console.log(`\n2. La chance de entrar contra ${VECES} semanas jugadas`);
{
  const casos = [
    ['contender-28', { nivel: 80 }], ['grandSmash-26', { nivel: 80 }], ['feeder-35', { nivel: 80 }], ['starContender-29', { nivel: 98 }], ['contender-26', { nivel: 80 }],
    ['youthContender-9', { nivel: 45, edad: 14 }], ['youthContender-10', { nivel: 70, edad: 14 }], ['youthContender-9', { nivel: 50, edad: 17 }],
  ];
  for (const [id, op] of casos) {
    const p = figura({ ...op, semana: semanaDe(id) });
    const calculada = Object.fromEntries(proximosTorneosDeAfuera(p).find((t) => t.torneo.id === id).categorias.map((c) => [c.lista, c.chance]));
    const entro = Object.fromEntries(Object.keys(calculada).map((l) => [l, 0]));
    for (let n = 0; n < VECES; n++) {
      const q = copia(p);
      const r = jugarSemanaInternacional(q.mundo, crearAzar(500 + n), { jugadorUsuario: q.usuario, inscripcionUsuario: { torneos: [id] } });
      for (const c of r) if (c.usuario?.torneoId === id && c.usuario.entro) entro[c.lista] += 1;
    }
    for (const [lista, chance] of Object.entries(calculada)) {
      const real = entro[lista] / VECES;
      const margen = 3 * Math.sqrt(Math.max(chance * (1 - chance), 0.02) / VECES) + 0.06;
      verificar(Math.abs(real - chance) <= margen, `${id}, ${lista}, nivel ${op.nivel}: calcula ${Math.round(chance * 100)} %, entró ${Math.round(real * 100)} %`);
    }
  }
}

console.log('\n3. El costo y los motivos');
{
  const ver = (p, id, d) => proximosTorneosDeAfuera(p, d).find((t) => t.torneo.id === id);
  const p = figura({ semana: 28 });
  const [aca, brasil, europa] = ['contender-28', 'starContender-29', 'feeder-29'].map((id) => ver(p, id).costo.monto);
  verificar(aca > 0 && aca < brasil && brasil < europa, 'en la Argentina sale menos que en América, y en otro continente más');
  verificar(ver(p, 'contender-28').motivo === null && /faltan? 1 semana/.test(ver(p, 'feeder-29').motivo), 'se anota la semana que se juega');
  verificar(/plata/.test((p.economia.saldo = 100, ver(p, 'contender-28').motivo)), 'sin plata, lo dice');
  seleccionar(p);
  verificar(ver(p, 'contender-28').costo.monto === 0 && ver(p, 'contender-28').costo.pagaLaFederacion && ver(p, 'contender-28').motivo === null, 'con la Selección, los de la Argentina los paga la federación, aunque no tenga plata');
  p.economia.saldo = 1e8;
  verificar(ver(p, 'starContender-29').costo.monto > 0 && !ver(p, 'starContender-29').costo.pagaLaFederacion, 'y los de afuera los paga él');
  p.usuario.becaDeProyeccion = { desde: 0, merito: 0, motivo: 'x', usados: 0, lejos: 0 };
  verificar(ver(p, 'starContender-29').costo.pagaLaBeca && ver(p, 'starContender-29').costo.monto === 0 && ver(p, 'feeder-29').costo.pagaLaBeca, 'con la beca de proyección, los de afuera los paga la beca');
  p.usuario.becaDeProyeccion.lejos = 1;
  verificar(ver(p, 'feeder-29').costo.monto > 0 && ver(p, 'starContender-29').costo.pagaLaBeca, 'fuera de América, uno solo');
  p.usuario.becaDeProyeccion.usados = 4;
  verificar(ver(p, 'starContender-29').costo.monto > 0, 'y 4 viajes por año');
  const chico = figura({ edad: 13, nivel: 60, semana: 24 });
  const antes = ver(chico, 'youthStarContender-24').costo.monto;
  chico.usuario.historial.viajes.push({ anio: chico.mundo.anio, semana: 23, ciudad: 'Río de Janeiro', destino: 'america' });
  verificar(antes > 0 && ver(chico, 'youthStarContender-24').costo.monto === 0, 'dos torneos seguidos en la misma ciudad son un solo viaje');
  verificar(proximosTorneosDeAfuera(chico).every((t) => t.torneo.juvenil && t.categorias.length) && proximosTorneosDeAfuera(p).every((t) => !t.torneo.juvenil), 'cada uno ve los de su edad');
  const fin = figura({ semana: 50 });
  verificar(proximosTorneosDeAfuera(fin).some((t) => t.anio === fin.mundo.anio + 1 && t.faltan > 0), 'a fin de año se ven los del año que viene');
  verificar(/lesionado/.test((fin.usuario.estado.lesion = { zona: 'hombro', gravedad: 'media', semanasRestantes: 3 }, ver(fin, 'finales-50').motivo)), 'lesionado no puede');
}

console.log('\n3b. Los torneos por invitación (v0.98.1)');
{
  const cuales = torneosParaAnotarse(2027).filter((t) => t.rankingMaximo !== null);
  verificar(['champions', 'copaDelMundo', 'finales'].every((x) => cuales.some((t) => t.tipo === x)) && cuales.every((t) => ['champions', 'copaDelMundo', 'finales'].includes(t.tipo)), `son WTT Champions, Copa del Mundo y Finals (${cuales.length} en el año)`);
  for (const { id, semana, rankingMaximo } of ['champions', 'copaDelMundo', 'finales'].map((x) => cuales.find((t) => t.tipo === x))) {
    const p = figura({ nivel: 99, semana });
    const { puestos } = p.mundo.internacional.ranking;
    const probar = (puesto) => {
      if (puesto) puestos.mayores[p.usuario.id] = puesto; else delete puestos.mayores[p.usuario.id];
      const t = proximosTorneosDeAfuera(p).find((x) => x.torneo.id === id);
      const q = copia(p);
      const suyo = jugarSemanaInternacional(q.mundo, crearAzar(77), { jugadorUsuario: q.usuario, inscripcionUsuario: { torneos: [id] } }).map((c) => c.usuario).find((u) => u?.torneoId === id);
      return { t, suyo };
    };
    const [sin, lejos, justo] = [probar(null), probar(rankingMaximo + 1), probar(rankingMaximo)];
    verificar(/todavía/.test(sin.t.motivo) && sin.t.categorias[0].chance === 0 && /estás/.test(lejos.t.motivo), `${id}: sin puesto o ${rankingMaximo + 1}º no se puede ("${lejos.t.motivo}")`);
    verificar([sin, lejos].every((x) => x.suyo && !x.suyo.entro && x.suyo.motivo === 'sinRanking'), '   y el motor tampoco lo deja entrar');
    verificar(justo.t.motivo === null && justo.t.categorias[0].chance > 0 && (justo.suyo?.entro || justo.suyo?.motivo === 'cuadroLleno'), `   ${rankingMaximo}º se puede anotar (${justo.t.motivo ?? 'sin trabas'}; chance ${justo.t.categorias[0].chance.toFixed(2)}, ${justo.suyo?.entro ? 'entró' : justo.suyo?.motivo})`);
  }
}

console.log('\n4. Con mensajes y en vivo');
{
  const abrir = async (p, ajustes = {}) => comun.empezar(p, { verificar, ajustes });
  const ver = async (juego) => (await juego.enviar({ tipo: 'ver', pantalla: 'torneosDeAfuera' })).datos;
  const seguir = async (juego) => comun.seguir(juego, (await juego.enviar({ tipo: 'continuar' })).estado, { verificar, jugar: () => false });
  const frenosDe = async (juego) => { const lista = []; let { estado } = await juego.enviar({ tipo: 'continuar' }); while (estado.freno) { lista.push(estado.freno); estado = (await juego.enviar({ tipo: 'responder', freno: estado.freno.id, clave: estado.freno.porDefecto })).estado; } return lista; };

  let juego = await abrir(figura({ nivel: 95, semana: 28 }), { partidosEnVivo: 'importantes' });
  await juego.enviar({ tipo: 'inscribir', clave: 'tmt:nada' });
  const v = await ver(juego);
  verificar(v.disponible && v.torneos.length > 3 && !/undefined|NaN/.test(JSON.stringify(v)) && v.torneos.every((t) => t.nombre && t.costo.texto && t.lugar.continente && t.cuando.texto && t.categorias.every((c) => c.nombre && c.entrada.texto)), `la pantalla trae los que vienen (${v.torneos.length})`);
  const [mal, lejos, bien] = [await juego.enviar({ tipo: 'anotarseAfuera', id: 'nada' }), await juego.enviar({ tipo: 'anotarseAfuera', id: 'feeder-29' }), await juego.enviar({ tipo: 'anotarseAfuera', id: 'contender-28' })];
  verificar(!mal.ok && !lejos.ok && bien.ok && (await ver(juego)).anotado === 'contender-28', `se anota solo al de esta semana ("${lejos.motivo}")`);
  await juego.enviar({ tipo: 'anotarseAfuera', id: 'contender-28', anotado: false });
  verificar((await ver(juego)).anotado === null, 'y se puede borrar');
  await juego.enviar({ tipo: 'anotarseAfuera', id: 'contender-28' });
  const guardada = crearJuego({ partida: copia(juego._partida()), autoguardar: false });
  verificar((await ver(guardada)).anotado === null, 'la inscripción es de la semana, no queda en la partida');
  const viajes = juego._partida().usuario.historial.viajes.length;
  const { terminados, vistos } = await seguir(juego);
  verificar(terminados.length > 0 && terminados.every((t) => /Buenos Aires/.test(t.torneo)) && juego._partida().usuario.historial.viajes.length === viajes + 1 && !vistos.some((f) => f.tipo === 'torneosDeAfuera'), `lo juega en vivo y paga el viaje (${terminados.length} partidos)`);

  const afuera = figura({ nivel: 60, semana: 26 });
  juego = await abrir(afuera, { partidosEnVivo: 'ninguno' });
  await juego.enviar({ tipo: 'anotarseAfuera', id: 'contender-26' });
  const antes = juego._partida().usuario.historial.viajes.length;
  const aviso = (await frenosDe(juego)).find((f) => f.tipo === 'torneosDeAfuera');
  verificar(aviso?.datos.avisos[0].motivo === 'cuadroLleno' && juego._partida().usuario.historial.viajes.length === antes, `si no entra, no paga y le dice por qué ("${aviso?.texto}")`);

  juego = await abrir(figura({ nivel: 95, semana: 28 }), { partidosEnVivo: 'ninguno' });
  await juego.enviar({ tipo: 'anotarseAfuera', id: 'contender-28' });
  const campamento = await juego.enviar({ tipo: 'campamento', tipoDeCampamento: 'tecnico' });
  const conCampamento = await juego.enviar({ tipo: 'anotarseAfuera', id: 'contender-28' });
  const ocupado = (await frenosDe(juego)).find((f) => f.tipo === 'torneosDeAfuera');
  verificar(campamento.ok && !conCampamento.ok && ocupado?.datos.avisos[0].motivo === 'ocupado', `con un campamento no va, y le avisa ("${ocupado?.texto}")`);

  // Los que tenían el mismo id: anotarse a uno no lo mete en el otro.
  const rio = figura({ nivel: 85, edad: 14, semana: 23 });
  juego = await abrir(rio, { partidosEnVivo: 'ninguno' });
  await juego.enviar({ tipo: 'anotarseAfuera', id: 'youthContender-23-europa' });
  await frenosDe(juego);
  const [viaje, ...mas] = juego._partida().usuario.historial.viajes;
  verificar(viaje?.destino === 'otroContinente' && !mas.length, `va al que eligió y a ninguno más (${viaje?.evento})`);
  juego = await abrir((() => { const q = figura({ semana: 28 }); q.usuario.tmt = { perfil: 'soloTmt', rating: 900 }; return q; })());
  const noFederado = await ver(juego);
  verificar(!noFederado.disponible && noFederado.motivo && !(await juego.enviar({ tipo: 'anotarseAfuera', id: 'contender-28' })).ok, `sin federarse no se puede ("${noFederado.motivo}")`);
}

console.log('\n5. Un ranking mejor ayuda');
{
  const p = figura({ nivel: 90, semana: 26 });
  const chance = () => chanceDeEntrar(mirarElCircuito(p), torneoPorId('contender-26'), 'mayores').chance;
  const antes = chance();
  p.mundo.internacional.ranking.puestos.mayores[p.usuario.id] = 40;
  verificar(chance() > antes && chance() > 0.9, `sin puesto ${Math.round(antes * 100)} %, siendo el 40 del mundo ${Math.round(chance() * 100)} %`);
}

console.log('\n6. Los premios (v0.174.0)');
{
  const cuenta = figura().economia;
  const cobra = (tipo, ronda) => premiosDelCircuito(cuenta, [{ tipo, argentinos: [{ id: 'yo', ronda }] }], 'yo') / premiosDelCircuito(cuenta, [{ tipo: 'contender', argentinos: [{ id: 'yo', ronda: 1 }] }], 'yo');
  verificar(Math.abs(cobra('grandSmash', 1) - 20) < 0.01 && Math.abs(cobra('feeder', 1) - 0.3) < 0.01, 'campeón de un Grand Smash cobra 20 veces un Contender, y de un Feeder menos de un tercio');
  verificar(cobra('contender', 7) === 0 && cobra('contender', null) === 0 && cobra('youthContender', 1) === 0 && cobra('mundial', 1) === 0, 'sin llegar a la ronda que paga, en juveniles o por selección no cobra');
  verificar(Object.values(PREMIOS_DEL_CIRCUITO).every((r) => r.every((x, i) => i === 0 || x < r[i - 1])), 'cada ronda paga más que la anterior');
  const juego = crearJuego({ partida: figura({ nivel: 99, semana: 8 }), autoguardar: false });
  const enviar = async (tipo, datos = {}) => juego.enviar({ tipo, ...datos });
  await enviar('ajustes', { partidosEnVivo: 'ninguno' });
  await enviar('anotarseAfuera', { id: 'feeder-8' });
  let { estado } = await enviar('continuar');
  while (estado.freno) ({ estado } = await enviar('responderTodos'));
  const p = juego._partida();
  const suyo = p.usuario.carrera?.torneos ?? p.carrera.torneos;
  const nivel = suyo.find((t) => t.tipo === 'wtt')?.nivel;
  const cobrado = p.economia.semana.ingresos.premios ?? 0;
  const esperado = (PREMIOS_DEL_CIRCUITO.feeder[nivel - 1] ?? 0) * MONEDA.dolar * p.economia.indice;
  verificar(esperado > 0 && Math.abs(cobrado - esperado) <= Math.max(2, esperado * 0.02), `jugado de verdad: llegó a la ronda ${nivel} y cobró ${Math.round(cobrado)} pesos`);
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
