// Revisión del guardado con la sesión (v0.60.1): un partido en vivo a medias (del jugador o del banco del entrenador) y las decisiones
// de la semana que todavía no se jugó se guardan con la partida (formato 14) y se retoman al cargar.
// Uso: node pruebas/revisiones/api-guardado-en-vivo.js [semilla]
// Qué tiene que dar: todo "ok" y al final "errores 0". Lo que más importa: guardar a mitad de partido, cargar en otro juego y seguir con
// las mismas respuestas da exactamente lo mismo que un juego que nunca guardó (mismos partidos, mismos puntos, misma ficha al final).
import { crearJuego } from '../../api/juego.js';
import { partidaDeMuestra } from '../../api/partidaDeMuestra.js';
import { ROLES } from '../../data/entrenador.js';
import { crearGuardado } from '../../guardado/guardado.js';
import { crearAlmacenEnMemoria } from '../../guardado/almacen.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 7);

/** Contesta según lo que se ve en el freno (no según cuántas respuestas van): así un juego retomado contesta igual que el de control. */
const contestar = (f) => {
  const claves = f.opciones.map((o) => o.clave).filter((c) => c !== 'simular');
  const texto = `${f.titulo}${JSON.stringify(f.datos.decision.situacion ?? {})}`;
  let h = 7;
  for (let i = 0; i < texto.length; i++) h = (h * 31 + texto.charCodeAt(i)) % 100003;
  return claves[h % claves.length];
};

/** Un juego nuevo del jugador listo para jugar partidos en vivo. */
async function juegoDelJugador(guardado, nivel) {
  const juego = crearJuego({ guardado, autoguardar: false });
  await juego.enviar({ tipo: 'ajustes', partidosEnVivo: 'todos', intervencion: nivel });
  await juego.enviar({ tipo: 'nuevaPartida', semilla, arranque: 'deAdolescente', familia: 'media' });
  return juego;
}

/** Juega semanas hasta el primer freno de partido en vivo. */
async function hastaElPrimerPartido(juego, preparar = (j) => j.enviar({ tipo: 'decidir', automatico: true })) {
  let estado = (await juego.enviar({ tipo: 'estado' })).estado;
  for (let i = 0; i < 200; i++) {
    if (estado.estado === 'frenoPendiente' && estado.freno.tipo === 'partidoEnVivo') return estado;
    if (estado.estado === 'frenoPendiente') estado = (await juego.enviar({ tipo: 'responder', freno: estado.freno.id, clave: 'porDefecto' })).estado;
    else { await preparar(juego); estado = (await juego.enviar({ tipo: 'continuar' })).estado; }
  }
  throw new Error('No apareció un partido en vivo');
}

/**
 * Contesta los frenos de partido hasta que la semana pasa (o `hasta` respuestas), anotando todo lo que se vio.
 * @returns {{ vistos: Array, puntos: Array, terminados: Array, estado: object, contestadas: number }}
 */
async function seguir(juego, estado, { hasta = Infinity, anotado = null } = {}) {
  const nota = anotado ?? { vistos: [], puntos: [], terminados: [], contestadas: 0 };
  while (estado.estado === 'frenoPendiente' && nota.contestadas < hasta) {
    const f = estado.freno;
    if (f.tipo === 'partidoEnVivo') {
      nota.vistos.push({ tipo: f.datos.decision.tipo, situacion: f.datos.decision.situacion, partido: f.datos.partido?.numero });
      nota.puntos.push(...(f.datos.partido?.puntosNuevos ?? []));
    }
    const clave = f.tipo === 'partidoEnVivo' ? contestar(f) : 'porDefecto';
    const r = await juego.enviar({ tipo: 'responder', freno: f.id, clave });
    if (!r.ok) throw new Error(r.motivo);
    if (f.tipo === 'partidoEnVivo') nota.contestadas += 1;
    if (r.partidoTerminado) { nota.puntos.push(...r.partidoTerminado.puntosNuevos); nota.terminados.push({ ...r.partidoTerminado, puntosNuevos: undefined }); }
    estado = r.estado;
  }
  return { ...nota, estado };
}

const fotoFinal = async (juego, pantalla) => JSON.stringify({ estado: (await juego.enviar({ tipo: 'estado' })).estado, pantalla: (await juego.enviar({ tipo: 'ver', pantalla })).datos });
const sinId = (vistos) => JSON.stringify(vistos);

console.log('1. El jugador: guardar a mitad de partido, cargar y seguir');
for (const nivel of ['puntosImportantes', 'todo']) {
  // Control: un juego que nunca guarda, para saber cuántas decisiones tiene el primer partido y cómo termina la semana.
  const control = await juegoDelJugador(null, nivel);
  const inicio = await hastaElPrimerPartido(control);
  const completo = await seguir(control, inicio);
  const total = completo.vistos.filter((v) => v.partido === 1).length;
  const finalControl = await fotoFinal(control, 'fichaJugador');
  verificar(total >= 4 && completo.terminados.length >= 1, `[${nivel}] el partido de control tiene ${total} decisiones y termina`);

  for (const donde of [0, Math.floor(total / 2), total - 2]) {
    const almacen = crearAlmacenEnMemoria();
    const guardado = crearGuardado({ almacen });
    const a = await juegoDelJugador(guardado, nivel);
    const estadoA = await hastaElPrimerPartido(a);
    const nota = await seguir(a, estadoA, { hasta: donde });
    const antes = (await a.enviar({ tipo: 'estado' })).estado;
    const guardo = await a.enviar({ tipo: 'guardar', ranura: 'manual1' });
    verificar(guardo.ok, `[${nivel}] se puede guardar con el partido a medias (después de ${donde} respuestas)`);

    const b = crearJuego({ guardado, autoguardar: false });
    const cargo = await b.enviar({ tipo: 'cargar', ranura: 'manual1' });
    const estadoB = cargo.estado;
    verificar(cargo.ok && estadoB.estado === 'frenoPendiente' && estadoB.freno.tipo === 'partidoEnVivo', `[${nivel}] al cargar vuelve a la misma decisión pendiente`);
    verificar(JSON.stringify(estadoB.freno.datos.decision) === JSON.stringify(antes.freno.datos.decision) && estadoB.freno.datos.partido.numero === antes.freno.datos.partido.numero, `[${nivel}] la decisión que se ve es idéntica`);
    const vistosA = nota.puntos.concat(antes.freno.datos.partido.puntosNuevos);
    verificar(JSON.stringify(estadoB.freno.datos.partido.puntosNuevos) === JSON.stringify(vistosA.filter((p) => p.id.startsWith('1.'))), `[${nivel}] al retomar llegan de nuevo todos los puntos jugados (${estadoB.freno.datos.partido.puntosNuevos.length})`);

    // Los dos siguen con las mismas respuestas hasta el final de la semana.
    const restoA = await seguir(a, antes, { anotado: { vistos: [], puntos: [], terminados: [], contestadas: 0 } });
    const restoB = await seguir(b, estadoB);
    verificar(sinId(restoA.vistos) === sinId(restoB.vistos), `[${nivel}] las decisiones que siguen son las mismas`);
    verificar(JSON.stringify(restoA.terminados) === JSON.stringify(restoB.terminados) && restoB.terminados.length >= 1, `[${nivel}] el partido termina igual`);
    // Lo que llega después de la decisión pendiente: sin los puntos que ya traía el freno en cada juego.
    const puntosA = restoA.puntos.map((p) => p.id).filter((id) => !antes.freno.datos.partido.puntosNuevos.some((p) => p.id === id));
    const puntosB = restoB.puntos.map((p) => p.id).filter((id) => !estadoB.freno.datos.partido.puntosNuevos.some((p) => p.id === id));
    verificar(JSON.stringify(puntosA) === JSON.stringify(puntosB), `[${nivel}] los puntos que faltaban llegan iguales y sin repetirse`);
    const fa = await fotoFinal(a, 'fichaJugador'), fb = await fotoFinal(b, 'fichaJugador');
    verificar(fa === fb, `[${nivel}] la semana cierra igual: misma fecha y misma ficha`);
    verificar(fa === finalControl, `[${nivel}] y es lo mismo que un juego que nunca guardó`);
  }
}

console.log('\n2. Autoguardado al empezar cada set');
{
  const almacen = crearAlmacenEnMemoria();
  const guardado = crearGuardado({ almacen });
  const juego = crearJuego({ guardado, autoguardar: true });
  await juego.enviar({ tipo: 'ajustes', partidosEnVivo: 'todos', intervencion: 'clave' });
  await juego.enviar({ tipo: 'nuevaPartida', semilla, arranque: 'deAdolescente', familia: 'media' });
  let estado = await hastaElPrimerPartido(juego);
  const antesDeJugar = Object.keys(await almacen.listar()).length;
  let avisos = 0, sets = new Set();
  while (estado.estado === 'frenoPendiente' && estado.freno.tipo === 'partidoEnVivo') {
    const f = estado.freno;
    if (f.datos.decision.situacion?.set !== undefined && f.datos.partido.numero === 1) sets.add(f.datos.decision.situacion.set);
    const r = await juego.enviar({ tipo: 'responder', freno: f.id, clave: contestar(f) });
    if (r.autoguardado) avisos += 1;
    estado = r.estado;
    if (f.datos.partido?.numero > 1 || estado.estado !== 'frenoPendiente') break;
  }
  await juego.esperarGuardado();
  const ranuras = await almacen.listar();
  verificar(avisos >= 1 && avisos <= sets.size + 1, `se autoguarda al empezar sets (${avisos} avisos, ${sets.size} sets en el primer partido)`);
  verificar(Object.keys(ranuras).length > antesDeJugar || avisos > 0, 'quedó una ranura de autoguardado');
  const retomado = crearJuego({ guardado, autoguardar: false });
  const cargado = await retomado.enviar({ tipo: 'cargarUltima' });
  verificar(cargado.ok && cargado.estado.estado === 'frenoPendiente' && cargado.estado.freno.tipo === 'partidoEnVivo', 'cargar el autoguardado vuelve a una decisión del partido');
}

console.log('\n3. Las decisiones de la semana que todavía no se jugó');
{
  const guardado = crearGuardado({ almacen: crearAlmacenEnMemoria() });
  const juegoConDecisiones = async (decidir) => {
    const j = crearJuego({ guardado, autoguardar: false });
    await j.enviar({ tipo: 'ajustes', partidosEnVivo: 'ninguno' });
    await j.enviar({ tipo: 'nuevaPartida', semilla, arranque: 'deAdolescente', familia: 'media' });
    for (let i = 0; i < 40; i++) {
      if (decidir) await j.enviar({ tipo: 'decidir', automatico: true });
      const r = await j.enviar({ tipo: 'continuar' });
      if (r.estado.estado === 'frenoPendiente') await j.enviar({ tipo: 'responderTodos' });
    }
    return j;
  };
  const a = await juegoConDecisiones(true);
  await a.enviar({ tipo: 'decidir', automatico: true });
  const guardo = await a.enviar({ tipo: 'guardar', ranura: 'manual2' });
  const b = crearJuego({ guardado, autoguardar: false });
  await b.enviar({ tipo: 'ajustes', partidosEnVivo: 'ninguno' });
  const cargo = await b.enviar({ tipo: 'cargar', ranura: 'manual2' });
  verificar(guardo.ok && cargo.ok, 'guardar y cargar con decisiones tomadas y sin jugar la semana');
  const ra = await a.enviar({ tipo: 'continuar' });
  const rb = await b.enviar({ tipo: 'continuar' });
  // El id de un freno (`f25`) es un contador de la sesión del API, no del juego: se compara sin él (antes coincidía de casualidad).
const sinIdDeFreno = (e) => JSON.stringify(e, (k, v) => (k === 'id' && typeof v === 'string' && /^f\d+$/.test(v) ? undefined : v));
  verificar(ra.ok && rb.ok && sinIdDeFreno(ra.estado) === sinIdDeFreno(rb.estado), 'sin volver a decidir, la semana se juega igual que si no se hubiera guardado (sin contar el número de id del freno, que es de la sesión)');
  const c = crearJuego({ guardado, autoguardar: false });
  await c.enviar({ tipo: 'ajustes', partidosEnVivo: 'ninguno' });
  await c.enviar({ tipo: 'cargar', ranura: 'manual2' });
  const vieja = await juegoConDecisiones(false);
  const rc = await vieja.enviar({ tipo: 'continuar' });
  console.log(`   info ¿decidir cambia lo que pasa? ${JSON.stringify(rc.estado) !== JSON.stringify(ra.estado) ? 'sí' : 'no en esta semana'}`);
}

console.log('\n4. El entrenador: partido del banco a medias');
{
  const acciones = ROLES.ayudante.accionesPorSemana;
  ROLES.ayudante.accionesPorSemana = 6;
  try {
    const prepararBanco = async (j) => { await j.enviar({ tipo: 'decidir', automatico: true }); await j.enviar({ tipo: 'presencia', importantes: true }); };
    const nuevo = (guardado) => { const j = crearJuego({ partida: partidaDeMuestra(5, 40), guardado, autoguardar: false }); j.enviar({ tipo: 'ajustes', partidosEnVivo: 'importantes' }); return j; };
    const control = nuevo(null);
    const inicio = await hastaElPrimerPartido(control, prepararBanco);
    const completo = await seguir(control, inicio);
    const finalControl = await fotoFinal(control, 'inicio');
    verificar(completo.vistos.length >= 2, `el control del banco tiene ${completo.vistos.length} pausas`);
    for (const donde of [0, Math.max(1, Math.floor(completo.vistos.length / 2))]) {
      const guardado = crearGuardado({ almacen: crearAlmacenEnMemoria() });
      const a = nuevo(guardado);
      const estadoA = await hastaElPrimerPartido(a, prepararBanco);
      await seguir(a, estadoA, { hasta: donde });
      const antes = (await a.enviar({ tipo: 'estado' })).estado;
      verificar((await a.enviar({ tipo: 'guardar', ranura: 'manual1' })).ok, `se guarda con el banco a medias (después de ${donde} pausas)`);
      const b = nuevo(guardado);
      const cargo = await b.enviar({ tipo: 'cargar', ranura: 'manual1' });
      verificar(cargo.ok && cargo.estado.estado === 'frenoPendiente' && JSON.stringify(cargo.estado.freno.datos.decision) === JSON.stringify(antes.freno.datos.decision), 'al cargar vuelve a la misma pausa');
      const restoA = await seguir(a, antes, { anotado: { vistos: [], puntos: [], terminados: [], contestadas: 0 } });
      const restoB = await seguir(b, cargo.estado);
      verificar(sinId(restoA.vistos) === sinId(restoB.vistos), 'las pausas que siguen son las mismas');
      const fa = await fotoFinal(a, 'inicio'), fb = await fotoFinal(b, 'inicio');
      verificar(fa === fb && fa === finalControl, 'la semana cierra igual que si nunca se hubiera guardado');
    }
  } finally {
    ROLES.ayudante.accionesPorSemana = acciones;
  }
}

console.log('\n5. Lo que no se puede o no sale bien');
{
  const guardado = crearGuardado({ almacen: crearAlmacenEnMemoria() });
  const a = await juegoDelJugador(guardado, 'clave');
  const estado = await hastaElPrimerPartido(a);
  verificar((await a.enviar({ tipo: 'exportar' })).ok, 'se puede exportar con el partido a medias');
  const exportado = await a.enviar({ tipo: 'exportar' });
  const b = crearJuego({ guardado, autoguardar: false });
  const imp = await b.enviar({ tipo: 'importar', base64: exportado.base64 });
  verificar(imp.ok && imp.estado.estado === 'frenoPendiente' && imp.estado.freno.tipo === 'partidoEnVivo', 'importar la copia de seguridad vuelve al partido');
  verificar(!(await b.enviar({ tipo: 'ajustes', intervencion: 'todo' })).ok, 'con el partido retomado tampoco se cambian los ajustes');

  // Un bloque que ya no repite igual: error claro y la partida queda al empezar la semana.
  await a.enviar({ tipo: 'guardar', ranura: 'manual1' });
  const cruda = await guardado.cargar('manual1');
  cruda.sesionGuardada.enVivo.partidos[0].huella = 'x';
  cruda.sesionGuardada.enVivo.partidos[0].terminado = true;
  cruda.sesionGuardada.enVivo.partidos[0].respuestas = cruda.sesionGuardada.enVivo.partidos[0].respuestas.slice(0, 1);
  await guardado.guardarEn('manual2', cruda);
  const c = crearJuego({ guardado, autoguardar: false });
  const malo = await c.enviar({ tipo: 'cargar', ranura: 'manual2' });
  verificar(!malo.ok && /partido guardado/.test(malo.motivo), `un partido guardado que no repite igual da error claro (${(malo.motivo ?? '').slice(0, 70)}…)`);
  const despues = (await c.enviar({ tipo: 'estado' })).estado;
  verificar(despues.estado === 'decidiendoSemana', 'y la partida queda lista para decidir esa semana, sin el partido');
  verificar((await c.enviar({ tipo: 'continuar' })).ok, 'y se puede seguir jugando');
  verificar(estado.estado === 'frenoPendiente', 'sanity del primer freno');
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
