// Revisión del escudo y la camiseta de los clubes que no son del catálogo (v0.107.0; engine/club/identidad.js): las piezas son las que dibuja la interfaz, las reglas de los
// colores, elegirla al fundar y cambiarla, la de los que nacen (distintas y sin gastar azar), que llegue con el club a todas las pantallas y los avisos, un club que ya se
// borró, el guardado y las partidas viejas.
// Uso: node pruebas/revisiones/identidad-de-clubes.js [semilla]
// Qué tiene que dar: todo "ok"; cada línea empieza con "ok" o "MAL" y al final dice "errores 0".
import * as PIEZAS from '../../data/identidadDeClubes.js';
import * as coloresDeLaInterfaz from '../../interfaz/prototipos/comun/identidad/colores.js';
import * as escudoDeLaInterfaz from '../../interfaz/prototipos/comun/identidad/escudo.js';
import { PATRONES as patronesDeLaInterfaz } from '../../interfaz/prototipos/comun/identidad/camiseta.js';
import { CLUBES } from '../../data/clubes.js';
import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { iniciarComoPrincipal } from '../../engine/entrenador/etapa.js';
import { abrirAcademiaDelMundo } from '../../engine/vidaDeClubes.js';
import { ponerIdentidadAlAzar, revisarIdentidad, seConfunden } from '../../engine/club/identidad.js';
import { registrarAnio } from '../../engine/carrera/legado.js';
import { salirDelClub } from '../../engine/club/fundar.js';
import { migrar } from '../../guardado/migraciones.js';
import { empaquetar, desempaquetar, resumenDe } from '../../guardado/formato.js';
import { crearJuego } from '../../api/juego.js';
import { describirFreno } from '../../api/frenos.js';
import { PANTALLAS } from '../../api/pantallas.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 7);
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const claves = (o) => Object.keys(o).join();
const MIA = { escudo: { forma: 'rombo', fondo: 'banda', dibujo: 'zorro', iniciales: null, colores: ['violeta', 'ambar', 'marfil'] }, camiseta: { patron: 'uve', colores: ['violeta', 'ambar', 'marfil'] } };
const con = (cambio) => { const x = structuredClone(MIA); cambio(x); return revisarIdentidad(x); };

function principal() {
  const p = crearPartida({ semilla, arranque: 'deGrande', familia: 'media', edad: 35 });
  retirarse(p);
  iniciarComoPrincipal(p, p.ofertasPendientes.entrenador[0].clubId);
  Object.assign(p.entrenador, { semanasEnElRol: 200, prestigio: 60 });
  p.entrenador.formacion.nivel = 3;
  p.economia.saldo = 3e7;
  return p;
}
const fundar = (juego, identidad) => juego.enviar({ tipo: 'accion', id: 'fundarClub', parametros: { nombre: 'Los Zorros', zona: 'berazategui', mesas: 3, aporte: 8e6, ...(identidad ? { identidad } : {}) } });

console.log('1. Las piezas son las que dibuja la interfaz');
verificar(claves(PIEZAS.FORMAS) === claves(escudoDeLaInterfaz.FORMAS) && claves(PIEZAS.FONDOS) === claves(escudoDeLaInterfaz.FONDOS) && claves(PIEZAS.DIBUJOS) === claves(escudoDeLaInterfaz.DIBUJOS) && claves(PIEZAS.PATRONES) === claves(patronesDeLaInterfaz), 'las mismas formas, fondos, dibujos y patrones');
verificar(igual(PIEZAS.COLORES, coloresDeLaInterfaz.COLORES) && igual(PIEZAS.SOLO_DE_DETALLE, coloresDeLaInterfaz.SOLO_DE_DETALLE), 'los mismos colores');
{
  const c = Object.keys(PIEZAS.COLORES);
  verificar(c.every((a) => c.every((b) => seConfunden(a, b) === coloresDeLaInterfaz.seConfunden(a, b))), 'y se confunden los mismos');
}

console.log('2. Las reglas');
verificar(revisarIdentidad(MIA).ok && con((x) => { x.escudo.dibujo = null; x.escudo.iniciales = 'l.ñ'; }).identidad.escudo.iniciales === 'LÑ', 'con dibujo o con iniciales (quedan en mayúscula)');
verificar(con((x) => { x.escudo.iniciales = 'LZ'; }).identidad.escudo.iniciales === null, 'con dibujo no lleva iniciales');
for (const [cambio, texto] of [
  [(x) => { x.escudo.forma = 'nube'; }, 'una forma que no existe'], [(x) => { x.escudo.fondo = 'toString'; }, 'un fondo que no existe'], [(x) => { x.camiseta.patron = null; }, 'sin patrón'],
  [(x) => { x.escudo.dibujo = null; }, 'sin dibujo ni iniciales'], [(x) => { x.escudo.dibujo = null; x.escudo.iniciales = 'ABCD'; }, 'cuatro iniciales'], [(x) => { x.escudo.colores = ['marfil', 'azul', 'rojo']; }, 'marfil de principal'],
  [(x) => { x.camiseta.colores = ['azul', 'azul', 'rojo']; }, 'el mismo color dos veces'], [(x) => { x.camiseta.colores = ['azul', 'rojo']; }, 'dos colores'], [(x) => { x.escudo.colores = ['pino', 'petroleo', 'marfil']; }, 'dos colores que se confunden'],
]) { const r = con(cambio); verificar(!r.ok && r.motivo, `no se acepta ${texto}: "${r.motivo}"`); }
verificar(!revisarIdentidad(null).ok && !revisarIdentidad('hola').ok, 'ni cualquier cosa');

console.log('3. Fundar y cambiarla');
const p = principal();
const juego = crearJuego({ partida: p });
{
  const piezas = juego.enviar({ tipo: 'arte' }).arte.identidadDeClubes;
  verificar(piezas.formas.length === 10 && piezas.dibujos.length === 16 && piezas.colores.length === 16 && piezas.colores.find((c) => c.id === 'marfil').soloDeDetalle, 'las piezas están en `arte`');
  verificar(!fundar(juego, { ...MIA, camiseta: { patron: 'nube' } }).ok && !p.club, 'con una identidad que no sirve no se funda ni se cobra');
  const r = fundar(juego, MIA);
  verificar(r.ok && igual(r.resultado.club.identidad, MIA), 'fundar con la elegida');
  const otra = structuredClone(MIA); otra.camiseta.patron = 'aros';
  juego.enviar({ tipo: 'responderTodos' });
  const c = juego.enviar({ tipo: 'accion', id: 'cambiarIdentidad', parametros: { identidad: otra } });
  verificar(c.ok && igual(juego.enviar({ tipo: 'ver', pantalla: 'club' }).datos.identidad, otra), 'después se cambia el diseño de la camiseta');
  for (const [cambio, motivo] of [[(x) => { x.escudo.forma = otra.escudo.forma === 'redondo' ? 'gallardete' : 'redondo'; }, 'escudo'], [(x) => { x.camiseta.colores.reverse(); }, 'colores']]) {
    const mal = structuredClone(otra); cambio(mal);
    const d = juego.enviar({ tipo: 'accion', id: 'cambiarIdentidad', parametros: { identidad: mal } });
    verificar(!d.ok && igual(juego.enviar({ tipo: 'ver', pantalla: 'club' }).datos.identidad, otra), `no se cambia: ${d.motivo ?? motivo}`);
  }
  const q = principal();
  verificar(fundar(crearJuego({ partida: q })).ok && revisarIdentidad(q.mundo.clubes.at(-1).identidad).ok, 'si no la elige, le toca una');
}

console.log('4. Los que nacen');
{
  const q = crearPartida({ semilla, arranque: 'deGrande', familia: 'media' });
  const nuevos = Array.from({ length: 40 }, () => abrirAcademiaDelMundo(q.mundo, q.azar));
  verificar(nuevos.every((c) => revisarIdentidad(c.identidad).ok), '40 academias, todas con una que cumple las reglas');
  verificar(new Set(nuevos.map((c) => JSON.stringify(c.identidad.escudo))).size === 40 && new Set(nuevos.map((c) => JSON.stringify(c.identidad.camiseta))).size === 40, 'ningún escudo ni camiseta repetidos');
  verificar(new Set(nuevos.slice(0, 20).map((c) => [...c.identidad.escudo.colores.slice(0, 2)].sort().join())).size === 20, 'y ninguna pareja de colores principales repetida entre 20');
  const antes = q.azar.obtenerEstado();
  ponerIdentidadAlAzar(q.mundo, { id: 'club-x', nombre: 'Club Tres Ases' });
  verificar(igual(q.azar.obtenerEstado(), antes), 'no gasta el azar de la partida');
  verificar(q.mundo.clubes.filter((c) => CLUBES.some((x) => x.id === c.id)).every((c) => !c.identidad), 'los del catálogo no la llevan');
}

console.log('5. Llega con el club');
{
  const mio = p.mundo.clubes.find((c) => c.id === p.club.clubId);
  const e = juego.enviar({ tipo: 'estado' }).estado;
  verificar(e.persona.clubId === mio.id && igual(e.persona.identidadDelClub, mio.identidad), 'en `estado.persona`');
  for (const pantalla of ['inicio', 'plantel']) verificar(igual(juego.enviar({ tipo: 'ver', pantalla }).datos.identidadDelClub, mio.identidad), `en \`${pantalla}\``);
  verificar(igual(juego.enviar({ tipo: 'ver', pantalla: 'mundo' }).datos.clubes.activos.find((c) => c.id === mio.id).identidad, mio.identidad), 'en `mundo`');
  verificar(igual(resumenDe(p).club.identidad, mio.identidad), 'en la lista de guardadas');

  const j = crearPartida({ semilla, arranque: 'deAdolescente', familia: 'media' });
  const nuevo = abrirAcademiaDelMundo(j.mundo, j.azar);
  j.usuario.clubId = nuevo.id;
  const deJugador = crearJuego({ partida: j });
  verificar(igual(deJugador.enviar({ tipo: 'ver', pantalla: 'inicioJugador' }).datos.identidadDelClub, nuevo.identidad) && igual(deJugador.enviar({ tipo: 'ver', pantalla: 'plantilla' }).datos.club.identidad, nuevo.identidad), 'en el inicio y la semana del jugador');
  const oferta = describirFreno(j, { tipo: 'ofertaClub', ofertas: [{ clubId: nuevo.id }, { clubId: 'river' }] }).publico.datos.ofertas;
  verificar(igual(oferta[0].identidadDelClub, nuevo.identidad) && oferta[0].club === nuevo.nombre && oferta[1].identidadDelClub === null && oferta[1].clubId === 'river', 'en las ofertas de pase (null en uno del catálogo)');
  registrarAnio(j.carrera, j.mundo, j.usuario, j.mundo.anio);
  const cargada = desempaquetar(empaquetar(j));
  j.mundo.clubes = j.mundo.clubes.filter((c) => c !== nuevo);
  j.usuario.clubId = 'river';
  const historia = deJugador.enviar({ tipo: 'ver', pantalla: 'historia' }).datos;
  verificar(historia.anios[0].club.nombre === nuevo.nombre && igual(historia.anios[0].club.identidad, nuevo.identidad) && historia.club.identidad === null, 'en la historia, aunque el club ya se haya borrado');
  verificar(igual(cargada.mundo.clubes.find((c) => c.id === nuevo.id).identidad, nuevo.identidad) && igual(cargada.carrera.anios[0].identidad, nuevo.identidad), 'guardada y cargada sigue igual');

  // En todas las pantallas: un club con su id y su nombre trae `identidad`, y el que va solo con el nombre trae al lado `clubId` e `identidadDelClub`.
  const faltan = new Set();
  const mirar = (partida, pantalla) => {
    const nombres = new Map(partida.mundo.clubes.map((c) => [c.id, c.nombre]));
    const recorrer = (x, ruta) => {
      if (!x || typeof x !== 'object') return;
      if (nombres.has(x.id) && x.nombre === nombres.get(x.id) && !('identidad' in x)) faltan.add(ruta);
      if (typeof x.club === 'string' && [...nombres.values()].includes(x.club) && !('identidadDelClub' in x && 'clubId' in x)) faltan.add(`${ruta}.club`);
      for (const [k, y] of Object.entries(x)) recorrer(y, Array.isArray(x) ? ruta : `${ruta}.${k}`);
    };
    const deEse = crearJuego({ partida });
    recorrer(pantalla ? deEse.enviar({ tipo: 'ver', pantalla }) : deEse.enviar({ tipo: 'estado' }), pantalla ?? 'estado');
  };
  const sinClub = principal();
  for (const [partida, etapa] of [[p, 'entrenador'], [sinClub, 'entrenador'], [cargada, 'jugador']]) {
    mirar(partida, null);
    for (const [nombre, { para }] of Object.entries(PANTALLAS)) if (para.includes(etapa)) mirar(partida, nombre);
  }
  verificar(faltan.size === 0, `en ninguna pantalla falta: ${[...faltan].join(', ') || 'están todas'}`);

  const { identidad } = mio;
  salirDelClub(p, 'cerrar');
  verificar(igual(p.entrenador.clubesPropios.at(-1).identidad, identidad), 'y queda en los clubes propios que tuvo');
}

console.log('6. Una partida vieja');
{
  const v = crearPartida({ semilla, arranque: 'deAdolescente', familia: 'media' });
  const nuevo = abrirAcademiaDelMundo(v.mundo, v.azar);
  v.usuario.clubId = nuevo.id;
  registrarAnio(v.carrera, v.mundo, v.usuario, v.mundo.anio);
  const esperada = nuevo.identidad;
  delete nuevo.identidad; delete v.carrera.anios[0].identidad;
  migrar(v, 22, 23);
  verificar(v.version === 23 && igual(nuevo.identidad, esperada) && igual(v.carrera.anios[0].identidad, esperada), 'del formato 22 al 23, cada club nuevo recibe la suya, también en la historia');
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
