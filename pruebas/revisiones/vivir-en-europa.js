// Revisión de vivir en Europa (v0.134.0 y v0.135.0): la tabla de su liga, volver antes de que termine el contrato, renovarlo, lo que cuesta ir a los torneos de afuera saliendo de
// allá y cómo se nombran los turnos del centro.
// Mira tablaDeLaDivision de engine/internacional/ligasEuropa.js, engine/carrera/contratoEnEuropa.js, engine/internacional/destinos.js y api/vistas/europa.js.
// Uso: node pruebas/revisiones/vivir-en-europa.js [semilla]   Qué tiene que dar: todo "ok" y al final "errores 0".
import { crearPartida, pasarAFetemba } from '../../engine/carrera/partida.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { proximosTorneosDeAfuera } from '../../engine/carrera/torneosDeAfuera.js';
import { renovarEnEuropa, volverDeEuropa } from '../../engine/carrera/contratoEnEuropa.js';
import { buscarEquipo, sumarAlPlantel, tablaDeLaDivision } from '../../engine/internacional/ligasEuropa.js';
import { destinoDelTorneo } from '../../engine/internacional/destinos.js';
import { torneosParaAnotarse } from '../../engine/internacional/mundoExterior.js';
import { costoDeIrAfuera, costoDelViaje, pasajeDeVuelta } from '../../engine/economia/costos.js';
import { precio } from '../../engine/economia/cuenta.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { describirFreno } from '../../api/frenos.js';
import { crearJuego } from '../../api/juego.js';
import { COSTO_DEL_TORNEO } from '../../data/internacional/circuito.js';
import { TEMPORADA_EUROPA, VIAJES_EUROPA } from '../../data/internacional/europa.js';
import { MONEDA } from '../../data/economia.js';
import { PUNTOS_SERIE } from '../../data/series.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 7);

/** Uno de 22 años que vive en Europa con un contrato por la temporada (o, con `tipo`, formándose). */
function enEuropa({ clave = 'primera', tipo = 'temporada', saldo = 3e7 } = {}) {
  const p = crearPartida({ semilla, arranque: 'deGrande', edad: 22, sexo: 'm', familia: 'media' });
  const { usuario: u, mundo } = p;
  u.vida.trabajo = 'nada';
  u.tmt.rating ??= 1500;
  pasarAFetemba(p);
  for (const k of Object.keys(u.atributos)) { u.atributos[k] = Math.min(100, u.atributos[k] + 60); u.techos[k] = Math.max(u.techos[k], u.atributos[k]); }
  const division = mundo.internacional.europa.divisiones.find((d) => d.sexo === 'm' && d.clave === clave);
  const equipo = division.equipos[2];
  u.residencia = { tipo, divisionId: division.id, equipoId: equipo.id, desde: { anio: mundo.anio, semana: 1 }, hasta: { anio: mundo.anio, semana: 31 }, sueldo: tipo === 'temporada' ? 1200 : 0, semanasAfuera: 5 };
  sumarAlPlantel(mundo, equipo.id, u.id, { medioAnio: tipo !== 'temporada' });
  p.economia.saldo = saldo;
  return { p, u, division, equipo };
}
const semana = ({ p, u }, decisiones = {}) => { u.estado.lesion = null; return jugarSemana(p, decisiones); };
const abrir = (caso) => {
  const juego = crearJuego({ partida: caso.p, autoguardar: false });
  return { juego, europa: () => juego.enviar({ tipo: 'ver', pantalla: 'inicioJugador' }).datos.europa, volver: (volver) => juego.enviar({ tipo: 'volverDeEuropa', ...(volver === undefined ? {} : { volver }) }) };
};

console.log('1. La tabla de su liga');
{
  const caso = enEuropa();
  while (caso.p.mundo.semana < 7) semana(caso);
  const { p, division, equipo } = caso;
  const antes = JSON.stringify(p.azar.obtenerEstado());
  const { tabla } = abrir(caso).europa();
  verificar(JSON.stringify(p.azar.obtenerEstado()) === antes, 'mirarla no gasta azar');
  verificar(tabla.equipos.length === division.equipos.length && tabla.equipos.filter((e) => e.esElSuyo).length === 1 && tabla.equipos.find((e) => e.esElSuyo).equipo === equipo.nombre, `están los ${tabla.equipos.length}, con el suyo marcado: ${tabla.equipos.find((e) => e.esElSuyo).puesto}º`);
  const series = division.temporada.series;
  verificar(tabla.equipos.every((e, i, todos) => e.puesto === i + 1 && (!i || todos[i - 1].puntos >= e.puntos) && e.jugados === e.ganados + e.perdidos), 'ordenada por puntos y con las cuentas bien');
  verificar(tabla.equipos.reduce((s, e) => s + e.jugados, 0) === series.length * 2 && tabla.equipos.reduce((s, e) => s + e.ganados, 0) === series.filter((s) => s.ganador !== null).length, `suma lo jugado: ${series.length} series`);
  const suyo = tabla.equipos.find((e) => e.ganados > 0 && e.perdidos > 0 && !series.some((s) => s.wo !== null && s.wo !== undefined));
  verificar(!suyo || suyo.puntos === suyo.ganados * PUNTOS_SERIE.ganada + suyo.perdidos * PUNTOS_SERIE.perdida, 'los puntos salen de las series');
  verificar(tabla.pasanASemifinales === 4 && tabla.equipos.filter((e) => e.zona === 'semifinales').length === 4 && tabla.equipos.filter((e) => e.zona === 'descenso').length === 2, `"${tabla.texto}" y bajan ${tabla.bajan}`);
  while (p.mundo.semana <= TEMPORADA_EUROPA.semanasSemifinal[0]) semana(caso);
  verificar(tablaDeLaDivision(division).cerrada && tablaDeLaDivision(division).filas.map((f) => f.equipoId).join() === division.temporada.tabla.join(), 'al empezar las semifinales queda cerrada, en el mismo orden que usa la liga');
  verificar(tablaDeLaDivision({ ...division, temporada: null }) === null, 'entre una temporada y la otra no hay tabla');
  const honra = abrir(enEuropa({ clave: 'honra' })).europa().tabla;
  verificar(honra.pasanASemifinales === 0 && honra.equipos[0].zona === 'campeon', `una liga sin semifinales lo dice: "${honra.texto}"`);
}

console.log('2. Volver antes');
{
  const caso = enEuropa();
  const { p, u, equipo } = caso;
  const a = abrir(caso);
  const v = a.europa().volver;
  verificar(v.puede && !v.pedido && v.pierde.semanas === 31 - p.mundo.semana && v.pierde.sueldos.valor > 0 && v.pierde.pasaje.valor === pasajeDeVuelta(p) && !/[{}]|undefined|NaN/.test(v.pierde.texto), `dice qué pierde: "${v.pierde.texto}"`);
  verificar(a.volver().ok && a.europa().volver.pedido && /cambiar de idea/.test(a.europa().volver.textoDelPedido), 'lo pide y la pantalla lo dice');
  verificar(a.volver(false).ok && !a.europa().volver.pedido, 'y se puede arrepentir');
  const d = { inscripciones: { selectivo: { noVa: ['mayores'] }, europa: { concentracion: { noVa: true } } } };
  const antes = JSON.stringify(d);
  volverDeEuropa(p, d, true);
  const con = structuredClone(d);
  volverDeEuropa(p, d, false);
  verificar(con.inscripciones.selectivo && con.inscripciones.europa.concentracion.noVa && con.inscripciones.europa.mercado.vuelve && JSON.stringify(d) === antes, 'sin tocar lo demás que decidió');

  const sinPlata = enEuropa({ saldo: 1000 });
  const b = abrir(sinPlata);
  verificar(!b.volver().ok && /pasaje/.test(b.europa().volver.motivo), `sin plata para el pasaje, no: "${b.europa().volver.motivo}"`);
  const forzado = semana(sinPlata, { inscripciones: { europa: { mercado: { vuelve: true } } } });
  verificar(sinPlata.u.residencia && forzado.frenos.some((f) => f.tipo === 'sinPlata' && f.bloqueos.some((x) => x.concepto === 'pasajeDeVuelta')), 'ni mandándolo igual: se queda y le avisan');

  const club = u.clubId;
  const r = semana(caso, { inscripciones: { europa: { mercado: { vuelve: true } } } });
  const viaje = u.historial.viajes.at(-1);
  verificar(!u.residencia && u.clubId === club && !buscarEquipo(p.mundo.internacional.europa, equipo.id).equipo.plantel.includes(u.id), 'vuelve a su club de acá y deja el plantel');
  verificar(viaje.evento === 'Vuelta de Europa' && p.economia.semana.gastos.torneosDeAfuera === precio({ indice: 1 }, VIAJES_EUROPA.costoVuelta * MONEDA.dolar) && !p.economia.semana.ingresos.contratoEuropeo, 'paga el pasaje y no cobra más');
  verificar(r.frenos.some((f) => f.tipo === 'volvioDeEuropa' && f.porSuCuenta && f.equipo === equipo.nombre), 'le avisan que volvió');
  verificar(!abrir(caso).volver().ok && abrir(caso).europa() === null, 'ya acá, no hay nada que pedir');

  const chico = enEuropa({ tipo: 'medioAnio', saldo: 1000 });
  verificar(abrir(chico).europa().volver.puede && /te lo pagan/.test(abrir(chico).europa().volver.pierde.texto), 'al que fue a formarse le pagan el pasaje');
  semana(chico, { inscripciones: { europa: { mercado: { vuelve: true } } } });
  verificar(!chico.u.residencia && !chico.p.economia.semana.gastos.torneosDeAfuera, 'y vuelve sin pagar nada');

  const enTorneo = enEuropa();
  verificar(!volverDeEuropa(enTorneo.p, { inscripciones: { internacional: { torneos: ['x'] } } }, true).ok && proximosTorneosDeAfuera(enTorneo.p, { inscripciones: { europa: { mercado: { vuelve: true } } } }).filter((t) => !t.faltan).every((t) => t.motivo), 'volver y jugar un torneo de afuera la misma semana, no');

  const termina = enEuropa();
  termina.u.residencia.hasta = { anio: termina.p.mundo.anio, semana: termina.p.mundo.semana };
  termina.u.residencia.tipo = 'medioAnio';
  const fin = semana(termina).frenos.find((f) => f.tipo === 'volvioDeEuropa');
  verificar(fin && !fin.porSuCuenta, 'cuando el contrato se termina solo, también le avisan');
}

console.log('3. Lo que cuesta ir a un torneo');
{
  const { p, u } = enEuropa();
  const torneos = torneosParaAnotarse(p.mundo.anio);
  const de = (sede, pais) => torneos.find((t) => t.sede === sede && (pais ? t.pais === pais : t.pais !== 'argentina') && t.semana < 31);
  const dolares = (t) => Math.round(costoDeIrAfuera(p, t).monto / MONEDA.dolar / p.economia.indice);
  const casos = [[de('europa'), 3500, 1500], [de('asia'), 3500, 3500], [de('america'), 1500, 3500], [torneos.find((t) => t.pais === 'argentina'), 150, 1950]].filter(([t]) => t);
  const residencia = u.residencia;
  const desdeAlla = casos.map(([t]) => (t.semana < 31 ? dolares(t) : null));
  u.residencia = null;
  const desdeAca = casos.map(([t]) => dolares(t));
  u.residencia = residencia;
  verificar(casos.every(([, aca], i) => desdeAca[i] === aca), `desde acá, como siempre: ${casos.map(([t], i) => `${t.nombre}, ${desdeAca[i]}`).join('; ')}`);
  verificar(casos.every(([, , alla], i) => desdeAlla[i] === null || desdeAlla[i] === alla), `desde Europa: ${casos.map(([t], i) => `${t.nombre}, ${desdeAlla[i] ?? 'después del contrato'}`).join('; ')}`);
  const despues = torneos.find((t) => t.sede === 'europa' && t.semana >= 31);
  verificar(!despues || dolares(despues) === COSTO_DEL_TORNEO.otroContinente, 'si se juega cuando ya se le terminó el contrato, sale de acá');
  verificar(destinoDelTorneo({ pais: 'argentina', sede: 'america' }, true) === 'aCasa' && COSTO_DEL_TORNEO.aCasa === VIAJES_EUROPA.costoVuelta + COSTO_DEL_TORNEO.local, 'venir a uno de la Argentina sale el pasaje y la inscripción');

  // Lo que dice la pantalla es lo que se cobra.
  const caso = enEuropa({ saldo: 1e8 });
  let cobrado = null;
  for (let i = 0; i < 28 && !cobrado; i++) {
    const t = proximosTorneosDeAfuera(caso.p, {}).find((x) => !x.motivo && x.torneo.sede === 'europa' && !x.costo.pagaLaFederacion);
    const antes = caso.u.historial.viajes.length;
    semana(caso, t ? { inscripciones: { internacional: { torneos: [t.torneo.id] } } } : {});
    const viaje = caso.u.historial.viajes.slice(antes).find((v) => v.destino === 'europa');
    if (t && viaje) cobrado = { dicho: t.costo.monto, gasto: caso.p.economia.semana.gastos.torneosDeAfuera, evento: viaje.evento, deNuevo: costoDelViaje({ ...caso.p.economia, indice: 1 }, viaje) };
  }
  verificar(cobrado && Math.abs(cobrado.dicho / cobrado.gasto - 1) < 0.01 && cobrado.deNuevo === 1500 * MONEDA.dolar, `y se cobra lo que se le dijo (${cobrado?.evento}: ${cobrado?.gasto})`);
}

console.log('4. Renovar');
{
  const TERMINA = 31;
  /** Uno al que se le termina el contrato en la semana 31, con la oferta de renovar recién hecha. */
  const conOferta = (clave) => {
    const caso = enEuropa({ clave });
    let freno = null;
    while (!freno && caso.p.mundo.semana < TERMINA) freno = semana(caso).frenos.find((f) => f.tipo === 'renovarEnEuropa');
    return { ...caso, freno };
  };
  const caso = conOferta('primera');
  const { p, equipo, freno } = caso;
  const a = abrir(caso);
  const enviar = (mensaje) => a.juego.enviar(mensaje);
  const v = a.europa().renovar;
  verificar(freno && TERMINA - p.mundo.semana === 4 && v.terminaEnSemanas === 4, `se lo ofrecen 4 semanas antes: "${v.texto}"`);
  verificar(v.puede && !v.pedido && v.equipo === equipo.nombre && v.sueldo.valor === 1200 && v.hasta.anio === p.mundo.anio + 1 && !/undefined|NaN/.test(JSON.stringify(v)) && !/[{}]/.test(v.texto + v.opciones.si), `la oferta: "${v.opciones.si}", hasta ${v.hasta.texto}`);
  const { publico } = describirFreno(p, freno);
  verificar(publico.opciones.map((o) => o.clave).join() === 'renovar,no' && publico.porDefecto === 'no' && publico.titulo === v.titulo, `el freno: ${publico.titulo}, "${publico.opciones[1].texto}"`);
  verificar(enviar({ tipo: 'renovarEnEuropa' }).ok && a.europa().renovar.pedido && enviar({ tipo: 'renovarEnEuropa', renovar: false }).ok && !a.europa().renovar.pedido, 'acepta y se puede arrepentir');
  enviar({ tipo: 'renovarEnEuropa' });
  enviar({ tipo: 'volverDeEuropa', volver: false });
  verificar(a.europa().renovar.pedido, 'arrepentirse de volver no le borra que renueva');
  enviar({ tipo: 'volverDeEuropa' });
  verificar(!a.europa().renovar.pedido && a.europa().volver.pedido && !enviar({ tipo: 'renovarEnEuropa' }).ok, 'pedir volver reemplaza a renovar, y no se pueden las dos');

  // Los finales posibles, cada uno desde la misma oferta y en ligas distintas.
  for (const clave of ['primera', 'honra']) {
    const jugarHastaElFinal = (acepta) => {
      const c = conOferta(clave);
      const viajes = c.u.historial.viajes.filter((x) => x.evento === 'Vuelta de Europa').length;
      const contratos = c.u.historial.contratos?.length ?? 0;
      const avisos = [];
      let pregunto = 0;
      while (c.p.mundo.semana <= TERMINA + 2) {
        const d = {};
        if (acepta === c.p.mundo.semana) renovarEnEuropa(c.p, d, true);
        const r = semana(c, d);
        avisos.push(...r.frenos.filter((f) => f.tipo === 'volvioDeEuropa'));
        pregunto += r.frenos.filter((f) => f.tipo === 'renovarEnEuropa').length;
      }
      const { plantel } = buscarEquipo(c.p.mundo.internacional.europa, c.equipo.id).equipo;
      return { c, avisos, pregunto, enElPlantel: plantel.filter((id) => id === c.u.id).length, viajo: c.u.historial.viajes.filter((x) => x.evento === 'Vuelta de Europa').length - viajes, contratos: (c.u.historial.contratos?.length ?? 0) - contratos };
    };
    const enseguida = jugarHastaElFinal(27), elUltimoDia = jugarHastaElFinal(TERMINA), no = jugarHastaElFinal(null);
    for (const [cuando, x] of [['apenas se lo ofrecen', enseguida], ['el último día', elUltimoDia]]) {
      const { residencia } = x.c.u;
      verificar(residencia?.equipoId === x.c.equipo.id && residencia.hasta.anio === x.c.p.mundo.anio + 1 && residencia.hasta.semana === TERMINA && x.enElPlantel === 1 && !x.avisos.length && !x.viajo && x.contratos === 1 && !x.pregunto, `${clave}, renovando ${cuando}: sigue allá un año más, sin viajar, sin perder el lugar y sin que le pregunten de nuevo`);
    }
    verificar(!no.c.u.residencia && no.enElPlantel === 0 && no.avisos.length === 1 && !no.avisos[0].porSuCuenta && no.contratos === 0 && !no.pregunto && !no.c.p.mundo.internacional.europa.ofertasUsuario.some((o) => o.renovacion), `${clave}, sin renovar: vuelve cuando termina, le avisan y no le queda la oferta colgada`);
  }

  // Renovar dos temporadas seguidas: al año siguiente se lo vuelven a ofrecer.
  const largo = conOferta('primera');
  let veces = 0;
  for (let i = 0; i < 60; i++) {
    const d = {};
    if (renovarEnEuropa(largo.p, d, true).ok) veces += 1;
    semana(largo, d);
  }
  verificar(veces === 2 && largo.u.residencia?.hasta.anio === largo.p.mundo.anio + 1, `dos temporadas seguidas: renovó ${veces} veces y sigue allá`);
  const guardado = desempaquetar(empaquetar(conOferta('primera').p));
  verificar(renovarEnEuropa(guardado, {}, true).ok, 'la oferta sobrevive a guardar y cargar');

  // A quién no se lo ofrecen.
  const sinOferta = (cambiar, tipo) => { const c = enEuropa({ tipo }); cambiar(c); let hubo = false; while (c.p.mundo.semana <= TERMINA) hubo ||= semana(c).frenos.some((f) => f.tipo === 'renovarEnEuropa'); return !hubo && !c.u.residencia; };
  verificar(sinOferta((c) => { c.u.edad = 33; }) && sinOferta(() => {}, 'medioAnio'), 'al que se pasa de edad o fue por medio año no se lo ofrecen, y vuelve');
  verificar(!renovarEnEuropa(enEuropa().p, {}, true).ok, 'sin oferta no se puede');
}

console.log('5. Los turnos del centro');
{
  const caso = enEuropa();
  const { juego } = abrir(caso);
  const ver = (pantalla) => JSON.stringify(juego.enviar({ tipo: 'ver', pantalla }).datos);
  const bien = (texto) => texto.includes('Entrenar en el centro') && !texto.includes('Entrenar en el club');
  verificar(bien(ver('plantilla')) && bien(ver('planDelProfe')), 'la semana y el plan dicen "Entrenar en el centro"');
  semana(caso);
  verificar(bien(ver('cronologiaDeLaSemana')) && bien(ver('entrenamientoDeLaSemana')), 'y lo que hizo la semana pasada, también');
  caso.u.residencia = null;
  verificar(bien(ver('cronologiaDeLaSemana')), 'aunque ya haya vuelto');
  caso.u.semanaDelProfe = true;
  semana(caso);
  verificar(['plantilla', 'planDelProfe', 'cronologiaDeLaSemana'].every((x) => ver(x).includes('Entrenar en el club') && !ver(x).includes('Entrenar en el centro')), 'acá sigue siendo el club');
}

console.log(`\nerrores ${errores}`);
process.exitCode = errores ? 1 : 0;
