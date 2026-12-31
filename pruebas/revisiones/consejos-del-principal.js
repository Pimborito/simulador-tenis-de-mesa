// Revisión de los consejos del principal a su ayudante (v0.83): engine/entrenador/consejosDelPrincipal.js y la pantalla `consejosDelPrincipal`.
// Uso: node pruebas/revisiones/consejos-del-principal.js [semilla]
// Qué tiene que dar: todo "ok"; cada línea empieza con "ok" o "MAL" y al final dice "errores 0". Mira que sean puros, que digan lo que corresponde al estado
// de cada alumno, que cada uno se pueda hacer con el mensaje que trae, el seguimiento y la relación, cuánto pesa en que le deje su puesto, y que nada cambie si no es ayudante.
import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { iniciarComoAyudante, iniciarComoPrincipal } from '../../engine/entrenador/etapa.js';
import { alumnosDelEntrenador, profeDelEntrenador } from '../../engine/entrenador/profeDelUsuario.js';
import { consejosDelPrincipal } from '../../engine/entrenador/consejosDelPrincipal.js';
import { principalDelAyudante, seguimientoDelPrincipal } from '../../engine/entrenador/relacionConElPrincipal.js';
import { RELACION_CON_EL_PRINCIPAL } from '../../data/relacionConElPrincipal.js';
import { chanceDelPropioClub, ofertasDePrincipal } from '../../engine/entrenador/ofertas.js';
import { ESCALERA } from '../../data/entrenador.js';
import { jugarSemanaEntrenador } from '../../engine/entrenador/semanaDelEntrenador.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { crearJuego } from '../../api/juego.js';
import { EVENTOS_CALENDARIO } from '../../data/calendario.js';
import { EJERCICIOS } from '../../data/ejercicios.js';
import { CONSEJOS_DEL_PRINCIPAL, TEXTOS_DEL_PRINCIPAL } from '../../data/consejosDelPrincipal.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 5);
/** Un ayudante con dos alumnos parejos, sanos y tranquilos, en una semana sin competencias. */
const ayudante = () => {
  const p = crearPartida({ semilla, arranque: 'deGrande', edad: 24, familia: 'pudiente' });
  retirarse(p);
  iniciarComoAyudante(p, p.ofertasPendientes.entrenador[0].clubId);
  p.economia.saldo = 5e7;
  p.mundo.semana = 1;
  const alumnos = alumnosDelEntrenador(p.mundo, p.entrenador);
  for (const a of alumnos) {
    a.edad = 15;
    for (const k of Object.keys(a.atributos)) { a.atributos[k] = 45; a.techos[k] = 90; }
    a.pedidoAlProfe = null;
    Object.assign(a.estado, { cansancio: 5, estres: 5, animo: 80, lesion: null, volviendo: null });
  }
  return { p, alumnos };
};
const temas = (p) => consejosDelPrincipal(p).consejos.map((c) => c.tema);
const foto = (p) => JSON.stringify([p.entrenador, p.mundo.jugadores.length, p.azar.obtenerEstado()]);

console.log('1. Quién aconseja');
{
  const { p, alumnos } = ayudante();
  const antes = foto(p);
  const { principal } = consejosDelPrincipal(p);
  verificar(principal && !principal.usuario && alumnos.length === 2, `de ayudante aconseja el principal del club (${principal?.caracter})`);
  verificar(temas(p).length === 0, 'con los alumnos sanos y parejos no inventa nada');
  alumnos[0].estado.cansancio = 95;
  verificar(JSON.stringify(consejosDelPrincipal(p)) === JSON.stringify(consejosDelPrincipal(p)) && foto(p) === antes, 'pedirlos no cambia nada, no gasta azar y da siempre lo mismo');
  iniciarComoPrincipal(p, p.entrenador.clubId);
  verificar(principalDelAyudante(p) === null && temas(p).length === 0, 'de principal ya no hay quien aconseje');
}

console.log('\n2. Qué dice de cada alumno');
{
  const con = (cambiar) => { const x = ayudante(); cambiar(x.alumnos[0], x.p); return { ...x, consejos: consejosDelPrincipal(x.p).consejos }; };
  const uno = (x, tema) => x.consejos.find((c) => c.tema === tema);
  const casos = {
    lesionado: (a) => { a.estado.lesion = { zona: 'hombro', gravedad: 'media', semanasRestantes: 4 }; },
    volviendo: (a) => { a.estado.volviendo = { zona: 'hombro', semanasRestantes: 3 }; },
    cansado: (a) => { a.estado.cansancio = 95; },
    estres: (a) => { a.estado.estres = 95; },
    animo: (a) => { a.estado.animo = 0; },
    pedido: (a) => { a.pedidoAlProfe = { ejercicio: 'canastoSaques', aceptado: false, rechazosSeguidos: 0 }; },
    debilidad: (a) => { a.atributos.derecha = 15; },
    video: (a) => { a.atributos.lecturaTactica = 15; },
  };
  for (const [tema, cambiar] of Object.entries(casos)) {
    const x = con(cambiar);
    const c = uno(x, tema);
    verificar(c?.alumnoId === x.alumnos[0].id && c.texto.length > 15 && !/[{}]|undefined/.test(c.texto + c.titulo), `${tema}: "${c?.texto}"`);
  }
  const enGenero = (sexo) => uno(con((a, p) => { a.sexo = sexo; a.estado.cansancio = 95; principalDelAyudante(p).caracter = 'contenedor'; }), 'cansado').texto;
  verificar(/agotada|cansada/.test(enGenero('f')) && /agotado|cansado/.test(enGenero('m')), `concuerda con la alumna o el alumno ("${enGenero('f')}")`);
  const cansado = uno(con(casos.cansado), 'cansado').que.ejercicios;
  verificar(cansado.every((id) => EJERCICIOS[id].carga <= 3), `al cansado le arma algo liviano (${cansado.join(', ')})`);
  verificar(EJERCICIOS[uno(con(casos.debilidad), 'debilidad').que.ejercicios[0]].atributos.derecha > 0, 'para la derecha floja, un ejercicio de derecha');
  const sobrado = con((a) => { a.pedidoAlProfe = { ejercicio: 'canastoSaques' }; a.atributos.saque = 80; });
  verificar(!uno(sobrado, 'pedido'), 'no recomienda aceptar un pedido de algo que ya le sobra');
  const conPlan = con((a, p) => { a.atributos.derecha = 15; profeDelEntrenador(p.mundo, p.entrenador).plan.porAlumno[a.id] = ['multibolaDerecha', 'saqueTerceraBola']; });
  verificar(uno(conPlan, 'debilidad')?.que.ejercicios[0] !== 'multibolaDerecha', 'no repite un ejercicio que ya está en su plan');
  const todo = con((a, p) => { for (const x of alumnosDelEntrenador(p.mundo, p.entrenador)) { casos.lesionado(x); casos.estres(x); casos.pedido(x); } });
  verificar(todo.consejos.length === CONSEJOS_DEL_PRINCIPAL.maximoPorSemana && todo.consejos[0].tema === 'lesionado', 'con muchos problemas dice los tres más importantes, primero las lesiones');
  const torneo = con((a, p) => { a.tmt = { ...a.tmt, perfil: null }; p.mundo.semana = EVENTOS_CALENDARIO.find((e) => e.tipo === 'superSerieMenores').semana; });
  verificar(uno(torneo, 'acompanar')?.que.clave, `con una competencia de los chicos, que los acompañe: "${uno(torneo, 'acompanar')?.texto}"`);
  verificar(Object.keys(CONSEJOS_DEL_PRINCIPAL.prioridad).every((t) => ['exigente', 'equilibrado', 'contenedor'].every((k) => TEXTOS_DEL_PRINCIPAL[t]?.[k]?.length)), 'todos los temas tienen texto para los tres caracteres');
}

console.log('\n3. Depende de quién es');
{
  const veces = (cambiar) => {
    let n = 0;
    for (let cansancio = 40; cansancio <= 75; cansancio++) { const { p, alumnos } = ayudante(); alumnos[0].estado.cansancio = cansancio; cambiar(principalDelAyudante(p)); if (temas(p).includes('cansado')) n += 1; }
    return n;
  };
  const [exigente, contenedor] = ['exigente', 'contenedor'].map((caracter) => veces((x) => { x.caracter = caracter; }));
  verificar(exigente < contenedor, `el exigente ve menos el cansancio que el contenedor (${exigente} contra ${contenedor} de 36)`);
  const seguridad = (nivel, relacion) => { const { p, alumnos } = ayudante(); alumnos[0].estado.cansancio = 95; const x = principalDelAyudante(p); x.nivel = nivel; x.especialidad = 'tecnica'; p.entrenador.principal = { ...seguimientoDelPrincipal(p.entrenador, x), relacion }; return consejosDelPrincipal(p).consejos.find((c) => c.tema === 'cansado').seguridad; };
  verificar(seguridad(90, 90) > seguridad(30, 20), `uno de más nivel y con mejor relación está más seguro (${seguridad(90, 90)} contra ${seguridad(30, 20)})`);
}

console.log('\n4. Hacerlos por la API');
{
  const { p, alumnos: [a, b] } = ayudante();
  a.estado.lesion = { zona: 'hombro', gravedad: 'media', semanasRestantes: 6 };
  b.estado.estres = 95; b.atributos.derecha = 15;
  const juego = crearJuego({ partida: p, autoguardar: false });
  const vista = () => juego.enviar({ tipo: 'ver', pantalla: 'consejosDelPrincipal' }).datos;
  const v = vista();
  verificar(v.disponible && v.consejos.length === 3 && v.consejos.every((c) => !c.hecho && c.accion.texto) && !/undefined|NaN|cansancio|techo/.test(JSON.stringify(v)), `trae ${v.consejos.length} consejos con su acción y sin datos ocultos`);
  const { principal } = v;
  verificar(principal.edad > 0 && ['m', 'f'].includes(principal.sexo) && Boolean(principal.aspecto?.pelo) && Boolean(principal.estiloQueForma.nombre), `el principal se puede dibujar (${principal.sexo}, ${principal.edad} años) y dice qué estilo forma`);
  verificar(JSON.stringify(juego.enviar({ tipo: 'ver', pantalla: 'inicio' }).datos.consejosDelPrincipal) === JSON.stringify(v.consejos), 'los mismos están en el inicio');
  for (const { accion } of v.consejos) { const { mensaje, texto, ...datos } = accion; verificar(juego.enviar({ tipo: mensaje, ...datos }).ok, `   se puede hacer: ${texto}`); }
  verificar(vista().consejos.every((c) => c.hecho), 'después figuran como hechos');
  juego.enviar({ tipo: 'ajustes', partidosEnVivo: 'ninguno' });
  juego.enviar({ tipo: 'continuar' });
  const s = p.entrenador.principal;
  verificar(s.dados === 3 && s.seguidos === 3 && s.relacion > 50, `al jugar la semana los cuenta como seguidos (relación ${s.relacion.toFixed(2)})`);
  verificar(profeDelEntrenador(p.mundo, p.entrenador).plan.porAlumno[b.id]?.length > 0, 'y el plan del alumno quedó armado');
  const cargada = desempaquetar(JSON.parse(JSON.stringify(empaquetar(p))));
  verificar(JSON.stringify(cargada.entrenador.principal) === JSON.stringify(s), 'el seguimiento se guarda y se carga igual');
  delete cargada.entrenador.principal;
  verificar(consejosDelPrincipal(cargada).principal && jugarSemanaEntrenador(cargada, {}), 'una partida anterior, sin ese dato, sigue sin problemas');
}

console.log('\n5. Ignorarlo');
{
  const { p, alumnos: [a] } = ayudante();
  a.estado.lesion = { zona: 'hombro', gravedad: 'grave', semanasRestantes: 12 };
  jugarSemanaEntrenador(p, { presencia: [] });
  verificar(p.entrenador.principal.ignorados >= 1 && p.entrenador.principal.relacion < 50, 'ignorar lo de un lesionado baja la relación');
  const q = ayudante();
  q.alumnos[0].estado.lesion = { zona: 'hombro', gravedad: 'grave', semanasRestantes: 12 };
  q.p.economia.saldo = 0;
  jugarSemanaEntrenador(q.p, { presencia: [], kinesiologia: [q.alumnos[0].id] });
  verificar(q.p.entrenador.principal.dados === 0 && q.p.entrenador.principal.relacion === 50, 'si no le alcanzó la plata, no cuenta en contra');
  p.entrenador.principal.relacion = 80;
  principalDelAyudante(p).id = 'otro';
  verificar(seguimientoDelPrincipal(p.entrenador, principalDelAyudante(p)).relacion === RELACION_CON_EL_PRINCIPAL.inicial, 'con otro principal la relación arranca de nuevo');
}

console.log('\n6. Quedarse con su puesto');
{
  const { normal, porRelacion } = ESCALERA.oferta.propioClub;
  const con = async (relacion, semanas = 400) => {
    const { p } = ayudante();
    const principal = principalDelAyudante(p);
    p.entrenador.principal = { ...seguimientoDelPrincipal(p.entrenador, principal), relacion };
    p.entrenador.semanasEnElRol = semanas;
    p.entrenador.formacion.nivel = 1; p.entrenador.alumnosFormados = 1;
    for (const a of alumnosDelEntrenador(p.mundo, p.entrenador)) { a.relacionProfe = 90; a.alumnoDe = { semanas: 60, atributosAlLlegar: Object.fromEntries(Object.entries(a.atributos).map(([k, v]) => [k, v - 15])) }; } // cumple todo: acá solo se mira la relación con el principal
    const { puesto } = (await crearJuego({ partida: p, autoguardar: false }).enviar({ tipo: 'ver', pantalla: 'consejosDelPrincipal' })).datos;
    const veces = 1500;
    let ofrece = 0;
    for (let i = 0; i < veces; i++) if (ofertasDePrincipal(p).some((o) => o.propio)) ofrece += 1;
    return { p, puesto, chance: chanceDelPropioClub(p.mundo, p.entrenador), ofrece: ofrece / veces };
  };
  const [mal, normalita, bien] = [await con(20), await con(RELACION_CON_EL_PRINCIPAL.inicial), await con(70)];
  verificar(mal.chance === normal - porRelacion && normalita.chance === normal && bien.chance === normal + porRelacion, `la chance va de ${mal.chance} a ${bien.chance}, y con una relación normal es ${normalita.chance}`);
  verificar([mal, normalita, bien].every((x) => Math.abs(x.ofrece - x.chance) < 0.05), `y sale así (${[mal, normalita, bien].map((x) => x.ofrece.toFixed(2)).join(', ')})`);
  verificar(mal.puesto.clave === 'lejos' && normalita.puesto.clave === 'posible' && bien.puesto.clave === 'cerca' && bien.puesto.semanasQueFaltan === 0, `la pantalla lo anticipa: ${[mal, normalita, bien].map((x) => x.puesto.texto).join(' | ')}`);
  const nuevo = await con(70, 0);
  verificar(nuevo.ofrece === 0 && nuevo.puesto.semanasQueFaltan > 0 && /\d+ semanas/.test(nuevo.puesto.texto), `antes de tiempo no lo ofrece y lo dice: ${nuevo.puesto.texto}`);
  principalDelAyudante(nuevo.p).id = 'otro';
  verificar(chanceDelPropioClub(nuevo.p.mundo, nuevo.p.entrenador) === normal, 'con otro principal la chance vuelve a la normal');
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
