// Revisión de la Selección del lado del jugador (v0.109.0): la lista del selectivo que se cierra unas semanas antes, las reservas, los avisos de la semana y la pantalla
// `seleccion`; y manejar las redes por mensajes: el community manager y romper un contrato con una marca; y jugar el selectivo y el
// Abierto de la República la misma semana (v0.146.0).
// Uso: node pruebas/revisiones/seleccion-del-jugador.js [semilla]
// Qué tiene que dar: todo "ok" y al final "errores 0".
import { crearJuego } from '../../api/juego.js';
import { avanzarSemanaMundo } from '../../engine/mundo.js';
import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { selectivosQueVienen, susSelecciones, torneosConLaSeleccion } from '../../engine/carrera/seleccionDelJugador.js';
import { CATEGORIAS, convocatoriaDe, jugadoresArgentinos, semanaDeLaConvocatoria, semanaDelSelectivo } from '../../engine/internacional/seleccion.js';
import { torneosContinentalesDelAnio } from '../../engine/internacional/continental.js';
import { noIrConLaSeleccion } from '../../api/jugador.js';
import { sinTorneosPropios } from '../../engine/carrera/inscripciones.js';
import { avisoQueNoVa } from '../../engine/internacional/seleccion.js';
import { precio } from '../../engine/economia/cuenta.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { CATEGORIAS_SELECCION, SELECTIVOS } from '../../data/internacional/seleccion.js';
import { SELECCION_DEL_JUGADOR } from '../../data/seleccionDelJugador.js';
import { REDES, SPONSORS } from '../../data/redes.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 3);

/** Una partida de un adolescente con los atributos subidos `extra` puntos (con mucho, entra a la Selección; con poco, no). */
function adolescente(extra, edad = 15) {
  const p = crearPartida({ semilla, arranque: 'deAdolescente', edad });
  for (const k of Object.keys(p.usuario.atributos)) p.usuario.atributos[k] += extra;
  for (const k of Object.keys(p.usuario.techos)) p.usuario.techos[k] = Math.max(p.usuario.techos[k], p.usuario.atributos[k] + 2);
  p.economia.saldo = 3e7;
  return p;
}
const sano = (p) => { p.usuario.estado.lesion = null; p.usuario.estado.estres = 20; };
const semana = (p, decisiones = {}) => { sano(p); return jugarSemana(p, decisiones); };
const hastaLaSemana = (p, n, cadaSemana = () => {}) => { while (p.mundo.semana < n) cadaSemana(semana(p)); };
const avisosDe = (r) => r.frenos.find((f) => f.tipo === 'seleccion')?.avisos ?? [];
const sinHuecos = (textos) => textos.every((t) => t && !/[{}]|undefined|null|NaN/.test(t));
const textos = [];

console.log('1. La lista se cierra antes y no cambia');
const p = adolescente(45);
const { sexo } = p.usuario;
const cierra = semanaDeLaConvocatoria('sub19'), juega = semanaDelSelectivo('sub19');
const antes = selectivosQueVienen(p);
verificar(juega - cierra === SELECTIVOS.semanasDeAnticipacion && antes.map((s) => s.categoria).join() === 'sub19,mayores' && antes[0].estado === 'abierta', `ve los selectivos de su edad, con la lista abierta: ${antes[0].texto}`);
textos.push(...antes.map((s) => s.texto));
hastaLaSemana(p, cierra);
verificar(convocatoriaDe(p.mundo, 'sub19', sexo) === null, 'hasta esa semana no hay lista');
const avisos = avisosDe(semana(p));
const lista = convocatoriaDe(p.mundo, 'sub19', sexo);
verificar(lista.convocados.length === SELECTIVOS.convocados && lista.reservas.length === SELECTIVOS.reservas && new Set([...lista.convocados, ...lista.reservas, ...lista.directos]).size === lista.convocados.length + lista.reservas.length + lista.directos.length,
  `quedan ${lista.convocados.length} convocados y ${lista.reservas.length} reservas, sin repetidos`);
const suyo = avisos.find((a) => a.categoria === 'sub19');
verificar(lista.convocados.includes(p.usuario.id) && /^lista:(porRanking|elegido)$/.test(suyo?.clave), `le avisan que está: ${suyo?.texto}`);
textos.push(...avisos.map((a) => a.texto));
verificar(CATEGORIAS.every((c) => (convocatoriaDe(p.mundo, c, 'm') !== null) === (semanaDeLaConvocatoria(c) < p.mundo.semana)), 'las demás categorías se cierran en su semana');
const copia = desempaquetar(empaquetar(p));
verificar(JSON.stringify(selectivosQueVienen(copia)) === JSON.stringify(selectivosQueVienen(p)), 'guardada y cargada sigue en la lista');

console.log('2. El selectivo');
const deLaLista = JSON.stringify(lista);
hastaLaSemana(p, juega);
verificar(JSON.stringify(convocatoriaDe(p.mundo, 'sub19', sexo)) === deLaLista, 'la lista no cambió');
const lesionado = jugadoresArgentinos(p.mundo).find((j) => j.id === lista.convocados.find((id) => id !== p.usuario.id));
lesionado.estado.lesion = { zona: 'hombro', gravedad: 'grave', semanasRestantes: 20, semanasTotales: 20 };
const faltazo = desempaquetar(empaquetar(p));
const r = semana(p);
const s = r.mundo.selectivos.find((x) => x.categoria === 'sub19' && x.sexo === sexo);
const posibles = [...lista.convocados, ...lista.reservas];
verificar(!s.convocados.includes(lesionado.id) && s.convocados.every((id) => posibles.includes(id)) && s.convocados.some((id) => lista.reservas.includes(id)), 'el que se lesionó no va y entra una reserva');
const fin = avisosDe(r).find((a) => a.clave.startsWith('selectivo:'));
const esperado = s.titulares.includes(p.usuario.id) ? 'titular' : s.suplentes.includes(p.usuario.id) ? 'suplente' : 'afuera';
verificar(fin?.clave === `selectivo:${esperado}`, `le dicen cómo quedó: ${fin?.texto}`);
textos.push(fin?.texto);
const noFue = avisosDe(semana(faltazo, { inscripciones: { selectivo: { noVa: ['sub19'] } } })).find((a) => a.clave.startsWith('selectivo:'));
verificar(noFue?.clave === 'selectivo:noJugo' && /Avisaste/.test(noFue.texto), `si avisa que no va, también: ${noFue?.texto}`);
textos.push(noFue?.texto);

console.log('3. Los torneos a los que lo lleva');
verificar(esperado === 'titular' && susSelecciones(p).some((x) => x.anio === p.mundo.anio + 1 && x.categoria === 'sub19' && x.titular), 'es titular de la Selección del año que viene');
const vienen = torneosConLaSeleccion(p);
verificar(vienen.some((t) => t.clave === 'sudamericanoJuvenil' && t.estado === 'va' && t.anio === p.mundo.anio + 1) && vienen.every((t, i) => i === 0 || t.faltan >= vienen[i - 1].faltan), `los ve con tiempo: ${vienen.map((t) => `${t.torneo} (${t.estado}, faltan ${t.faltan})`).join('; ')}`);
textos.push(...vienen.map((t) => t.texto));
p.usuario.estado.lesion = { zona: 'hombro', gravedad: 'media', semanasRestantes: 4, semanasTotales: 4 };
verificar(torneosConLaSeleccion(p).find((t) => t.clave === 'sudamericanoJuvenil').estado === 'lesionado', 'lesionado, le dicen que lo esperan');
const anioDelTorneo = p.mundo.anio + 1;
const { semana: semanaDelTorneo } = torneosContinentalesDelAnio(anioDelTorneo).find((t) => t.clave === 'sudamericanoJuvenil');
while (p.mundo.anio < anioDelTorneo) semana(p);
let conQueAnticipacion = null, viajo = false;
while (p.mundo.semana <= semanaDelTorneo) {
  const x = semana(p);
  const a = avisosDe(x).find((y) => y.clave.startsWith('torneo:') && y.texto.includes('Sudamericano Sub-15'));
  if (a) { conQueAnticipacion = semanaDelTorneo - p.mundo.semana; textos.push(a.texto); }
  viajo ||= x.mundo.continentales.some((c) => c.clave === 'sudamericanoJuvenil' && c.viajaron.includes(p.usuario.id));
}
verificar(conQueAnticipacion === SELECCION_DEL_JUGADOR.semanasAntesDelTorneo && viajo, `le avisan ${conQueAnticipacion} semanas antes, una sola vez, y viaja`);

console.log('4. Los que quedan afuera');
{
  const q = adolescente(0);
  hastaLaSemana(q, cierra);
  const conPuesto = (puesto) => {
    const z = desempaquetar(empaquetar(q));
    const tabla = z.mundo.rankingNacional.tablas[`${CATEGORIAS_SELECCION.sub19.rankingNacional}-${z.usuario.sexo}`];
    const sinEl = tabla.filter((f) => f.participante !== z.usuario.id);
    if (puesto) sinEl.splice(puesto - 1, 0, { ...sinEl[puesto - 1], participante: z.usuario.id });
    z.mundo.rankingNacional.tablas[`${CATEGORIAS_SELECCION.sub19.rankingNacional}-${z.usuario.sexo}`] = sinEl;
    return z;
  };
  const cerca = [6, 8, 10, 12, 14, 16, 18, 20].map(conPuesto).find((z) => selectivosQueVienen(z)[0].puesto >= 8), lejos = conPuesto(0);
  const deCerca = avisosDe(semana(cerca)).find((a) => a.categoria === 'sub19'), deLejos = avisosDe(semana(lejos)).find((a) => a.categoria === 'sub19');
  verificar(/^lista:(afuera|reserva)$/.test(deCerca?.clave), `cerca, le avisan con su puesto y el que hacía falta: ${deCerca?.texto}`);
  verificar(!deLejos && selectivosQueVienen(lejos)[0].estado === 'afuera', 'lejos no lo molestan, pero lo ve en la pantalla');
  textos.push(deCerca?.texto, ...selectivosQueVienen(lejos).map((x) => x.texto));
}
verificar(sinHuecos(textos), `los ${textos.length} textos están completos`);

console.log('5. La API');
{
  const q = adolescente(45);
  const juego = crearJuego({ partida: q });
  const v = juego.enviar({ tipo: 'ver', pantalla: 'seleccion' }).datos;
  verificar(v.selectivos.length === 2 && v.selectivos[0].categoria.nombre === 'Sub-19' && v.selectivos[0].cuando.semana === juega && Array.isArray(v.torneos) && v.lugares.convocados === 8, `la pantalla: ${JSON.stringify(v.selectivos[0])}`);
}

console.log('6. Avisar que no va (v0.133.0)');
{
  const abrir = (q) => { const juego = crearJuego({ partida: q, autoguardar: false }); return { juego, q, ver: () => juego.enviar({ tipo: 'ver', pantalla: 'seleccion' }).datos, avisar: (clave, noVa) => juego.enviar({ tipo: 'noIrConLaSeleccion', clave, noVa }) }; };
  const convocado = adolescente(45);
  hastaLaSemana(convocado, juega);
  const copiaDe = (q) => desempaquetar(empaquetar(q));
  /** Juega la semana con lo decidido, contestando todo con lo que viene por defecto. */
  const jugar = ({ juego }) => {
    juego.enviar({ tipo: 'ajustes', partidosEnVivo: 'ninguno' });
    juego.enviar({ tipo: 'continuar' });
    return juego;
  };
  const a = abrir(copiaDe(convocado));
  const suyo = () => a.ver().selectivos.find((x) => x.clave === 'selectivo-sub19');
  verificar(suyo().noVa === false && a.ver().selectivos.find((x) => x.clave === 'selectivo-mayores').noVa === null && a.ver().torneos.every((t) => t.noVa === null), 'solo se puede avisar en lo que se juega esta semana');
  a.juego.enviar({ tipo: 'decidir', decision: { inscripciones: { tmt: { torneoId: 'uno' }, internacional: { torneos: ['x'] } } } });
  verificar(a.avisar('selectivo-sub19').ok && suyo().noVa === true && /Avisaste/.test(suyo().texto), `avisa: "${suyo().texto}"`);
  verificar(a.avisar('selectivo-sub19', false).ok && suyo().noVa === false, 'y puede volver atrás');
  verificar(!a.avisar('selectivo-mayores').ok && !a.avisar('sudamericanoJuvenil').ok && !a.avisar('selectivo-sub19', 'si').ok, 'lo de otra semana, no');

  // Las demás decisiones quedan como estaban.
  const decisiones = { inscripciones: { tmt: { torneoId: 'uno' }, internacional: { torneos: ['x'] } }, pedido: 'algo' };
  const antes = JSON.stringify(decisiones);
  noIrConLaSeleccion(a.q, decisiones, { clave: 'selectivo-sub19' });
  const con = structuredClone(decisiones);
  noIrConLaSeleccion(a.q, decisiones, { clave: 'selectivo-sub19', noVa: false });
  verificar(con.inscripciones.tmt.torneoId === 'uno' && con.inscripciones.internacional.torneos[0] === 'x' && con.inscripciones.selectivo.noVa.join() === 'sub19' && JSON.stringify(decisiones) === antes, 'no borra las otras inscripciones, y al volver atrás queda todo igual');

  a.avisar('selectivo-sub19');
  jugar(a);
  const delMundo = a.q.mundo.internacional.seleccion.selectivos.findLast((x) => x.categoria === 'sub19' && x.sexo === sexo);
  verificar(!delMundo.convocados.includes(a.q.usuario.id) && delMundo.convocados.length === SELECTIVOS.convocados, 'no lo juega y el lugar lo ocupa otro');

  // Con un campamento la misma semana, el aviso sigue valiendo.
  const enCampamento = copiaDe(convocado);
  const r2 = semana(enCampamento, { campamento: 'tecnico', inscripciones: { selectivo: { noVa: ['sub19'] }, tmt: { torneoId: 'uno' } } });
  verificar(r2.mundo.selectivos.every((x) => !x.convocados.includes(enCampamento.usuario.id)), 'también si esa semana se va de campamento');
  verificar(JSON.stringify(sinTorneosPropios({ tmt: {}, grandSlam: true, ligaEquipos: { x: 1 }, selectivo: { noVa: ['sub19'] }, europa: { mercado: { acepta: 'o' } }, internacional: { torneos: ['x'], noViaja: true } })) === JSON.stringify({ ligaEquipos: { x: 1 }, selectivo: { noVa: ['sub19'] }, europa: { mercado: { acepta: 'o' } }, internacional: { noViaja: true } }), 'el curso y el campamento sacan los torneos propios y nada más');

  // Un chico puede tener varios selectivos la misma semana: avisa en cada uno.
  verificar(avisoQueNoVa({ noVa: ['sub13'] }, 'sub13') && !avisoQueNoVa({ noVa: ['sub13'] }, 'sub15') && avisoQueNoVa({ noVa: true }, 'sub15') && !avisoQueNoVa(undefined, 'sub15'), 'cada categoría por separado');

  // Un torneo con la Selección.
  const titular = copiaDe(p);
  titular.usuario.estado.lesion = null;
  const anio = titular.mundo.anio + (titular.mundo.semana > semanaDelTorneo ? 1 : 0);
  while (titular.mundo.anio < anio || titular.mundo.semana < semanaDelTorneo) semana(titular);
  sano(titular);
  const suTorneo = torneosConLaSeleccion(titular).find((t) => t.faltan === 0);
  if (!suTorneo) verificar(false, 'tiene un torneo con la Selección esa semana');
  else {
    const b = abrir(titular);
    verificar(b.avisar(suTorneo.clave).ok && b.ver().torneos.find((t) => t.clave === suTorneo.clave).noVa === true, `a un torneo: "${b.ver().torneos.find((t) => t.clave === suTorneo.clave).texto}"`);
    jugar(b);
    const fue = b.q.mundo.internacional.continentales.findLast((c) => c.clave === suTorneo.clave);
    verificar(fue && !JSON.stringify(fue.viajaron ?? []).includes(b.q.usuario.id), 'y no viaja');
  }
}

console.log('7. Community manager y contratos con marcas');
for (const etapa of ['jugador', 'entrenador']) {
  const q = crearPartida({ semilla, arranque: 'deGrande', edad: 30 });
  if (etapa === 'entrenador') { retirarse(q); }
  q.ofertasPendientes.entrenador = [];
  q.economia.saldo = 5e6;
  q.economia.indice = 1.5;
  q.redes.contratos.push({ id: 'sp-x', marca: 'Pampa Sport', escalon: 'comercio', pagoSemanal: 20000, semanas: 52, publicaciones: 1, famaAlFirmar: 5, hechas: 0, semanaDelCiclo: 0, semanasRestantes: 40, faltas: 0, desde: { anio: 2027, semana: 1 } });
  const juego = crearJuego({ partida: q });
  const ver = () => juego.enviar({ tipo: 'ver', pantalla: 'redes' }).datos;
  const v = ver();
  verificar(v.contratacion.puedeContratar && v.contratacion.sueldoSemanal.valor === precio(q.economia, REDES.communityManager.sueldoSemanal), `de ${etapa} ve lo que cuesta: ${v.contratacion.sueldoSemanal.texto} por semana`);
  verificar(juego.enviar({ tipo: 'communityManager', contratar: true }).ok && ver().contratacion.tiene && /Ya tenés/.test(juego.enviar({ tipo: 'communityManager' }).motivo), 'lo contrata, y no dos veces');
  verificar(juego.enviar({ tipo: 'communityManager', contratar: false }).ok && !ver().contratacion.tiene && !juego.enviar({ tipo: 'communityManager', contratar: false }).ok, 'y lo despide');
  const contrato = v.contratosVigentes[0];
  verificar(contrato.multaPorRomperlo.valor === 20000 * 1.5 * SPONSORS.multaPorRescindir && contrato.pagoSemanal === '$ 30.000' && contrato.puedeRomperlo, `romper el contrato cuesta ${contrato.multaPorRomperlo.texto}`);
  q.economia.saldo = 1000;
  verificar(/multa/.test(ver().contratosVigentes[0].motivo) && !juego.enviar({ tipo: 'romperContrato', id: 'sp-x' }).ok && /plata/.test(ver().contratacion.motivo), 'sin plata no puede ninguna de las dos, y dice por qué');
  q.economia.saldo = 5e6;
  verificar(juego.enviar({ tipo: 'romperContrato', id: 'sp-x' }).ok && Math.round(5e6 - q.economia.saldo) === contrato.multaPorRomperlo.valor && !ver().contratosVigentes.length && !juego.enviar({ tipo: 'romperContrato', id: 'sp-x' }).ok, 'lo rompe, paga la multa y ya no está');
}
{
  const q = adolescente(0, 13);
  verificar(/16/.test(crearJuego({ partida: q }).enviar({ tipo: 'ver', pantalla: 'redes' }).datos.contratacion.motivo), 'un chico todavía no puede, y dice desde qué edad');
}

console.log('8. El selectivo y el Abierto de la República, la misma semana');
{
  const q = adolescente(25); q.usuario.edad = 13; q.usuario.tmt.perfil = null; const cuando = semanaDelSelectivo('sub15'); hastaLaSemana(q, cuando); sano(q);
  const j = crearJuego({ partida: q, autoguardar: false }); const torneo = () => j.enviar({ tipo: 'ver', pantalla: 'inscripciones' }).datos.torneos.find((t) => t.tipo === 'abiertoRepublica');
  const suyo = selectivosQueVienen(q).find((s) => s.faltan === 0 && ['porRanking', 'elegido'].includes(s.estado));
  verificar(Boolean(suyo) && torneo().puedeAnotarse && /llegás a los dos/.test(torneo().advertencia), `convocado a ${suyo?.categoria}, el Abierto le dice: "${torneo().advertencia}"`);
  j.enviar({ tipo: 'noIrConLaSeleccion', clave: suyo.clave }); verificar(!/selectivo/.test(torneo().advertencia ?? ''), 'si avisa que no va al selectivo, ya no'); j.enviar({ tipo: 'noIrConLaSeleccion', clave: suyo.clave, noVa: false });
  const fueYVolvio = desempaquetar(empaquetar(q)); const { mundo, usuario, azar } = fueYVolvio;
  const r = avanzarSemanaMundo(mundo, azar, { jugadorUsuario: usuario, inscripcionesUsuario: { abiertoRepublica: { categorias: ['sub15', 'tc'] } } });
  const abierto = r.torneosAbiertos.find((t) => t.tipo === 'abiertoRepublica'); const enElSelectivo = new Set(r.selectivos.flatMap((s) => s.jugaron)); const enElAbierto = new Set(abierto.competencias.flatMap((c) => (c.posiciones ?? []).flatMap((x) => x.ids)));
  verificar(enElSelectivo.has(usuario.id) && enElAbierto.has(usuario.id), 'juega los dos');
  const todos = [...mundo.jugadores, ...Object.values(mundo.padrones).flatMap((x) => x.jugadores)]; const sanos = [...enElSelectivo].filter((id) => { const x = todos.find((y) => y.id === id); return x && !x.estado.lesion; });
  const fueron = sanos.filter((id) => enElAbierto.has(id)).length; verificar(sanos.length > 30 && fueron / sanos.length > 0.9, `y los demás también: ${fueron} de ${sanos.length}`);
}

console.log(`\nerrores ${errores}`);
process.exitCode = errores ? 1 : 0;
