// Revisión de cómo es el personaje (v0.111.0): elegirlo al crear la vida y al renacer, lo que sale al azar, lo que hereda, dónde se lee, las partidas viejas, y en qué club
// arranca cada zona.
// Uso: node pruebas/revisiones/aspecto.js [semilla]
// Qué tiene que dar: todo "ok" y al final "errores 0".
import { crearJuego } from '../../api/juego.js';
import { crearAspecto } from '../../engine/carrera/aspecto.js';
import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { iniciarComoPrincipal } from '../../engine/entrenador/etapa.js';
import { retirarseDeEntrenador } from '../../engine/carrera/retiro.js';
import { crearGuardado } from '../../guardado/guardado.js';
import { crearAlmacenEnMemoria } from '../../guardado/almacen.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { migrar } from '../../guardado/migraciones.js';
import { ASPECTO } from '../../data/aspecto.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const semilla = argumento(0, 5);
const ELEGIDO = { cuerpo: 'robusto', cara: 'ancha', piel: 'tono5', pelo: 'trenzas', colorDePelo: 'pelirrojo', anteojos: true };
const COMO_QUEDA = { ...ELEGIDO, barba: 'ninguna' };
const completo = (a) => Object.entries(ASPECTO).every(([parte, { opciones }]) => Object.hasOwn(opciones, a[parte])) && typeof a.anteojos === 'boolean' && a.barba === 'ninguna' && Object.keys(a).length === 7;

console.log('1. Al crear la vida');
const juego = crearJuego({ guardado: crearGuardado({ almacen: crearAlmacenEnMemoria() }) });
const { opciones } = juego.enviar({ tipo: 'estado' }).estado;
{
  verificar(Object.keys(opciones.aspecto).join() === 'cuerpo,cara,piel,pelo,colorDePelo,anteojos' && opciones.aspecto.pelo.length === 14 && opciones.aspecto.piel.length === 6 && Object.values(opciones.aspecto).flat().every((o) => o.texto), `el menú trae las opciones escritas (${Object.values(opciones.aspecto).map((x) => x.length).join(', ')})`);
  const mal = juego.enviar({ tipo: 'nuevaPartida', semilla, aspecto: { pelo: 'cresta' } });
  verificar(!mal.ok && /Pelo/.test(mal.motivo) && juego.enviar({ tipo: 'estado' }).estado.estado === 'menu', `una opción que no existe no crea la vida: ${mal.motivo}`);
  verificar([{ anteojos: 'si' }, { cuerpo: 'toString' }, { nariz: 'larga' }, 'rubio', [], { barba: 'completa' }].every((aspecto) => !juego.enviar({ tipo: 'nuevaPartida', semilla, aspecto }).ok), 'ni con otras cosas mal mandadas');
  const r = juego.enviar({ tipo: 'nuevaPartida', semilla, arranque: 'deChico', zona: 'moron', sexo: 'f', nombre: 'Prueba Uno', aspecto: ELEGIDO });
  verificar(r.ok && igual(r.estado.persona.aspecto, COMO_QUEDA), 'queda lo que eligió');
  verificar(['inicioJugador', 'fichaJugador'].every((pantalla) => { const d = juego.enviar({ tipo: 'ver', pantalla }).datos; return igual((d.persona ?? d).aspecto, COMO_QUEDA); }), 'y se lee en el inicio y en la ficha');
}

console.log('2. Lo que no se elige');
{
  const de = (op) => crearPartida({ semilla, arranque: 'deChico', nombre: 'Prueba Dos', sexo: 'm', ...op });
  const sin = de({}), otra = de({}), parte = de({ aspecto: { pelo: 'largo', anteojos: false } });
  verificar(completo(sin.usuario.aspecto) && igual(sin.usuario.aspecto, otra.usuario.aspecto), `sale al azar y siempre igual: ${JSON.stringify(sin.usuario.aspecto)}`);
  verificar(igual(parte.usuario.aspecto, { ...sin.usuario.aspecto, pelo: 'largo', anteojos: false }), 'elegir una parte no cambia las otras');
  delete sin.usuario.aspecto; delete parte.usuario.aspecto;
  verificar(empaquetar(sin, 0) === empaquetar(parte, 0), 'y el mundo da igual: no gasta el azar de la partida');
  const muchos = Array.from({ length: 600 }, (_, i) => crearAspecto({ id: 'j-801', nombre: 'Igual', sexo: i % 2 ? 'f' : 'm' }, { semilla: i }));
  const cuantos = (clave) => new Set(muchos.map((a) => a[clave])).size;
  verificar(cuantos('cuerpo') === 4 && cuantos('cara') === 3 && cuantos('piel') === 6 && cuantos('pelo') === 14 && cuantos('colorDePelo') === 5 && muchos.every(completo), 'en muchas partidas salen todas las opciones, menos las canas');
  verificar(!muchos.some((a, i) => (i % 2 ? ['rapado', 'copete'] : ['trenzas']).includes(a.pelo)), 'con peinados que van con cada uno');
}

console.log('3. Con qué mano juega, y renacer');
{
  const retirado = () => {
    const p = crearPartida({ semilla, arranque: 'deGrande', edad: 30, familia: 'media', aspecto: { piel: 'tono6', colorDePelo: 'rubio' } });
    retirarse(p); iniciarComoPrincipal(p, p.ofertasPendientes.entrenador[0].clubId);
    p.usuario.edad = 66;
    if (!retirarseDeEntrenador(p).ok) throw new Error('no se pudo retirar');
    return p;
  };
  for (const mano of ['zurda', 'diestra']) {
    const jugador = crearPartida({ semilla, arranque: 'deGrande', edad: 30 }); jugador.usuario.mano = mano;
    const enSuInicio = crearJuego({ partida: jugador }).enviar({ tipo: 'ver', pantalla: 'inicioJugador' }).datos.persona.mano; const manos = [crearJuego({ partida: jugador }).enviar({ tipo: 'estado' }).estado.persona.mano];
    retirarse(jugador); iniciarComoPrincipal(jugador, jugador.ofertasPendientes.entrenador[0].clubId); manos.push(crearJuego({ partida: jugador }).enviar({ tipo: 'estado' }).estado.persona.mano);
    jugador.usuario.edad = 66; retirarseDeEntrenador(jugador); manos.push(crearJuego({ partida: jugador }).enviar({ tipo: 'estado' }).estado.persona.mano);
    verificar([enSuInicio, ...manos].every((m) => m === mano) && jugador.etapa === 'retirado', `la ${mano} se sabe de jugador, de entrenador y retirado`);
  }
  const renacer = (parametros, p = retirado()) => crearJuego({ partida: p }).enviar({ tipo: 'accion', id: 'renacer', parametros });
  const { parametros } = crearJuego({ partida: retirado() }).enviar({ tipo: 'estado' }).estado.acciones[0];
  verificar(igual(parametros.aspecto.opciones, opciones.aspecto) && parametros.aspecto.opcional && parametros.zona.every((z) => z.club.id), 'ofrece las mismas opciones, y las zonas con su club');
  const heredero = renacer({ modo: 'heredero', arranque: 'deChico' }).estado.persona.aspecto;
  verificar(completo(heredero) && heredero.piel === 'tono6' && heredero.colorDePelo === 'rubio', 'el heredero saca la piel y el color de pelo');
  verificar(renacer({ modo: 'heredero', arranque: 'deChico', aspecto: { piel: 'tono1' } }).estado.persona.aspecto.piel === 'tono1', 'si no elige otra cosa');
  const canoso = retirado(); canoso.usuario.aspecto.colorDePelo = 'canas';
  verificar(renacer({ modo: 'heredero', arranque: 'deChico' }, canoso).estado.persona.aspecto.colorDePelo !== 'canas', 'las canas no se heredan');
  verificar(igual(renacer({ modo: 'nuevo', arranque: 'deChico', aspecto: ELEGIDO }).estado.persona.aspecto, COMO_QUEDA), 'una persona nueva es como la eligen');
  const p = retirado();
  verificar(!renacer({ modo: 'nuevo', aspecto: { cara: 'cuadrada' } }, p).ok && p.etapa === 'retirado', 'con algo mal no renace');
}

console.log('4. La barba');
{
  const de = (op) => { const p = crearPartida({ semilla, sexo: 'm', ...op }); const j = crearJuego({ partida: p }); return { p, j, accion: () => j.enviar({ tipo: 'estado' }).estado.acciones.find((a) => a.id === 'cambiarBarba'), cambiar: (barba) => j.enviar({ tipo: 'accion', id: 'cambiarBarba', parametros: { barba } }) }; };
  const chico = de({ arranque: 'deChico' }); const mujer = de({ arranque: 'deGrande', edad: 30, sexo: 'f' }); const grande = de({ arranque: 'deGrande', edad: 30 });
  verificar(!chico.accion().disponible && /18/.test(chico.accion().motivo) && !chico.cambiar('bigote').ok && chico.p.usuario.aspecto.barba === 'ninguna', `de chico no se puede: ${chico.accion().motivo}`);
  verificar(!mujer.accion() && !mujer.cambiar('bigote').ok, 'y es solo para varones');
  const { barba } = grande.accion().parametros;
  verificar(barba.map((o) => o.clave).join() === 'ninguna,corta,completa,candado,bigote' && barba.every((o) => o.texto) && barba.find((o) => o.actual).clave === 'ninguna', `trae las cinco escritas (${barba.map((o) => o.texto).join(', ')}) y cuál tiene`);
  const antes = structuredClone({ ...grande.p.usuario, aspecto: null }); const azar = JSON.stringify(grande.p.azar.obtenerEstado()); const r = grande.cambiar('candado');
  verificar(r.ok && r.estado.persona.aspecto.barba === 'candado' && grande.accion().parametros.barba.find((o) => o.actual).clave === 'candado' && grande.j.enviar({ tipo: 'ver', pantalla: 'inicioJugador' }).datos.persona.aspecto.barba === 'candado', 'se la cambia y se ve enseguida');
  verificar(igual(antes, { ...grande.p.usuario, aspecto: null }) && JSON.stringify(grande.p.azar.obtenerEstado()) === azar, 'sin tocar nada más ni gastar azar');
  verificar(!grande.cambiar('larga').ok && !grande.cambiar(undefined).ok && !grande.cambiar('toString').ok && grande.p.usuario.aspecto.barba === 'candado', 'una que no existe no cambia nada');
  retirarse(grande.p); iniciarComoPrincipal(grande.p, grande.p.ofertasPendientes.entrenador[0].clubId);
  verificar(grande.cambiar('completa').ok && grande.j.enviar({ tipo: 'estado' }).estado.persona.aspecto.barba === 'completa', 'también de entrenador');
  verificar(desempaquetar(empaquetar(grande.p)).usuario.aspecto.barba === 'completa', 'queda guardada');
  grande.p.usuario.edad = 66; retirarseDeEntrenador(grande.p);
  verificar(grande.j.enviar({ tipo: 'accion', id: 'renacer', parametros: { modo: 'heredero', arranque: 'deChico' } }).estado.persona.aspecto.barba === 'ninguna', 'el heredero empieza sin barba');
}

console.log('5. Guardado');
{
  await juego.enviar({ tipo: 'guardar', ranura: 'manual1' });
  const [ranura] = (await juego.enviar({ tipo: 'guardados' })).ranuras.filter((r) => r.ranura === 'manual1');
  verificar(igual(ranura.aspecto, COMO_QUEDA) && ranura.sexo === 'f' && ranura.mano === juego.enviar({ tipo: 'estado' }).estado.persona.mano, 'la ranura lo muestra sin abrirla');
  const p = crearPartida({ semilla, arranque: 'deChico', nombre: 'Prueba Tres' });
  verificar(igual(desempaquetar(empaquetar(p)).usuario.aspecto, p.usuario.aspecto), 'guardada y cargada es igual');
  const esperado = p.usuario.aspecto;
  const vieja = () => { const v = desempaquetar(empaquetar(p)); delete v.usuario.aspecto; return migrar(v, 23, 24).usuario.aspecto; };
  verificar(igual(vieja(), esperado) && igual(vieja(), vieja()), 'una del formato 23 recibe el suyo, siempre el mismo');
  const sinBarba = desempaquetar(empaquetar(p)); delete sinBarba.usuario.aspecto.barba;
  verificar(migrar(sinBarba, 28, 29).usuario.aspecto.barba === 'ninguna', 'y una del formato 28, sin barba');
}

console.log('6. El club de cada zona');
{
  const bien = opciones.zonas.every(({ clave, club }) => crearPartida({ semilla: semilla + 1, zona: clave, mundo: { cantidadJugadores: 60 } }).usuario.clubId === club.id);
  verificar(bien && opciones.zonas.every((z) => z.club.nombre), `el menú dice dónde arranca cada una (${opciones.zonas.length}): ${opciones.zonas.slice(0, 4).map((z) => `${z.texto}, ${z.club.nombre}`).join('; ')}…`);
}

console.log(`\nerrores ${errores}`);
process.exitCode = errores ? 1 : 0;
