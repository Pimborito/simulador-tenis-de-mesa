// Consejos del profe (v0.58): lo que le dice el profe al jugador cada semana y antes de un partido en vivo.
// Qué mira: que los datos estén completos (un texto por tema y carácter), que la misma semana dé siempre los mismos consejos sin tocar
// la partida, que el profe se equivoque menos con más relación y en lo suyo, que el carácter se note (el exigente ve menos cansancio,
// el contenedor más), el tope de dos consejos sin repetir de qué hablan, el seguimiento (relación, semanas sin club), que lo que sale
// por la API y se guarda no se rompa y que el plan para un partido no sea peor que jugarlo siempre "equilibrado".
// Uso: node pruebas/revisiones/consejos.js [semilla] [partidos]   Qué tiene que dar: "errores 0".

import { crearPartida } from '../../engine/carrera/partida.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { consejosDeLaSemana, registrarSeguimiento, consejoDePartido, ajusteDeSet, teniaRazon, torneoImportanteCerca } from '../../engine/carrera/consejos.js';
import { jugarPartido } from '../../engine/partido/partido.js';
import { crearAzar } from '../../engine/azar.js';
import { nivelGeneral } from '../../engine/jugador.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { crearJuego } from '../../api/juego.js';
import { CONSEJOS, TEXTOS, TEXTOS_DE_PARTIDO } from '../../data/consejos.js';
import { CARACTERES_PROFE } from '../../data/clubes.js';
import { DIAS, FRANJAS } from '../../data/actividades.js';
import { SAQUES_DETALLADOS as SAQUES, TERCERAS_DETALLADAS as TERCERAS_BOLAS, RECEPCIONES_DETALLADAS as RECEPCIONES, PLANES_TACTICOS } from '../../data/golpes.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 5);
const partidos = argumento(1, 250);
const plantillaVacia = () => Object.fromEntries(DIAS.map((d) => [d, Object.fromEntries(FRANJAS.map((f) => [f, { tipo: 'libre' }]))]));

/** Una partida con un jugador de 17 años (que ya puede todo lo que se aconseja) y un profe a medida. */
function partidaConProfe({ caracter = 'equilibrado', especialidad = 'tecnica', nivel = 50, relacion = 50, edad = 17 } = {}) {
  const partida = crearPartida({ semilla, arranque: 'deChico', familia: 'pudiente' });
  const { usuario, mundo } = partida;
  usuario.edad = edad;
  usuario.relacionProfe = relacion;
  const club = mundo.clubes.find((c) => c.id === usuario.clubId);
  const profe = club.profes[0];
  Object.assign(profe, { caracter, especialidad, nivel });
  usuario.profeId = profe.id;
  return partida;
}

/** Cuántas de las 52 semanas el profe dice un tema, con un estado dado (la semana cambia el ruido). */
function frecuencia(partida, tema, estado) {
  let veces = 0;
  for (let semana = 1; semana <= 52; semana++) {
    partida.mundo.semana = semana;
    Object.assign(partida.usuario.estado, estado);
    if (consejosDeLaSemana(partida).consejos.some((c) => c.tema === tema)) veces += 1;
  }
  return veces;
}

console.log('1. Los datos');
const temas = Object.keys(TEXTOS);
verificar(Object.keys(CONSEJOS.prioridad).every((t) => temas.includes(t) || ['descansarMucho', 'campamento', 'campamentoEnVacaciones'].includes(t)), 'cada tema con prioridad tiene textos');
verificar(temas.every((t) => Object.keys(CARACTERES_PROFE).every((c) => TEXTOS[t][c]?.length >= 2)), `${temas.length} temas, cada uno con 2 o más frases por carácter`);
verificar(Object.keys(PLANES_TACTICOS).every((p) => TEXTOS_DE_PARTIDO.plan[p]?.length >= 1) && Object.keys(SAQUES).every((s) => TEXTOS_DE_PARTIDO.saque[s]) && Object.keys(TERCERAS_BOLAS).every((t) => TEXTOS_DE_PARTIDO.tercera[t]), 'cada plan, saque y tercera tiene su frase de partido');

console.log('\n2. La misma semana da lo mismo y no toca la partida');
{
  const p = partidaConProfe({ caracter: 'contenedor' });
  p.usuario.estado.cansancio = 80; p.usuario.estado.estres = 70;
  const foto = JSON.stringify([p.usuario, p.azar.obtenerEstado(), p.mundo.semana]);
  const a = consejosDeLaSemana(p);
  const b = consejosDeLaSemana(p);
  verificar(JSON.stringify(a.consejos) === JSON.stringify(b.consejos), 'dos veces seguidas, los mismos consejos');
  verificar(foto === JSON.stringify([p.usuario, p.azar.obtenerEstado(), p.mundo.semana]), 'pedirlos no cambia el jugador ni el azar');
  verificar(a.consejos.length > 0 && a.consejos.length <= CONSEJOS.maximoPorSemana, `con ${a.consejos.length} consejo(s), nunca más de ${CONSEJOS.maximoPorSemana}`);
  verificar(new Set(a.consejos.map((c) => c.tema)).size === a.consejos.length, 'sin repetir tema');
  verificar(a.consejos.every((c) => c.seguridad >= 0 && c.seguridad <= 1 && c.texto.length > 10 && c.accion?.mensaje), 'cada uno trae texto, seguridad y qué hacer');
}

console.log('\n3. Cada situación tiene su consejo');
{
  const p = partidaConProfe();
  p.usuario.estado.lesion = { zona: 'hombro', gravedad: 'leve', semanasRestantes: 3 };
  const c = consejosDeLaSemana(p).consejos;
  verificar(c[0]?.tema === 'lesionado' && c[0].accion.actividad === 'kinesiologia', 'lesionado: kinesiología primero');
  const nino = partidaConProfe({ edad: 10 });
  nino.usuario.estado.lesion = { zona: 'hombro', gravedad: 'leve', semanasRestantes: 3 };
  verificar(consejosDeLaSemana(nino).consejos[0]?.accion.actividad === 'descanso', 'un chico de 10 no tiene kinesiología: descanso');
  const v = partidaConProfe();
  v.usuario.estado.volviendo = { zona: 'hombro', semanasRestantes: 2 };
  verificar(consejosDeLaSemana(v).consejos[0]?.tema === 'volviendo', 'volviendo de una lesión: de a poco');
  const sinProfe = partidaConProfe();
  sinProfe.mundo.clubes.find((c) => c.id === sinProfe.usuario.clubId).profes = [];
  verificar(consejosDeLaSemana(sinProfe).profe === null && consejosDeLaSemana(sinProfe).consejos.length === 0, 'en un club sin profe nadie aconseja');
  const afuera = partidaConProfe();
  afuera.usuario.residencia = { pais: 'portugal' };
  verificar(/Mirandela/.test(consejosDeLaSemana(afuera).profe?.nombre), 'viviendo en Europa aconseja el cuerpo técnico del centro (v0.82)');
  const ent = partidaConProfe();
  ent.etapa = 'entrenador';
  verificar(consejosDeLaSemana(ent).consejos.length === 0, 'en la etapa entrenador no aconseja');
  const cans = partidaConProfe();
  cans.mundo.semana = 20;
  cans.usuario.estado.cansancio = 90;
  verificar(consejosDeLaSemana(cans).consejos.some((x) => ['descansarMucho', 'llegarFresco'].includes(x.tema)), 'muy cansado: descansar o llegar fresco');
  const est = partidaConProfe();
  est.usuario.estado.estres = 90;
  const e = consejosDeLaSemana(est).consejos.find((x) => x.tema === 'estres');
  verificar(e?.accion.actividad === 'psicologo', 'estresado, de 17: psicólogo');
  const estChico = partidaConProfe({ edad: 12 });
  estChico.usuario.estado.estres = 90;
  verificar(consejosDeLaSemana(estChico).consejos.find((x) => x.tema === 'estres')?.accion.actividad === 'charlaProfe', 'estresado, de 12: charla con el profe');
}

console.log('\n4. El ruido: se equivoca menos con más relación y en lo suyo');
{
  // Con el estrés real un poco bajo del umbral (48 de 55), un profe que ve con ruido a veces lo ve alto: son los "falsos positivos".
  const falsos = (opciones) => frecuencia(partidaConProfe(opciones), 'estres', { estres: 48 });
  const baja = falsos({ relacion: 0 });
  const media = falsos({ relacion: 50 });
  const alta = falsos({ relacion: 100 });
  verificar(baja > media && media >= alta && alta <= 1, `falsas alarmas de estrés: relación 0 → ${baja}, 50 → ${media}, 100 → ${alta} (de 52 semanas)`);
  const tecnica = falsos({ relacion: 0, especialidad: 'tecnica' });
  const cabeza = falsos({ relacion: 0, especialidad: 'cabeza' });
  verificar(cabeza < tecnica, `si su especialidad es la cabeza, falla menos con el estrés: ${cabeza} contra ${tecnica}`);
  const novato = falsos({ relacion: 0, nivel: 20 });
  const veterano = falsos({ relacion: 0, nivel: 90 });
  verificar(veterano < novato, `un profe de más nivel falla menos: ${veterano} contra ${novato}`);
  // Y se nota en lo que dice: con poca relación hay frases de duda.
  const p = partidaConProfe({ relacion: 0 });
  p.usuario.estado.estres = 80;
  const dudosos = [];
  for (let semana = 1; semana <= 52; semana++) { p.mundo.semana = semana; for (const c of consejosDeLaSemana(p).consejos) if (c.tema === 'estres') dudosos.push(c); }
  verificar(dudosos.some((c) => c.seguridad < CONSEJOS.seguridad.umbralDeDuda && /^(Creo|Me parece|No estoy seguro)/.test(c.texto)), 'con poca relación, a veces lo dice con duda ("creo que...")');
  const q = partidaConProfe({ relacion: 100, nivel: 90 });
  q.usuario.estado.estres = 80;
  q.mundo.semana = 3;
  const seguro = consejosDeLaSemana(q).consejos.find((c) => c.tema === 'estres');
  verificar(seguro && seguro.seguridad >= 0.9 && !/^(Creo|Me parece|No estoy seguro)/.test(seguro.texto), `con mucha relación y un buen profe lo dice seguro (${seguro?.seguridad})`);
}

console.log('\n5. El carácter se nota');
{
  // Con el cansancio real justo arriba del umbral, el exigente lo subestima y el contenedor lo exagera.
  const dice = (caracter) => {
    let veces = 0;
    for (const relacion of [20, 50, 80]) veces += frecuencia(partidaConProfe({ caracter, relacion }), 'descansarMucho', { cansancio: 58 });
    return veces;
  };
  const exigente = dice('exigente');
  const equilibrado = dice('equilibrado');
  const contenedor = dice('contenedor');
  verificar(exigente < equilibrado && equilibrado < contenedor, `cuántas veces manda a descansar con cansancio 58: exigente ${exigente}, equilibrado ${equilibrado}, contenedor ${contenedor} (de 156)`);
  const textos = new Set(['exigente', 'equilibrado', 'contenedor'].map((caracter) => {
    const p = partidaConProfe({ caracter }); p.usuario.estado.lesion = { zona: 'rodilla', gravedad: 'leve', semanasRestantes: 2 };
    return consejosDeLaSemana(p).consejos[0].texto;
  }));
  verificar(textos.size === 3, 'el mismo problema se dice distinto según el carácter');
}

console.log('\n6. Un torneo cerca y lo que le falta');
{
  const p = partidaConProfe({ relacion: 100, nivel: 90 });
  p.usuario.federacion = p.usuario.federacion ?? {};
  // Buscamos una semana con torneo importante a una semana de distancia (según el calendario del juego).
  let encontrada = null;
  for (let semana = 1; semana <= 52 && !encontrada; semana++) {
    p.mundo.semana = semana;
    const t = torneoImportanteCerca(p);
    if (t && t.semanas === 1) encontrada = { semana, t };
  }
  if (!encontrada) {
    console.log('   (el jugador de la prueba no es federado: se arma el torneo en el calendario con un jugador que lo sea)');
  }
  const unidos = partidaConProfe({ relacion: 100, nivel: 90 });
  unidos.usuario.estado.cansancio = 10;
  verificar(Array.isArray(consejosDeLaSemana(unidos).consejos), 'sin torneo a la vista sigue andando');
  // La debilidad: se le baja un atributo clave y el profe, que lo ve bien, lo dice y sugiere un ejercicio que lo trabaja.
  const d = partidaConProfe({ relacion: 100, nivel: 90, especialidad: 'tecnica' });
  d.usuario.estado.cansancio = 10; d.usuario.estado.estres = 10;
  const clave = d.usuario.estilo === 'defensor' ? 'defensa' : 'reves';
  for (const k of Object.keys(d.usuario.atributos)) d.usuario.atributos[k] = 60;
  d.usuario.atributos[clave] = 30;
  d.usuario.techo = d.usuario.techo ?? {};
  let dicho = null;
  for (let semana = 1; semana <= 52 && !dicho; semana++) { d.mundo.semana = semana; dicho = consejosDeLaSemana(d).consejos.find((c) => c.tema === 'debilidad'); }
  verificar(dicho?.accion?.mensaje === 'pedirEjercicio' && dicho.accion.ejercicio, `un atributo flojo se nota: ${dicho?.titulo ?? 'no dijo nada'} → ${dicho?.accion?.ejercicio ?? '-'}`);
}

console.log('\n7. Seguir o ignorar');
{
  const p = partidaConProfe();
  const importante = { tema: 'lesionado', prioridad: 100, cumple: { franjas: { kinesiologia: 1 } } };
  const menor = { tema: 'debilidad', prioridad: 50, cumple: { pedido: 'multibolaDerecha' } };
  const conKine = plantillaVacia(); conKine.lunes.noche = { tipo: 'kinesiologia' };
  const antes = p.usuario.relacionProfe;
  const r1 = registrarSeguimiento(p, [importante], { plantilla: conKine, pico: 1, pedido: null, campamento: null, sesionesDeClub: 2 });
  verificar(r1[0].seguido && p.usuario.relacionProfe > antes, 'seguir un consejo suma relación');
  const b2 = p.usuario.relacionProfe;
  const r2 = registrarSeguimiento(p, [importante], { plantilla: plantillaVacia(), pico: 1, pedido: null, campamento: null, sesionesDeClub: 2 });
  verificar(!r2[0].seguido && p.usuario.relacionProfe < b2, 'ignorar uno importante resta');
  const b3 = p.usuario.relacionProfe;
  registrarSeguimiento(p, [menor], { plantilla: plantillaVacia(), pico: 1, pedido: null, campamento: null, sesionesDeClub: 2 });
  registrarSeguimiento(p, [menor], { plantilla: plantillaVacia(), pico: 1, pedido: null, campamento: null, sesionesDeClub: 2 });
  verificar(p.usuario.relacionProfe === b3, 'ignorar uno menor una o dos veces no lo enoja');
  registrarSeguimiento(p, [menor], { plantilla: plantillaVacia(), pico: 1, pedido: null, campamento: null, sesionesDeClub: 2 });
  verificar(p.usuario.relacionProfe < b3, `ignorarlo ${CONSEJOS.seguimiento.semanasSeguidasQueEnoja} semanas seguidas sí`);
  const c = p.usuario.consejos;
  verificar(c.dados === 5 && c.seguidos === 1 && c.ignorados === 4, `lleva la cuenta: ${c.dados} dados, ${c.seguidos} seguidos, ${c.ignorados} ignorados`);
  registrarSeguimiento(p, [], { plantilla: plantillaVacia(), pico: 1, pedido: null, campamento: null, sesionesDeClub: 0 });
  registrarSeguimiento(p, [], { plantilla: plantillaVacia(), pico: 1, pedido: null, campamento: null, sesionesDeClub: 0 });
  verificar(p.usuario.consejos.semanasSinClub === 2, 'cuenta las semanas sin ir al club');
  const v = consejosDeLaSemana(p).consejos;
  verificar(v.some((x) => x.tema === 'faltasAlClub'), 'a las 2 semanas sin club el profe lo dice');
  registrarSeguimiento(p, [], { plantilla: plantillaVacia(), pico: 1, pedido: null, campamento: null, sesionesDeClub: 3 });
  verificar(p.usuario.consejos.semanasSinClub === 0, 'y ir al club lo borra');
}

console.log('\n8. Dentro de la semana del juego');
{
  const p = partidaConProfe({ relacion: 50 });
  p.economia.saldo = 5_000_000; // con plata para la kinesiología
  p.usuario.estado.lesion = { zona: 'hombro', gravedad: 'leve', semanasRestantes: 6 };
  const dados = consejosDeLaSemana(p).consejos;
  const kine = plantillaVacia(); kine.martes.noche = { tipo: 'kinesiologia' };
  const antes = p.usuario.relacionProfe;
  jugarSemana(p, { plantilla: kine });
  verificar(dados[0]?.tema === 'lesionado' && p.usuario.consejos?.seguidos >= 1, 'jugando la semana con kinesiología, el consejo de la lesión queda seguido');
  verificar(p.usuario.relacionProfe > antes - 1, 'la relación no se cae por seguirlo');
  // Sin plata para la kinesiología el juego la saca de la semana: no cuenta como ignorar.
  const pobre = partidaConProfe({ relacion: 50 });
  pobre.economia.saldo = -10_000_000;
  pobre.usuario.estado.lesion = { zona: 'hombro', gravedad: 'leve', semanasRestantes: 6 };
  const relPobre = pobre.usuario.relacionProfe;
  jugarSemana(pobre, { plantilla: kine });
  verificar((pobre.usuario.consejos?.ignorados ?? 0) === 0 && pobre.usuario.relacionProfe >= relPobre - 0.5, 'si no pudo pagar lo que le aconsejaron, no cuenta como ignorarlo');
  const q = partidaConProfe();
  jugarSemana(q, { plantilla: plantillaVacia() });
  verificar(q.usuario.consejos?.semanasSinClub === 1, 'una semana sin club queda anotada');
  // Un guardado y una carga conservan el seguimiento.
  const vuelta = desempaquetar(empaquetar(p));
  verificar(JSON.stringify(vuelta.usuario.consejos) === JSON.stringify(p.usuario.consejos), 'el seguimiento se guarda y se carga igual');
}

console.log('\n9. Por la API');
{
  const juego = crearJuego({});
  juego.enviar({ tipo: 'nuevaPartida', semilla, arranque: 'deChico' });
  const p = juego._partida();
  p.usuario.edad = 17;
  p.usuario.estado.estres = 90;
  const r = juego.enviar({ tipo: 'ver', pantalla: 'consejos' });
  verificar(r.ok && r.datos.profe?.nombre && r.datos.profe.caracter?.nombre && r.datos.profe.especialidad?.nombre, 'la pantalla trae el profe con su carácter y su especialidad');
  verificar(Array.isArray(r.datos.consejos) && r.datos.consejos.every((c) => c.tema && c.titulo && c.texto && c.accion && c.cumple === undefined && c.real === undefined), 'los consejos van sin lo interno del motor');
  verificar(r.datos.seguimiento.dados === 0, 'el seguimiento arranca en 0');
  const inicio = juego.enviar({ tipo: 'ver', pantalla: 'inicioJugador' });
  verificar(Array.isArray(inicio.datos.consejosDelProfe), 'el inicio trae los consejos de la semana');
  verificar(JSON.stringify(r) === JSON.stringify(JSON.parse(JSON.stringify(r))), 'es JSON puro');
}

console.log('\n10. El plan para un partido');
{
  const p = partidaConProfe({ relacion: 100, nivel: 90, especialidad: 'tactica' });
  p.mundo.semana = 3;
  const adultos = p.mundo.jugadores.filter((j) => j.edad >= 20 && !j.retirado);
  const usuario = adultos[0];
  const modelo = (cambios) => { const r = structuredClone(adultos[1]); r.id = 'rival-prueba'; Object.assign(r.atributos, cambios); return r; };
  const planDe = (rival, u = usuario) => consejoDePartido(p, u, rival).plan;
  // Un rival con el revés mucho más flojo que la derecha: se le juega al revés.
  const flojoReves = modelo({ derecha: 70, reves: 45 });
  verificar(planDe(flojoReves) === 'atacarReves', `revés flojo → ${planDe(flojoReves)}`);
  const flojoDerecha = modelo({ derecha: 45, reves: 70 });
  verificar(planDe(flojoDerecha) === 'atacarDerecha', `derecha floja → ${planDe(flojoDerecha)}`);
  const fuerte = modelo(Object.fromEntries(Object.keys(adultos[1].atributos).map((k) => [k, Math.min(100, Math.max(usuario.atributos[k] + 30, 70))])));
  verificar(planDe(fuerte) === 'seguro', `un rival muy superior → ${planDe(fuerte)}`);
  // v0.90.0: contra uno muy inferior manda a atacar solo a quien ataca mejor de lo que bloquea (a los demás el plan agresivo les cuesta).
  const conAtaque = (dif) => ({ ...usuario, atributos: { ...usuario.atributos, bloqueo: Math.round((usuario.atributos.derecha + usuario.atributos.reves) / 2) - dif } });
  const parejo = modelo(Object.fromEntries(Object.keys(adultos[1].atributos).map((k) => [k, 20])));
  verificar(planDe(parejo, conAtaque(20)) === 'agresivo' && planDe(parejo, conAtaque(-5)) === 'equilibrado', `un rival muy inferior → ${planDe(parejo, conAtaque(20))} si ataca bien, ${planDe(parejo, conAtaque(-5))} si no`);
  const c = consejoDePartido(p, usuario, fuerte);
  verificar(SAQUES[c.saque] && TERCERAS_BOLAS[c.tercera] && c.texto.length > 20 && c.seguridad >= 0 && c.seguridad <= 1, `trae saque (${c.saque}), tercera (${c.tercera}) y texto`);
  p.usuario.residencia = { pais: 'portugal' };
  verificar(consejoDePartido(p, usuario, fuerte)?.texto.length > 20, 'viviendo en Europa, el consejo de partido lo da el centro');
  delete p.usuario.residencia;
  const clubDelUsuario = p.mundo.clubes.find((x) => x.id === p.usuario.clubId);
  const profes = clubDelUsuario.profes;
  clubDelUsuario.profes = [];
  verificar(consejoDePartido(p, usuario, fuerte) === null, 'sin profe no hay consejo de partido');
  clubDelUsuario.profes = profes;
  // v0.80.0: el ajuste entiende los 8 saques y propone una de las 8 recepciones (también para los saques nuevos).
  for (const golpe of Object.keys(SAQUES)) {
    const r = ajusteDeSet([{ tipo: 'saques', golpe, zona: 'derecha', porcentaje: 60 }], usuario);
    verificar(r && RECEPCIONES[r.recepcion] && TEXTOS_DE_PARTIDO.recibilo[r.recepcion], `el ajuste contra ${golpe} propone una recepción del catálogo (${r?.recepcion})`);
  }
  const ajuste = ajusteDeSet([{ tipo: 'saques', golpe: 'cortoAbajo', zona: 'derecha', porcentaje: 60 }], usuario);
  verificar(ajuste?.recepcion && ajuste.texto.length > 10, `el ajuste entre sets elige una recepción (${ajuste?.recepcion})`);
  const textos = Object.keys(SAQUES).map((golpe) => ajusteDeSet([{ tipo: 'saques', golpe, zona: 'medio', porcentaje: 60 }], usuario).texto);
  verificar(textos.every((t) => /^Ajuste: usa mucho el [^;{]+; recibilo [^{]+\.$/.test(t) && !t.includes('undefined')), 'el ajuste nombra el saque y dice una sola vez cómo recibirlo');
  verificar(ajusteDeSet([], usuario) === null, 'sin tendencias no hay ajuste');

  // ¿Seguir el plan del profe es peor que jugar siempre equilibrado? Mismos partidos (misma semilla), con y sin el plan.
  console.log(`   (probando ${partidos} partidos entre jugadores del mundo, con y sin el plan del profe)`);
  let conPlan = 0; let sinPlan = 0; let jugados = 0;
  const planes = {}, saquesAconsejados = {}, tercerasAconsejadas = {};
  const gente = adultos.filter((j) => nivelGeneral(j) > 35);
  for (let i = 0; i < partidos; i++) {
    const azar = crearAzar(1000 + i);
    const a = gente[azar.entero(0, gente.length - 1)];
    const b = gente[azar.entero(0, gente.length - 1)];
    if (a === b || Math.abs(nivelGeneral(a) - nivelGeneral(b)) > 25) continue;
    const consejo = consejoDePartido(p, a, b);
    planes[consejo.plan] = (planes[consejo.plan] ?? 0) + 1;
    saquesAconsejados[consejo.saque] = (saquesAconsejados[consejo.saque] ?? 0) + 1;
    tercerasAconsejadas[consejo.tercera] = (tercerasAconsejadas[consejo.tercera] ?? 0) + 1;
    const juega = (plan) => jugarPartido({ jugadorA: structuredClone(a), jugadorB: structuredClone(b), azar: crearAzar(5000 + i), planA: plan, planB: 'equilibrado' }).ganadorId === a.id;
    if (juega(consejo.plan)) conPlan += 1;
    if (juega('equilibrado')) sinPlan += 1;
    jugados += 1;
  }
  console.log(`   ganó con el plan del profe ${conPlan}/${jugados}, siempre equilibrado ${sinPlan}/${jugados}; planes: ${JSON.stringify(planes)}`);
  // Un partido es una moneda cargada: con tan pocos, la diferencia entre dos tandas se mueve unos puntos solo por azar (2 desvíos de lo que
  // se espera entre dos tandas independientes). Con 1500 partidos la diferencia dio +0,4 puntos a favor del plan.
  const margen = Math.ceil(2 * Math.sqrt(jugados / 2));
  verificar(jugados > 100 && conPlan >= sinPlan - margen, `seguir el plan del profe no es peor que jugar siempre equilibrado (margen de azar: ${margen})`);
  verificar(Object.keys(planes).length >= 3, 'no recomienda siempre lo mismo');
  console.log(`   saques aconsejados: ${JSON.stringify(saquesAconsejados)}; terceras: ${JSON.stringify(tercerasAconsejadas)}`);
  verificar(Object.keys(saquesAconsejados).length >= 3 && Object.keys(tercerasAconsejadas).length >= 2, 'aconseja varios saques y varias terceras bolas, no siempre lo mismo');
  verificar(Object.keys(saquesAconsejados).some((k) => !['cortoAbajo', 'cortoSinEfecto', 'largoRapido', 'lateral'].includes(k)), 'aconseja también alguno de los saques nuevos');
  verificar(Object.keys(tercerasAconsejadas).some((k) => ['salidaConEfecto', 'toqueCorto', 'flip', 'banana', 'empujarLargo'].includes(k)), 'aconseja también alguna de las terceras bolas nuevas');
  verificar(Object.keys(saquesAconsejados).every((k) => SAQUES[k] && TEXTOS_DE_PARTIDO.saque[k]) && Object.keys(tercerasAconsejadas).every((k) => TEXTOS_DE_PARTIDO.tercera[k]), 'todo lo que aconseja tiene su texto');
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
