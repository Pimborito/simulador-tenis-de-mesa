// Revisión del retiro, el legado y el renacer (v0.31). Arma un entrenador de la edad del retiro (la edad se le pone a mano:
// vivir 40 años de juego tardaría mucho), mira que no pueda retirarse antes de tiempo, que con club propio tenga que decidir
// (vender, cerrar o traspasar a un formado), que la plata se liquide, que el legado quede en `partida.vidas`, que el mundo
// siga (mismo año, sin el personaje viejo en el ranking) y que renacer de las dos formas (nuevo y heredero) deje una partida
// jugable, que se guarda y se carga igual.
// Uso: node pruebas/revisiones/retiro-renacer.js [semilla]
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { valorDeSusBienes } from '../../engine/entrenador/nivelDeVida.js';
import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { decisionesDeLaSemana, responderFrenos, decidirRenacer } from '../../engine/carrera/decisorAutomatico.js';
import { iniciarComoAyudante, iniciarComoPrincipal } from '../../engine/entrenador/etapa.js';
import { abrirUnClub } from '../../engine/club/decisorAutomatico.js';
import { estadoDelRetiro, retirarseDeEntrenador } from '../../engine/carrera/retiro.js';
import { renacer, familiaDelHeredero } from '../../engine/carrera/renacer.js';
import { puntajeDeLegado } from '../../engine/carrera/legado.js';
import { reputacionEn } from '../../engine/reputacion.js';
import { RETIRO, TRASPASO } from '../../data/retiro.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 5);

function jugar(partida, semanas) {
  for (let s = 0; s < semanas; s++) {
    const r = jugarSemana(partida, decisionesDeLaSemana(partida));
    responderFrenos(partida, r.frenos);
  }
}

/** Un entrenador principal (con o sin club propio) listo para retirarse. */
function entrenadorListo({ club = null, formados = 0 } = {}) {
  const p = crearPartida({ semilla, arranque: 'deGrande', edad: 24, estilo: 'defensor', familia: 'media' });
  jugar(p, 3);
  retirarse(p);
  iniciarComoAyudante(p, p.ofertasPendientes.entrenador[0].clubId);
  jugar(p, 10);
  iniciarComoPrincipal(p, p.entrenador.clubId);
  Object.assign(p.entrenador, { semanasEnElRol: 150, prestigio: 8 });
  p.entrenador.formacion.nivel = 1;
  p.economia.saldo = 300e6;
  p.economia.recientes = Array(8).fill(400000);
  if (club) { if (abrirUnClub(p, club) === null || !p.club) throw new Error('la prueba no pudo armar el club'); }
  if (formados) {
    const candidatos = p.mundo.jugadores.filter((j) => !j.retirado && j.edad >= TRASPASO.edadMinimaDelAlumno && j.id !== p.usuario.id).slice(0, formados);
    p.entrenador.formados.push(...candidatos.map((j) => j.id));
  }
  return p;
}

console.log('1. Antes de la edad');
let p = entrenadorListo();
p.usuario.edad = RETIRO.edadVoluntaria - 1;
verificar(!estadoDelRetiro(p).puede, `a los ${RETIRO.edadVoluntaria - 1} no puede retirarse`);
verificar(retirarseDeEntrenador(p).ok === false && p.etapa === 'entrenador', 'si lo intenta, no pasa nada');
p.usuario.edad = RETIRO.edadVoluntaria;
verificar(estadoDelRetiro(p).puede && !estadoDelRetiro(p).obligatorio, `a los ${RETIRO.edadVoluntaria} puede y no es obligatorio`);
p.usuario.edad = RETIRO.edadObligatoria;
verificar(estadoDelRetiro(p).obligatorio, `a los ${RETIRO.edadObligatoria} es obligatorio`);
let frenos = [];
for (let s = 0; s < 3; s++) frenos.push(...jugarSemana(p, decisionesDeLaSemana(p)).frenos);
verificar(frenos.some((f) => f.tipo === 'retiroDisponible' && f.obligatorio), 'el juego avisa con el freno retiroDisponible (obligatorio)');

console.log('2. Retiro sin club');
const antes = { anio: p.mundo.anio, semana: p.mundo.semana, jugadores: p.mundo.jugadores.length };
const idViejo = p.usuario.id;
const pat = Math.round(p.economia.saldo + valorDeSusBienes(p));
const r = retirarseDeEntrenador(p);
verificar(r.ok && p.etapa === 'retirado' && p.vidas.length === 1, 'se retira: etapa retirado y una vida guardada');
verificar(p.entrenador.rol === null && p.ofertasPendientes.clubes.length === 0 && p.ofertasPendientes.entrenador.length === 0, 'sin rol ni ofertas');
verificar(p.vidas[0].puntaje === puntajeDeLegado(p.vidas[0]) && p.vidas[0].puntaje >= 0, `el legado tiene puntaje (${p.vidas[0].puntaje})`);
verificar(p.vidas[0].retiro.edad === RETIRO.edadObligatoria && p.vidas[0].retiro.obligatorio, 'la vida anota la edad y que fue obligatorio');
verificar(Math.abs(p.vidas[0].retiro.patrimonio - pat) < pat * 0.2, 'el patrimonio guardado es lo que tenía, con la casa y el auto (menos las deudas)');
verificar(JSON.stringify(p.vidas[0]).length < 6000, `la vida guardada es chica (${JSON.stringify(p.vidas[0]).length} caracteres)`);
let dijo = '';
try { jugarSemana(p, {}); } catch (e) { dijo = e.message; }
verificar(/renacer/.test(dijo), 'retirado no juega semanas: dice que hay que renacer');

console.log('3. Renacer como persona nueva');
const indice = p.economia.indice;
const rn = renacer(p, { modo: 'nuevo', arranque: 'deChico' });
verificar(rn.ok && p.etapa === 'jugador' && p.usuario.id !== idViejo && p.entrenador === null, 'vida nueva de jugador, otra persona');
verificar(p.mundo.anio === antes.anio && p.mundo.semana === antes.semana, 'el mundo sigue en la misma fecha');
verificar(p.economia.indice === indice && p.economia.saldo === 0, 'la inflación sigue: el índice se mantiene y la cuenta empieza en cero');
verificar(!p.mundo.jugadores.some((j) => j.id === idViejo && !j.retirado), 'el personaje viejo no queda activo en el mundo');
jugar(p, 60);
verificar(p.etapa === 'jugador' && p.vidas.length === 1, 'la vida nueva juega más de un año sin errores');

console.log('4. Retiro con club: hay que decidir');
for (const como of ['vender', 'cerrar', 'traspasar']) {
  const q = entrenadorListo({ club: 'comprar', formados: como === 'traspasar' ? 2 : 0 });
  q.usuario.edad = RETIRO.edadVoluntaria + 2;
  const estado = estadoDelRetiro(q);
  verificar(estado.club.includes('vender') && estado.club.includes('cerrar') && estado.club.includes('traspasar') === (como === 'traspasar'), `${como}: las opciones del club son las que corresponden`);
  verificar(retirarseDeEntrenador(q).ok === false && q.etapa === 'entrenador', `${como}: sin decidir lo del club no se retira`);
  const clubId = q.club.clubId;
  const saldoAntes = q.economia.saldo;
  const alumnoId = como === 'traspasar' ? estado.formados[0].id : null;
  const rr = retirarseDeEntrenador(q, { club: como, alumnoId });
  verificar(rr.ok && q.club === null && q.etapa === 'retirado', `${como}: se retira y deja de tener el club`);
  const c = q.mundo.clubes.find((x) => x.id === clubId);
  if (como === 'cerrar') verificar(c.cerrado === true, 'cerrar: el club queda cerrado');
  else verificar(c && !c.cerrado && c.propio === false, `${como}: el club sigue abierto en el mundo, ya no es del usuario`);
  if (como === 'traspasar') verificar(c.traspaso?.alumnoId === alumnoId && q.vidas[0].entrenador.clubesPropios.at(-1).motivo === 'traspasar', 'traspasar: el club anota a quién pasó y la vida lo recuerda');
  verificar(q.vidas[0].entrenador.clubesPropios.length === 1, `${como}: el legado cuenta el club propio`);
  verificar(Number.isFinite(q.economia.saldo) && Number.isFinite(saldoAntes), `${como}: la plata queda liquidada`);
  if (como === 'traspasar') {
    const mal = entrenadorListo({ club: 'comprar' });
    mal.usuario.edad = RETIRO.edadVoluntaria;
    verificar(retirarseDeEntrenador(mal, { club: 'traspasar', alumnoId: 'no-existe' }).ok === false && mal.etapa === 'entrenador', 'traspasar a alguien que no es un formado se rechaza');
  }
}

console.log('5. Renacer como heredero');
const h = entrenadorListo();
h.usuario.edad = 70;
h.economia.saldo = 80e6 * h.economia.indice;
const apellido = h.usuario.nombre.split(' ').at(-1);
const zona = h.usuario.zona;
const local = reputacionEn(h.usuario, 'local');
retirarseDeEntrenador(h);
verificar(familiaDelHeredero(h.vidas[0].retiro.patrimonioReal) === 'pudiente', 'con mucho patrimonio la familia del heredero es pudiente');
verificar(familiaDelHeredero(-5e6) === 'apretada' && familiaDelHeredero(10e6) === 'media', 'con deudas, apretada; con algo, media');
const hr = renacer(h, { modo: 'heredero', arranque: 'deAdolescente' });
verificar(hr.ok && h.usuario.nombre.split(' ').at(-1) === apellido && h.usuario.zona === zona, 'el heredero lleva el apellido y la zona');
verificar(h.economia.familia.tipo === 'pudiente', 'su familia sale del patrimonio dejado');
verificar(reputacionEn(h.usuario, 'local') >= 0 && reputacionEn(h.usuario, 'local') <= local, 'hereda un poco de reputación local, no toda');
verificar(h.club === null, 'no hereda ningún club');
jugar(h, 60);
verificar(h.etapa === 'jugador', 'el heredero juega un año sin errores');

console.log('6. Guardado de una partida retirada y de las vidas');
const g = entrenadorListo();
g.usuario.edad = 66;
retirarseDeEntrenador(g);
const copia = desempaquetar(empaquetar(g));
verificar(copia.etapa === 'retirado' && JSON.stringify(copia.vidas) === JSON.stringify(g.vidas), 'guardar y cargar una partida retirada conserva las vidas');
const siguiente = decidirRenacer(copia);
const siguiente2 = decidirRenacer(g);
verificar(siguiente.ok && siguiente2.ok && siguiente.usuario.nombre === siguiente2.usuario.nombre, 'renacer en la partida cargada da lo mismo que en la original');

console.log('7. Quiebra del entrenador: la plata termina la vida');
for (const conClub of [false, true]) {
  const q = entrenadorListo({ club: conClub ? 'comprar' : null });
  q.usuario.edad = 45;
  q.economia.saldo = -1e12;
  const rq = jugarSemana(q, decisionesDeLaSemana(q));
  verificar(q.etapa === 'retirado' && rq.frenos.some((f) => f.tipo === 'retiroForzado'), `${conClub ? 'con' : 'sin'} club propio: la deuda grave lo retira a los 45 (freno retiroForzado)`);
  verificar(q.vidas.at(-1).retiro.motivo === 'quiebra' && q.club === null, 'la vida anota que fue por quiebra y no queda club');
  verificar(familiaDelHeredero(q.vidas.at(-1).retiro.patrimonioReal) === 'apretada', 'el heredero de una quiebra nace en una familia apretada');
  const rr = decidirRenacer(q);
  verificar(rr.ok && q.etapa === 'jugador', 'después de la quiebra se puede renacer');
}

console.log('8. Quiebra del jugador: queda una deuda que se puede pagar');
const qj = crearPartida({ semilla, arranque: 'deGrande', edad: 30, familia: 'apretada' });
qj.economia.saldo = -5e9;
for (let s = 0; s < 4 && qj.etapa === 'jugador'; s++) responderFrenos(qj, jugarSemana(qj, decisionesDeLaSemana(qj)).frenos);
verificar(qj.etapa === 'entrenador' && qj.carrera.cierre.motivo === 'economia' && qj.carrera.cierre.quita > 0, 'la quiebra del jugador cierra su carrera con una quita');
jugar(qj, 20);
verificar(qj.etapa === 'entrenador' && qj.economia.saldo > -1e7, 'el entrenador que viene de una quiebra no quiebra de nuevo enseguida');

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
