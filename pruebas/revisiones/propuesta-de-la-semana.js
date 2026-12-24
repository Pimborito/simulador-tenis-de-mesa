// Revisión de la propuesta de la semana del entrenador principal (v0.84): engine/entrenador/propuestaDeLaSemana.js y la pantalla `propuestaDeLaSemana`.
// Uso: node pruebas/revisiones/propuesta-de-la-semana.js [semilla]
// Qué tiene que dar: todo "ok"; cada línea empieza con "ok" o "MAL" y al final dice "errores 0". Mira que sea pura, que proponga lo que corresponde a cada
// alumno, que respete el tiempo, la plata y las provincias, que el ojo mejore con los cursos y los años, y que se use y se deshaga por la API.
import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { iniciarComoAyudante, iniciarComoPrincipal } from '../../engine/entrenador/etapa.js';
import { alumnosDelEntrenador, profeDelEntrenador, sincronizarProfe } from '../../engine/entrenador/profeDelUsuario.js';
import { propuestaDeLaSemana } from '../../engine/entrenador/propuestaDeLaSemana.js';
import { decisionesDelEntrenador } from '../../engine/entrenador/decisorAutomatico.js';
import { tiempoDeLaSemana } from '../../engine/entrenador/tiempoDeLaSemana.js';
import { candidatosDeLaSemana } from '../../engine/entrenador/scouting.js';
import { jugarSemanaEntrenador } from '../../engine/entrenador/semanaDelEntrenador.js';
import { opcionesDePresencia, seCombinan } from '../../engine/entrenador/presencia.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { crearJuego } from '../../api/juego.js';
import { EVENTOS_CALENDARIO } from '../../data/calendario.js';
import { ROLES } from '../../data/entrenador.js';
import { ESTRES_DEL_ENTRENADOR } from '../../data/nivelDeVida.js';
import { MOTIVOS_AFUERA, PROPUESTA_DE_LA_SEMANA, TEXTOS_DE_LA_PROPUESTA } from '../../data/propuestaDeLaSemana.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 5);
function principalRecienLlegado() {
  const p = crearPartida({ semilla, arranque: 'deGrande', edad: 24, familia: 'pudiente' });
  retirarse(p);
  iniciarComoAyudante(p, p.ofertasPendientes.entrenador[0].clubId);
  iniciarComoPrincipal(p, p.entrenador.clubId);
  p.economia.saldo = 5e7;
  jugarSemanaEntrenador(p, {}); // el grupo se le asigna al empezar a trabajar
  return p;
}
// Armar cada principal lleva unos segundos (juega una semana): se arma uno y cada caso trabaja sobre una copia.
let armado = null;
/** Un principal con todos sus alumnos parejos, sanos y tranquilos, en una semana sin competencias. */
const principal = ({ cursos = 3, semanas = 200 } = {}) => {
  armado ??= JSON.stringify(empaquetar(principalRecienLlegado()));
  const p = desempaquetar(JSON.parse(armado));
  profeDelEntrenador(p.mundo, p.entrenador).plan = { grupo: null, porAlumno: {} };
  p.economia.saldo = 5e7;
  p.mundo.semana = 1;
  p.entrenador.formacion.nivel = cursos;
  sincronizarProfe(p.mundo, p.entrenador);
  const alumnos = alumnosDelEntrenador(p.mundo, p.entrenador);
  for (const a of alumnos) {
    a.edad = 15;
    for (const k of Object.keys(a.atributos)) { a.atributos[k] = 45; a.techos[k] = 90; }
    a.pedidoAlProfe = null;
    a.relacionProfe = 60;
    a.alumnoDe = { ...a.alumnoDe, semanas };
    Object.assign(a.estado, { cansancio: 5, estres: 5, animo: 80, lesion: null, volviendo: null });
  }
  return { p, alumnos };
};
const lesionar = (a, semanasRestantes = 4) => { a.estado.lesion = { zona: 'hombro', gravedad: 'media', semanasRestantes }; };
const temas = (r) => r.cosas.map((c) => c.tema);

console.log('1. Para quién es');
{
  const { p, alumnos } = principal();
  const foto = () => JSON.stringify([p.entrenador, p.economia, p.azar.obtenerEstado(), profeDelEntrenador(p.mundo, p.entrenador).plan]);
  const antes = foto();
  lesionar(alumnos[0]);
  verificar(JSON.stringify(propuestaDeLaSemana(p)) === JSON.stringify(propuestaDeLaSemana(p)) && foto() === antes, 'pedirla no cambia nada, no gasta azar y da siempre lo mismo');
  const ayudante = crearPartida({ semilla, arranque: 'deGrande', edad: 24 });
  retirarse(ayudante);
  verificar(propuestaDeLaSemana(ayudante) === null, 'sin club no hay propuesta');
  iniciarComoAyudante(ayudante, ayudante.ofertasPendientes.entrenador[0].clubId);
  verificar(propuestaDeLaSemana(ayudante) === null, 'de ayudante tampoco: ahí aconseja el principal');
}

console.log('\n2. Qué propone');
{
  const con = (cambiar) => { const x = principal(); cambiar(x.alumnos, x.p); return { ...x, r: propuestaDeLaSemana(x.p) }; };
  const casos = {
    lesionado: ['kinesiologia', (a) => lesionar(a)],
    volviendo: ['kinesiologia', (a) => { a.estado.volviendo = { zona: 'hombro', semanasRestantes: 3 }; }],
    estresMucho: ['psicologo', (a) => { a.estado.estres = 98; }],
    estres: ['charlas', (a) => { a.estado.estres = 62; }],
    animo: ['charlas', (a) => { a.estado.animo = 5; }],
    pedido: ['aceptarPedidos', (a) => { a.pedidoAlProfe = { ejercicio: 'canastoSaques', aceptado: false, rechazosSeguidos: 0 }; }],
    video: ['videos', (a) => { a.atributos.lecturaTactica = 5; }],
  };
  for (const [tema, [lista, cambiar]] of Object.entries(casos)) {
    const { r, alumnos: [a] } = con(([x]) => cambiar(x));
    const c = r.cosas.find((x) => x.tema === tema);
    verificar(c?.alumnoId === a.id && r.decisiones[lista].includes(a.id) && !/[{}]|undefined/.test(c.texto + c.titulo), `${tema}: "${c?.texto}"`);
  }
  const cansado = con(([a, b], p) => { a.estado.cansancio = 95; profeDelEntrenador(p.mundo, p.entrenador).plan = { grupo: ['multibolaReves'], porAlumno: { [b.id]: ['canastoSaques'] } }; });
  const { plan } = cansado.r.decisiones;
  verificar(temas(cansado.r).includes('cansado') && plan.porAlumno[cansado.alumnos[0].id]?.length === 3 && plan.grupo[0] === 'multibolaReves' && plan.porAlumno[cansado.alumnos[1].id][0] === 'canastoSaques', 'al cansado le arma algo liviano y no toca el plan del grupo ni el de los demás');
  const { p, alumnos: [a] } = cansado;
  profeDelEntrenador(p.mundo, p.entrenador).plan = plan;
  verificar(!temas(propuestaDeLaSemana(p)).includes('cansado'), 'si ya tiene la semana liviana no la repite');
  a.estado.cansancio = 5;
  const luego = propuestaDeLaSemana(p);
  verificar(temas(luego).includes('recuperado') && !(a.id in luego.decisiones.plan.porAlumno), 'cuando descansó, vuelve a las sesiones del grupo');
  const sanos = con(() => {});
  verificar(temas(sanos.r).every((t) => t === 'videoDeMas') && sanos.r.tiempo.usadas === PROPUESTA_DE_LA_SEMANA.videosDeMas, 'con todos bien solo suma videos con parte del tiempo que sobra');
  verificar(Object.keys(PROPUESTA_DE_LA_SEMANA.prioridad).every((t) => TEXTOS_DE_LA_PROPUESTA[t]?.textos.length), 'todos los temas tienen texto');
}

console.log('\n3. El tiempo, la plata y los viajes');
{
  const { p, alumnos } = principal();
  alumnos.forEach((a, i) => lesionar(a, i + 1));
  const total = ROLES.principal.accionesPorSemana;
  const r = propuestaDeLaSemana(p);
  verificar(r.tiempo.usadas === total && r.cosas.length === total && r.quedoAfuera.length === alumnos.length - total && /tiempo/.test(r.quedoAfuera[0].motivo), `usa las ${total} acciones y dice que los otros ${r.quedoAfuera.length} quedaron afuera por tiempo`);
  verificar(r.cosas[0].alumnoId === alumnos.at(-1).id, 'primero el que tiene la lesión más larga');
  const conScouting = propuestaDeLaSemana(p, { scouting: [candidatosDeLaSemana(p.mundo, p.entrenador)[0].id], reventa: true });
  verificar(conScouting.tiempo.comprometidas === 3 && conScouting.tiempo.usadas === total - 3, 'deja libre el tiempo de lo que ya decidió (scouting y ventas)');
  const semanaDeHoy = p.mundo.semana;
  p.mundo.semana = EVENTOS_CALENDARIO.find((e) => e.tipo === 'capacitacion').semana;
  verificar(propuestaDeLaSemana(p, { capacitacion: true }).tiempo.usadas === 0, 'con un curso no propone nada que lleve tiempo');
  p.mundo.semana = semanaDeHoy;
  p.economia.saldo = 0;
  verificar(propuestaDeLaSemana(p).cosas.every((c) => !c.costo) && propuestaDeLaSemana(p).quedoAfuera.every((c) => /plata/.test(c.motivo)), 'sin plata no propone nada pago');
  const q = principal();
  q.alumnos[0].estado.estres = 98; q.p.economia.saldo = 0;
  verificar(propuestaDeLaSemana(q.p).decisiones.charlas.includes(q.alumnos[0].id), 'si no le alcanza para el psicólogo, al menos una charla');
  let conTorneo = 0; let bien = true;
  for (const semana of new Set(EVENTOS_CALENDARIO.map((e) => e.semana))) {
    const x = principal();
    x.p.mundo.semana = semana;
    const { decisiones: { presencia } } = propuestaDeLaSemana(x.p);
    const van = opcionesDePresencia(x.p.mundo).filter((o) => presencia.includes(o.clave));
    if (van.length) conTorneo += 1;
    if (van.some((o) => !o.importante || van.some((otro) => !seCombinan(o, otro)))) bien = false;
  }
  verificar(conTorneo > 0 && bien, `va a las competencias importantes (${conTorneo} semanas del año) y nunca a dos provincias a la vez`);
}

console.log('\n4. Su ojo');
{
  const ojo = (op) => propuestaDeLaSemana(principal(op).p).ojo;
  const [nuevo, medio, maestro] = [ojo({ cursos: 0, semanas: 0 }), ojo({ cursos: 2, semanas: 30 }), ojo({ cursos: 3, semanas: 200 })];
  verificar(nuevo.seguridad < medio.seguridad && medio.seguridad < maestro.seguridad, `mejora con los cursos y los años con el grupo (${[nuevo, medio, maestro].map((o) => o.seguridad.toFixed(2)).join(' → ')})`);
  verificar(nuevo.texto !== maestro.texto, `se lo dice: "${nuevo.texto}" / "${maestro.texto}"`);
  /** Cuántas veces dice que alguien está cansado (o no) y se equivoca, con el cansancio alrededor del límite. */
  const fallas = (op) => {
    let mal = 0; let total = 0;
    for (let cansancio = 40; cansancio <= 70; cansancio += 2) {
      const { p, alumnos } = principal(op);
      for (const a of alumnos) a.estado.cansancio = cansancio;
      const vistos = temas(propuestaDeLaSemana(p)).filter((t) => t === 'cansado').length;
      mal += cansancio >= 55 ? alumnos.length - vistos : vistos; total += alumnos.length;
    }
    return mal / total;
  };
  const [malNuevo, malMaestro] = [fallas({ cursos: 0, semanas: 0 }), fallas({ cursos: 3, semanas: 200 })];
  verificar(malNuevo > malMaestro * 1.5, `el nuevo se equivoca más (${Math.round(malNuevo * 100)} % contra ${Math.round(malMaestro * 100)} % en los casos dudosos)`);
}

console.log('\n5. Cuando el cargado es él');
{
  const caso = (estres, op = {}) => {
    const x = principal();
    x.p.usuario.estado.estres = estres;
    for (const a of x.alumnos) a.estado.animo = op.animo ?? 80;
    op.cambiar?.(x);
    return { ...x, r: propuestaDeLaSemana(x.p, op.decisiones) };
  };
  const total = ROLES.principal.accionesPorSemana;
  const { aflojarDesde } = ESTRES_DEL_ENTRENADOR;
  const tranquilo = caso(aflojarDesde - 1).r, cargado = caso(aflojarDesde).r;
  verificar(tranquilo.descanso === null && temas(tranquilo).includes('videoDeMas') && !temas(cargado).includes('videoDeMas') && cargado.descanso.accionesLibres > 0, 'tranquilo le rellena el tiempo; cargado, no');
  const lleno = caso(aflojarDesde, { animo: 10 }).r;
  verificar(lleno.tiempo.usadas === total - 1 && lleno.quedoAfuera.some((c) => c.motivo === MOTIVOS_AFUERA.descanso), `con mucho para hacer deja una acción libre, y dice por qué: ${lleno.quedoAfuera.find((c) => c.motivo === MOTIVOS_AFUERA.descanso)?.motivo}`);
  const urgente = caso(aflojarDesde, { cambiar: ({ alumnos }) => alumnos.slice(0, total).forEach((a) => lesionar(a)) }).r;
  verificar(urgente.tiempo.usadas === Math.min(total, urgente.cosas.length) && temas(urgente).every((t) => t === 'lesionado') && urgente.descanso.accionesLibres === total - urgente.tiempo.usadas, `los lesionados van igual (${urgente.tiempo.usadas} de ${total}): ${urgente.descanso.texto}`);
  verificar(cargado.descanso.vacaciones && /vacaciones/.test(cargado.descanso.texto), `le recuerda las vacaciones: ${cargado.descanso.texto}`);
  const yaSeFue = caso(aflojarDesde, { cambiar: ({ p }) => { p.entrenador.vida = { vacaciones: p.mundo.anio }; } }).r;
  const sinPlata = caso(aflojarDesde, { cambiar: ({ p }) => { p.economia.saldo = 1000; } }).r;
  verificar([yaSeFue, sinPlata].every((r) => !r.descanso.vacaciones && !/vacaciones/.test(r.descanso.texto)), 'si ya se las tomó o no las puede pagar, no');
  verificar(caso(aflojarDesde, { decisiones: { vacaciones: true } }).r.descanso === null, 'y si se va esta semana, nada que decirle');

  // El decisor también afloja.
  const semanaDe = (estres) => { const { p } = principal(); p.usuario.estado.estres = estres; p.entrenador.vida = { vacaciones: p.mundo.anio }; return tiempoDeLaSemana(p, decisionesDelEntrenador(p)); };
  const [a, b] = [semanaDe(30), semanaDe(aflojarDesde)];
  verificar(a.quedan < 2 && b.quedan >= 2, `el decisor usa ${a.usadas} de ${a.total} tranquilo y ${b.usadas} cargado`);
}

console.log('\n6. Por la API');
{
  const { p, alumnos: [a, b, c] } = principal();
  lesionar(a); b.estado.estres = 98; c.estado.cansancio = 95;
  const juego = crearJuego({ partida: p, autoguardar: false });
  const vista = () => juego.enviar({ tipo: 'ver', pantalla: 'propuestaDeLaSemana' }).datos;
  const v = vista();
  verificar(v.descanso === null, 'tranquilo, `descanso` viene vacío');
  verificar(v.disponible && !v.enUso && v.cosas.every((x) => !x.hecho && x.accion.texto && x.certeza.nombre) && !/undefined|NaN|"cansancio|techo/.test(JSON.stringify(v)), `trae ${v.cosas.length} cosas con su acción y sin datos ocultos`);
  juego.enviar({ tipo: 'decidir', decision: { reventa: true } });
  verificar(juego.enviar({ tipo: 'usarPropuesta' }).ok && vista().enUso, 'usarla la deja puesta entera');
  verificar(vista().tiempo.comprometidas === 1, 'y conserva lo que ya había decidido aparte');
  verificar(juego.enviar({ tipo: 'alternar', clave: 'kinesiologia', id: a.id }).ok && !vista().enUso, 'se puede sacar una cosa sola');
  verificar(juego.enviar({ tipo: 'descartarPropuesta' }).ok && vista().cosas.every((x) => !x.hecho), 'y descartarla toda');
  for (const { accion } of vista().cosas) { const { mensaje, texto, ...datos } = accion; const r = juego.enviar({ tipo: mensaje, ...datos }); if (!r.ok) verificar(false, `${texto}: ${r.motivo}`); }
  verificar(vista().enUso, 'hacer las cosas de a una da lo mismo');
  juego.enviar({ tipo: 'ajustes', partidosEnVivo: 'ninguno' });
  juego.enviar({ tipo: 'continuar' });
  const hechas = p.ultimaSemana.acciones.efectivas;
  verificar(hechas.length >= 3 && hechas.every((e) => e.estado === 'hecha'), `al jugar la semana entran todas (${hechas.length} acciones)`);
  verificar(profeDelEntrenador(p.mundo, p.entrenador).plan.porAlumno[c.id]?.length === 3, 'y la sesión liviana quedó armada');
  const otra = crearJuego({ autoguardar: false });
  otra.enviar({ tipo: 'nuevaPartida', semilla });
  verificar(!otra.enviar({ tipo: 'usarPropuesta' }).ok, 'de jugador no se puede usar');
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
