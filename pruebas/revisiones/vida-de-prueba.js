// Revisión de las vidas de prueba (v0.151.0): que nada de eso ande en una vida normal ni la pise, que cada cambio deje la partida jugable, que cada situación sea la que dice y que
// adelantar llegue donde se le pide. Mira engine/vidaDePrueba/, api/vidaDePrueba.js, api/vistas/vidaDePrueba.js y las ranuras de guardado/guardado.js.
// Uso: node pruebas/revisiones/vida-de-prueba.js [semilla]   Qué tiene que dar: todo "ok" y al final "errores 0".

import { crearJuego } from '../../api/juego.js';
import { ADELANTAR, SITUACIONES } from '../../data/vidaDePrueba.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { crearAlmacenEnMemoria } from '../../guardado/almacen.js';
import { crearGuardado } from '../../guardado/guardado.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 4);
const camposDe = (juego) => juego.enviar({ tipo: 'ver', pantalla: 'vidaDePrueba' }).datos.grupos.flatMap((g) => g.campos);
const campo = (juego, clave) => camposDe(juego).find((c) => c.clave === clave);
const bienEscrito = (datos) => !/undefined|NaN|\{\w+\}/.test(JSON.stringify(datos));

/** Una vida de prueba en una situación, sin partidos en vivo. */
async function enSituacion(cual, op = {}) {
  const juego = crearJuego(op);
  juego.enviar({ tipo: 'ajustes', partidosEnVivo: 'ninguno' });
  const r = await juego.enviar({ tipo: 'situacion', cual, semilla });
  return { juego, r };
}
/** Juega semanas contestando lo de siempre. Devuelve el primer error, o null, y los tipos de freno que salieron. */
function jugar(juego, semanas) {
  const frenos = [];
  for (let i = 0; i < semanas; i++) {
    juego.enviar({ tipo: 'decidir', automatico: true });
    let r = juego.enviar({ tipo: 'continuar' });
    while (r.ok && r.estado.freno) { frenos.push(r.estado.freno.tipo); r = juego.enviar({ tipo: 'responder', freno: r.estado.freno.id, clave: 'porDefecto' }); }
    if (!r.ok) return { error: r.motivo, frenos };
    if (r.estado.estado === 'finDeVida') break;
  }
  return { error: null, frenos };
}

console.log('1. Una vida normal');
{
  const guardado = crearGuardado({ almacen: crearAlmacenEnMemoria() });
  const juego = crearJuego({ guardado });
  juego.enviar({ tipo: 'ajustes', partidosEnVivo: 'ninguno' });
  verificar(juego.enviar({ tipo: 'situaciones' }).situaciones.length === Object.keys(SITUACIONES).length, 'las situaciones se ven sin tener una partida');
  juego.enviar({ tipo: 'nuevaPartida', semilla, nombre: 'La de verdad' });
  jugar(juego, 2);
  const antes = JSON.stringify([juego._partida().usuario, juego._partida().economia]);
  const rechazos = [{ tipo: 'editar', que: 'plata', valor: 1e6 }, { tipo: 'adelantar', hasta: { hecho: 'finDeAnio' } }].map((m) => juego.enviar(m));
  verificar(rechazos.every((r) => !r.ok) && JSON.stringify([juego._partida().usuario, juego._partida().economia]) === antes, `no se puede tocar ("${rechazos[0].motivo}")`);
  const v = juego.enviar({ tipo: 'ver', pantalla: 'vidaDePrueba' }).datos;
  verificar(!juego.enviar({ tipo: 'estado' }).estado.dePrueba && !v.dePrueba && !v.grupos.length, 'y no figura como de prueba');

  console.log('\n2. No se pisan');
  const anterior = structuredClone(juego.enviar({ tipo: 'estado' }).estado.fecha);
  const r = await juego.enviar({ tipo: 'situacion', cual: 'convocado', semilla });
  const { ranuras } = await juego.enviar({ tipo: 'guardados' });
  verificar(r.ok && r.estado.dePrueba && ranuras.length === 1 && ranuras[0].nombre === 'La de verdad' && ranuras[0].semana === anterior.semana, 'al abrir una de prueba, la que se estaba jugando queda guardada');
  const enManual = await juego.enviar({ tipo: 'guardar', ranura: 'manual1' });
  const suya = await juego.enviar({ tipo: 'guardar' });
  const lista = await juego.enviar({ tipo: 'guardados' });
  verificar(!enManual.ok && suya.ok && suya.ranura === 'prueba' && lista.ranuras.length === 1 && lista.prueba.dePrueba, `la de prueba solo se guarda en su lugar ("${enManual.motivo}")`);
  await guardado.autoguardar(juego._partida());
  verificar(Object.keys(await guardado.listar()).length === 2 && (await guardado.ultima()) !== 'prueba', 'también al autoguardar, y seguir jugando abre la normal');
  const vuelta = await juego.enviar({ tipo: 'cargarUltima' });
  const cruzada = await juego.enviar({ tipo: 'guardar', ranura: 'prueba' });
  verificar(vuelta.ok && !vuelta.estado.dePrueba && vuelta.estado.persona.nombre === 'La de verdad' && !cruzada.ok, `y la normal no puede ir al lugar de la de prueba ("${cruzada.motivo}")`);
  const otra = await juego.enviar({ tipo: 'cargar', ranura: 'prueba' });
  verificar(otra.ok && otra.estado.dePrueba && juego.enviar({ tipo: 'editar', que: 'plata', valor: 5e6 }).ok, 'al volver a abrirla sigue siendo de prueba');
  juego.enviar({ tipo: 'nuevaPartida', semilla, dePrueba: true });
  verificar(juego.enviar({ tipo: 'estado' }).estado.dePrueba, 'una partida nueva también puede nacer de prueba');
  const { base64 } = await juego.enviar({ tipo: 'exportar' });
  verificar((await juego.enviar({ tipo: 'importar', base64 })).estado.dePrueba, 'y no lo pierde al exportarla y traerla');
  await juego.enviar({ tipo: 'cargarUltima' });
  const copia = (await juego.enviar({ tipo: 'exportar' })).base64;
  verificar(!(await juego.enviar({ tipo: 'importar', base64: copia })).estado.dePrueba && (await juego.enviar({ tipo: 'importar', base64: copia, dePrueba: true })).estado.dePrueba, 'un archivo se puede traer como vida de prueba');
}

console.log('\n3. Cada situación');
const COMO = {
  convocado: (p, { frenos }) => p.mundo.internacional.seleccion.porAnio[2027]['mayores-m']?.titulares.concat(p.mundo.internacional.seleccion.porAnio[2027]['mayores-f'].titulares).includes(p.usuario.id) && frenos.includes('seleccion'),
  conDeuda: (p, { saldo }) => saldo < 0,
  ayudante: (p) => p.entrenador.rol === 'ayudante',
  principal: (p) => p.entrenador.rol === 'principal' && !p.club,
  clubPropio: (p) => Boolean(p.club) && p.club.caja.saldo > 0,
  porRetirarse: (p, { frenos }) => frenos.includes('retiroDisponible'),
};
for (const cual of Object.keys(SITUACIONES)) {
  const { juego, r } = await enSituacion(cual);
  const saldo = r.ok ? juego._partida().economia.saldo : 0;
  const jugada = r.ok ? jugar(juego, 2) : { error: r.motivo, frenos: [] };
  verificar(r.ok && r.estado.dePrueba && !jugada.error && COMO[cual](juego._partida(), { ...jugada, saldo }), `${SITUACIONES[cual].texto}: ${jugada.error ?? `${r.estado.persona.edad} años, ${r.estado.fechaEscrita}; ${jugada.frenos.join(', ') || 'sin avisos'}`}`);
}

console.log('\n4. Cambiar cada cosa');
for (const cual of ['convocado', 'clubPropio']) {
  const { juego } = await enSituacion(cual);
  jugar(juego, 30); // para que el Ranking Nacional tenga gente
  const campos = camposDe(juego);
  verificar(bienEscrito(campos) && campos.every((c) => c.texto && (c.puede || c.motivo)), `${campos.length} cosas para cambiar de ${cual === 'convocado' ? 'jugador' : 'entrenador'}, bien escritas`);
  const malas = [];
  let cambios = 0;
  const probar = (clave, valor, da = valor, margen = 0) => {
    const r = juego.enviar({ tipo: 'editar', que: clave, valor });
    const queda = campo(juego, clave)?.valor;
    cambios += 1;
    if (!r.ok || (typeof da === 'number' ? Math.abs(queda - da) > margen : JSON.stringify(queda) !== JSON.stringify(da))) malas.push(`${clave} ${JSON.stringify(valor)}: ${r.motivo ?? `quedó ${JSON.stringify(queda)}`}`);
  };
  for (const c of campos.filter((x) => x.puede)) {
    if (c.tipo === 'numero') {
      const { min, max } = campo(juego, c.clave);
      for (const valor of [min, max, Math.round((min + max) / 2)]) probar(c.clave, valor, valor, c.clave.startsWith('puesto') ? 3 : 0);
      if ([min - 1, max + 1, 1.5, '7', null].some((valor) => juego.enviar({ tipo: 'editar', que: c.clave, valor }).ok)) malas.push(`${c.clave} acepta algo fuera de sus límites`);
    } else if (c.tipo === 'opcion') {
      for (const { clave } of [c.opciones[0], c.opciones.at(-1)]) probar(c.clave, clave);
      if (juego.enviar({ tipo: 'editar', que: c.clave, valor: 'nada' }).ok) malas.push(`${c.clave} acepta una opción que no existe`);
    } else {
      for (const g of c.opciones.gravedades) probar('lesion', { zona: 'codo', gravedad: g.clave, semanas: g.max });
      probar('lesion', null);
      if (juego.enviar({ tipo: 'editar', que: 'lesion', valor: { zona: 'codo', gravedad: 'leve', semanas: 20 } }).ok) malas.push('acepta una lesión leve de 20 semanas');
    }
    const { error } = jugar(juego, 1);
    if (error) malas.push(`${c.clave}: después no se puede jugar (${error})`);
  }
  verificar(!malas.length, `los ${cambios} cambios quedan como se pidieron y se sigue jugando${malas.length ? `: ${malas.join('; ')}` : ''}`);
}
{
  const { juego } = await enSituacion('convocado');
  juego.enviar({ tipo: 'nuevaPartida', semilla, dePrueba: true });
  jugar(juego, 60);
  const p = juego._partida();
  const [edad, alEmpezar] = [p.usuario.edad, p.carrera.inicio.edad];
  juego.enviar({ tipo: 'editar', que: 'edad', valor: 20 });
  verificar(p.usuario.edad === 20 && p.carrera.inicio.edad === alEmpezar + 20 - edad && p.carrera.anios.every((a) => a.edad <= 20) && p.usuario.vida.dejoLosEstudios && !jugar(juego, 3).error, `de ${edad} a 20 años: terminó la escuela y su historia se corre con él`);
  juego.enviar({ tipo: 'editar', que: 'edad', valor: 13 });
  verificar(p.usuario.edad === 13 && p.usuario.vida.estudio === 'nada' && !p.usuario.vida.dejoLosEstudios && !jugar(juego, 3).error, 'y de vuelta a 13: va a la escuela');
  juego.enviar({ tipo: 'inscribir' });
  juego.enviar({ tipo: 'campamento', tipoDeCampamento: 'club' });
  verificar(Array.isArray(juego.enviar({ tipo: 'editar', que: 'plata', valor: 0 }).sePerdio), 'un cambio dice qué se perdió de lo decidido para la semana');
}

console.log('\n5. Adelantar');
{
  const { juego } = await enSituacion('ayudante');
  const hoy = () => { const { anio, semana } = juego.enviar({ tipo: 'estado' }).estado.fecha; return anio * SEMANAS_POR_ANIO + semana; };
  const { hechos } = juego.enviar({ tipo: 'ver', pantalla: 'vidaDePrueba' }).datos;
  const llegadas = [];
  for (const { clave, texto } of hechos) {
    const { cuando } = juego.enviar({ tipo: 'ver', pantalla: 'vidaDePrueba' }).datos.hechos.find((h) => h.clave === clave);
    let r; let veces = 0;
    do { r = juego.enviar({ tipo: 'adelantar', hasta: { anio: cuando.anio, semana: cuando.semana }, semanas: 10 }); veces += 1; } while (r.ok && !r.avance.llego && !r.avance.corte && veces < 20);
    llegadas.push({ texto, bien: r.ok && r.avance.llego && hoy() === cuando.anio * SEMANAS_POR_ANIO + cuando.semana && r.avance.jugadas <= 10 });
  }
  verificar(hechos.length === Object.keys(ADELANTAR.hechos).length && llegadas.every((x) => x.bien), `llega al principio de cada semana: ${llegadas.map((x) => `${x.texto}${x.bien ? '' : ' (NO)'}`).join(', ')}`);
  const parte = juego.enviar({ tipo: 'adelantar', hasta: { edad: juego._partida().usuario.edad + 2 }, semanas: 5 });
  verificar(parte.ok && parte.avance.jugadas === 5 && !parte.avance.llego && parte.avance.faltan > 40 && !jugar(juego, 1).error, `se puede cortar: jugó 5, faltan ${parte.avance.faltan} para ${parte.avance.texto}, y se sigue jugando`);
  const malas = [{}, { edad: 3 }, { hecho: 'nada' }, { semana: 60 }, { anio: 2020, semana: 5 }, { anio: 3000, semana: 5 }].map((hasta) => juego.enviar({ tipo: 'adelantar', hasta }));
  verificar(malas.every((m) => !m.ok && m.motivo) && !juego.enviar({ tipo: 'adelantar' }).ok, `lo que no se puede lo explica (${malas.map((m) => `"${m.motivo}"`).join(', ')})`);
  juego.enviar({ tipo: 'editar', que: 'edad', valor: 74 });
  let r;
  do r = juego.enviar({ tipo: 'adelantar', hasta: { anio: juego._partida().mundo.anio + 5, semana: 1 }, semanas: 20 }); while (r.ok && !r.avance.llego && !r.avance.corte);
  verificar(r.ok && r.avance.corte?.clave === 'terminoLaVida' && r.estado.estado === 'finDeVida', `si la vida termina antes, se corta ahí ("${r.avance?.corte?.texto}")`);
}

console.log(`\nerrores ${errores}`);
process.exitCode = errores ? 1 : 0;
