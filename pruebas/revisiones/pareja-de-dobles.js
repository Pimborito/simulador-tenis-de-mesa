// Revisión de la pareja de dobles del usuario (v0.88.0): engine/carrera/parejaDeDobles.js, engine/nacional/torneoAbierto.js y api/vistas/parejaDeDobles.js.
// Uso: node pruebas/revisiones/pareja-de-dobles.js [semilla]
// Qué tiene que dar: todo "ok" y al final "errores 0". Mira a quiénes se puede invitar y cuánto aceptan, que con pareja se anoten y jueguen juntos (y que sin
// pareja no cambie nada), que avise cuando el compañero no puede ir, que la pareja se corte cuando corresponde, y el guardado y los partidos en vivo.
import { crearAzar } from '../../engine/azar.js';
import { crearPartida } from '../../engine/carrera/partida.js';
import { candidatosAPareja, invitarPareja, cortarPareja, companeroDelUsuario, cerrarSemanaDeLaPareja } from '../../engine/carrera/parejaDeDobles.js';
import { jugarTorneoAbierto, compartenDobles } from '../../engine/nacional/torneoAbierto.js';
import { partidosJuntos } from '../../engine/dobles.js';
import { nivelGeneral } from '../../engine/jugador.js';
import { crearJuego } from '../../api/juego.js';
import { PAREJA_DE_DOBLES as P } from '../../data/parejaDeDobles.js';
import { argumento } from './comun.js';
import * as comun from './enVivoComun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 3);
const { copia } = comun;
const abierto = (op) => comun.enElAbierto({ semilla, ...op });
const ELECCION = { categorias: ['tc'], dobles: true };

/** Le pone una pareja a la fuerza (para mirar lo que viene después). */
function emparejar(p, j) {
  p.usuario.dobles = { pareja: { companeroId: j.id, desde: { anio: p.mundo.anio, semana: p.mundo.semana }, ultima: p.mundo.anio * 52 + p.mundo.semana, torneos: 0 }, negativas: {} };
  return j;
}
const elegible = (p, i = 0) => candidatosAPareja(p).filter((c) => c.jugador.estado.cansancio < 60 && !c.jugador.estado.lesion)[i].jugador;
const jugarElTorneo = (p, inscripcion = ELECCION, op = {}) => jugarTorneoAbierto({ tipo: 'abiertoRepublica', mundo: p.mundo, azar: p.azar, jugadorUsuario: p.usuario, inscripcionUsuario: inscripcion, ...op });
const companerosDe = (r, id) => new Set(r.partidosDelUsuario.filter((x) => x.modalidad === 'dobles').flatMap((x) => x.partidos).map((x) => (x.aIds.includes(id) ? x.aIds : x.bIds).find((y) => y !== id)));

console.log('1. A quiénes puede invitar');
{
  const p = abierto();
  const { usuario } = p;
  const lista = candidatosAPareja(p);
  verificar(lista.length >= 8 && new Set(lista.map((c) => c.jugador.id)).size === lista.length && lista.every(({ jugador: j }) => j.sexo === usuario.sexo && j.id !== usuario.id && compartenDobles(usuario, j, p.mundo.semana)), `son de su rama y comparten categoría (${lista.length})`);
  const conocido = p.mundo.jugadores.find((j) => compartenDobles(usuario, j, p.mundo.semana) && j.sexo === 'm' && !lista.some((c) => c.jugador === j) && j.tmt?.federado !== false && j.federacion);
  usuario.parejas[conocido.id] = 12; conocido.parejas[usuario.id] = 12;
  verificar(candidatosAPareja(p)[0].jugador === conocido, 'primero, con quien ya jugó');
  const antes = JSON.stringify(p.azar.obtenerEstado());
  candidatosAPareja(p);
  verificar(JSON.stringify(p.azar.obtenerEstado()) === antes, 'mirar la lista no gasta azar');

  // Cuánto aceptan según lo que diga la probabilidad.
  const cuenta = {};
  for (let s = 1; s <= 12; s++) {
    const q = crearPartida({ semilla: s, arranque: 'deGrande', edad: 24, sexo: s % 2 ? 'm' : 'f', familia: 'media' });
    for (const k of Object.keys(q.usuario.atributos)) q.usuario.atributos[k] = 55 + s * 2;
    q.usuario.tmt = { perfil: null };
    for (const c of candidatosAPareja(q)) {
      for (let n = 0; n < 40; n++) {
        q.usuario.dobles = undefined;
        const r = invitarPareja(q, c.jugador.id);
        const x = (cuenta[c.probabilidad.clave] ??= [0, 0]); x[0] += r.acepto ? 1 : 0; x[1] += 1;
        if (!r.ok || !r.texto || /[{}]|undefined/.test(r.texto)) verificar(false, `respuesta rara: ${JSON.stringify(r)}`);
      }
    }
  }
  const parte = Object.fromEntries(Object.entries(cuenta).map(([k, [si, n]]) => [k, si / n]));
  verificar(parte.alta > 0.68 && (parte.media === undefined || (parte.media > 0.33 && parte.media < 0.72)) && (parte.baja === undefined || parte.baja < 0.37), `la probabilidad que se muestra es la real (${Object.entries(parte).map(([k, v]) => `${k} ${Math.round(v * 100)} %`).join(', ')})`);
}

console.log('\n2. Invitar y cortar');
{
  const p = abierto();
  const [a, b] = [elegible(p, 0), elegible(p, 1)];
  const azarQueDiceQue = (si) => ({ ...p.azar, chance: () => si, elegir: (l) => l[0], obtenerEstado: () => p.azar.obtenerEstado() });
  const no = invitarPareja({ ...p, azar: azarQueDiceQue(false) }, a.id);
  verificar(no.ok && !no.acepto && !companeroDelUsuario(p) && !invitarPareja(p, a.id).ok && candidatosAPareja(p).find((c) => c.jugador === a).motivo, `un no se respeta por un tiempo ("${no.texto}" / "${candidatosAPareja(p).find((c) => c.jugador === a).motivo}")`);
  const si = invitarPareja({ ...p, azar: azarQueDiceQue(true) }, b.id);
  verificar(si.acepto && companeroDelUsuario(p) === b && !invitarPareja(p, a.id).ok, `un sí arma la pareja, y hay que cortarla para invitar a otro ("${si.texto}")`);
  verificar(cortarPareja(p).ok && !companeroDelUsuario(p) && !cortarPareja(p).ok && candidatosAPareja(p).find((c) => c.jugador === b).motivo, 'se puede cortar, y el otro no vuelve enseguida');
  p.mundo.anio += 1;
  verificar(candidatosAPareja(p).every((c) => !c.motivo), 'con el tiempo se los puede volver a invitar');
  verificar(!invitarPareja(p, 'nadie').ok, 'alguien que no está en la lista da error');
}

console.log('\n3. En el torneo');
{
  const base = abierto();
  const huella = (r) => JSON.stringify(r.competencias.map((c) => c.podio));
  const [x, y] = [copia(base), copia(base)];
  y.usuario.dobles = { pareja: null, negativas: { nadie: 5 } };
  verificar(huella(jugarElTorneo(x)) === huella(jugarElTorneo(y)), 'sin pareja, el torneo es el mismo de siempre');
  const conParejaPeroSinDobles = copia(base);
  emparejar(conParejaPeroSinDobles, elegible(conParejaPeroSinDobles));
  verificar(huella(jugarElTorneo(copia(base), { categorias: ['tc'] })) === huella(jugarElTorneo(conParejaPeroSinDobles, { categorias: ['tc'] })), 'con pareja pero sin anotarse al dobles, también');

  let juntos = 0; let repetidos = 0; let conIndividual = 0; const total = 12;
  for (let n = 0; n < total; n++) {
    const p = copia(base);
    p.azar = crearAzar(100 + n);
    const j = emparejar(p, elegible(p, n % 5));
    const antes = partidosJuntos(p.usuario, j);
    const r = jugarElTorneo(p);
    const con = companerosDe(r, p.usuario.id);
    if (r.parejaDelUsuario.juntos && con.size === 1 && con.has(j.id) && partidosJuntos(p.usuario, j) > antes) juntos += 1;
    const enDobles = r.competencias.filter((c) => c.modalidad === 'dobles').flatMap((c) => (c.posiciones ?? []).flatMap((z) => z.ids));
    if (new Set(enDobles).size !== enDobles.length) repetidos += 1;
    if (r.competencias.some((c) => c.modalidad === 'individual' && c.posiciones?.some((z) => z.id === j.id || z.ids?.includes(j.id)))) conIndividual += 1;
  }
  verificar(juntos === total && repetidos === 0, `juegan juntos siempre y nadie queda en dos parejas (${juntos} de ${total})`);
  verificar(conIndividual > 0, `el compañero también juega el individual (${conIndividual} de ${total})`);

  const casos = {
    lesion: (p, j) => { j.estado.lesion = { zona: 'hombro', gravedad: 'media', semanasRestantes: 4 }; },
    ocupado: () => {}, cansancio: (p, j) => { j.estado.umbralTorneos = 99; },
    otraCategoria: (p, j) => { for (const k of Object.keys(j.atributos)) j.atributos[k] = 30; },
  };
  for (const [motivo, preparar] of Object.entries(casos)) {
    const p = copia(base);
    const j = emparejar(p, candidatosAPareja(p).map((c) => c.jugador).find((c) => !c.afiliada && c.edad > 24));
    preparar(p, j);
    const r = jugarElTorneo(p, ELECCION, motivo === 'ocupado' ? { ocupados: new Set([j.id]) } : {});
    const avisos = cerrarSemanaDeLaPareja(p, { torneosAbiertos: [r], companero: j });
    verificar(r.parejaDelUsuario.motivo === motivo && !companerosDe(r, p.usuario.id).has(j.id) && companerosDe(r, p.usuario.id).size === 1 && avisos[0]?.motivo === motivo && !/[{}]|undefined/.test(avisos[0].texto), `si no puede (${motivo}), juega con otro y le avisa ("${avisos[0]?.texto}")`);
  }
}

console.log('\n4. Cuándo se termina');
{
  const terminar = (preparar) => {
    const p = abierto();
    const j = emparejar(p, candidatosAPareja(p).map((c) => c.jugador).find((c) => !c.afiliada && c.edad > 24));
    preparar(p, j);
    for (let n = 0; n < 150; n++) { const [aviso] = cerrarSemanaDeLaPareja(p, { torneosAbiertos: [], companero: j }); if (aviso) return { ...aviso, n, sigue: Boolean(companeroDelUsuario(p)) }; }
    return null;
  };
  const bien = (r, motivo) => r?.motivo === motivo && r.termino && !r.sigue && !/[{}]|undefined/.test(r.texto);
  verificar(terminar(() => {}) === null, 'si no pasa nada, sigue');
  const casos = {
    seRetiro: (p, j) => { j.retirado = true; }, sinJugar: (p) => { p.mundo.anio += 1; p.mundo.semana += 1; },
    sinCategoria: (p, j) => { for (const k of Object.keys(j.atributos)) j.atributos[k] = 30; },
    nivel: (p, j) => { for (const k of Object.keys(p.usuario.atributos)) p.usuario.atributos[k] = 67; for (const k of Object.keys(j.atributos)) j.atributos[k] = 95; },
  };
  for (const [motivo, preparar] of Object.entries(casos)) { const r = terminar(preparar); verificar(bien(r, motivo), `${motivo}: "${r?.texto}"`); }
  verificar(P.corta.semanasSinJugar >= 52, 'nunca antes de un año sin jugar: el Abierto es uno por año');
}

console.log('\n5. Con mensajes, en vivo y guardado');
{
  const p = abierto();
  let juego = await comun.empezar(p, { verificar, ajustes: { intervencion: 'plan' } });
  const ver = async (j = juego) => (await j.enviar({ tipo: 'ver', pantalla: 'parejaDeDobles' })).datos;
  await juego.enviar({ tipo: 'inscribir', clave: 'abiertoRepublica', ...ELECCION });
  const v = await ver();
  verificar(v.disponible && !v.pareja && v.candidatos.length >= 8 && v.candidatos.every((c) => c.nombre && c.afiliada && c.probabilidad.texto && c.puedeInvitarse && c.nivel > 0) && JSON.stringify(v) === JSON.stringify(JSON.parse(JSON.stringify(v))) && !/undefined|NaN/.test(JSON.stringify(v)), `la pantalla trae los candidatos (${v.candidatos.length})`);
  verificar(!(await juego.enviar({ tipo: 'invitarPareja' })).ok && !(await juego.enviar({ tipo: 'cortarPareja' })).ok, 'invitar a nadie, o cortar sin pareja, da error');
  let quien = null; const dichos = [];
  for (const c of v.candidatos) { const r = await juego.enviar({ tipo: 'invitarPareja', id: c.id }); dichos.push(r.respuesta.texto); if (r.respuesta.acepto) { quien = c; break; } }
  const w = await ver();
  const enLaInscripcion = (await juego.enviar({ tipo: 'ver', pantalla: 'inscripciones' })).datos.torneos.find((t) => t.clave === 'abiertoRepublica');
  verificar(quien && w.pareja.id === quien.id && !w.candidatos.length && enLaInscripcion.dobles.pareja.id === quien.id && enLaInscripcion.dobles.elegido, `invita, acepta, y la inscripción queda como estaba ("${dichos.at(-1)}")`);
  const cargada = crearJuego({ partida: copia(juego._partida()), autoguardar: false });
  verificar(JSON.stringify(await ver(cargada)) === JSON.stringify(w), 'se guarda con la partida');
  const { vistos, terminados } = await comun.seguir(juego, (await juego.enviar({ tipo: 'continuar' })).estado, { verificar, jugar: () => false });
  const dobles = terminados.filter((t) => t.modalidad === 'dobles');
  verificar(dobles.length > 0 && dobles.every((t) => t.companero.id === quien.id) && !vistos.some((f) => f.tipo === 'parejaDeDobles'), `en vivo juega con su pareja (${dobles.length} partidos)`);
  const z = await ver();
  verificar(z.pareja.torneosJuntos === 1 && z.pareja.partidosJuntos === quien.partidosJuntos + dobles.length && z.pareja.entendimiento > 0, `y se entienden mejor (${z.pareja.partidosJuntos} partidos juntos)`);
  verificar((await juego.enviar({ tipo: 'cortarPareja' })).ok && !(await ver()).pareja, 'y la puede cortar');
  juego = await comun.empezar(comun.enEuropa({ semilla }), { verificar });
  const e = await ver();
  verificar(!e.disponible && e.motivo && !e.candidatos.length, `viviendo en Europa no se puede ("${e.motivo}")`);
}

console.log('\n6. Diez años con pareja');
{
  const p = comun.figura({ semilla, nivel: 66, edad: 20 });
  const juego = crearJuego({ partida: p, autoguardar: false });
  await juego.enviar({ tipo: 'ajustes', partidosEnVivo: 'ninguno' });
  await juego.enviar({ tipo: 'repetirPlanDelProfe', activar: true }); // que entrene: sin entrenar, el nivel se le cae
  const parejas = []; const avisos = []; let fallos = 0;
  for (let s = 0; s < 52 * 10 && juego._partida().etapa === 'jugador'; s++) {
    const q = juego._partida();
    q.economia.saldo = 1e9;
    const { pareja, candidatos, disponible } = (await juego.enviar({ tipo: 'ver', pantalla: 'parejaDeDobles' })).datos;
    if (disponible && !pareja) { const c = candidatos.find((x) => x.puedeInvitarse); const r = c && await juego.enviar({ tipo: 'invitarPareja', id: c.id }); if (r?.respuesta?.acepto) parejas.push(c.nombre); }
    for (const t of (await juego.enviar({ tipo: 'ver', pantalla: 'inscripciones' })).datos.torneos.filter((x) => x.dobles)) await juego.enviar({ tipo: 'inscribir', clave: t.clave, ...ELECCION });
    let { estado, ok } = await juego.enviar({ tipo: 'continuar' });
    if (!ok) fallos += 1;
    while (estado.freno) { if (estado.freno.tipo === 'parejaDeDobles') avisos.push(...estado.freno.datos.avisos); const r = await juego.enviar({ tipo: 'responder', freno: estado.freno.id, clave: estado.freno.porDefecto }); if (!r.ok) { fallos += 1; break; } estado = r.estado; }
  }
  const { usuario } = juego._partida();
  const porMotivo = Object.entries(Object.groupBy(avisos, (a) => a.motivo)).map(([m, l]) => `${m} ${l.length}`).join(', ');
  verificar(fallos === 0 && parejas.length > 0 && Object.keys(usuario.dobles.negativas).length < 30, `sin errores: ${parejas.length} parejas; avisos: ${porMotivo || 'ninguno'}; nivel final ${Math.round(nivelGeneral(usuario))}`);
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
