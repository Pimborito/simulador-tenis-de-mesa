// Revisión de lo que trae cada partida guardada sin abrirla (v0.106.0): el club de la vida y hasta dónde llegó (comedor, club o granTorneo; engine/carrera/hastaDonde.js).
// Uso: node pruebas/revisiones/hasta-donde.js [semilla]
// Qué tiene que dar: todo "ok"; cada línea empieza con "ok" o "MAL" y al final dice "errores 0".
import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { decisionesDeLaSemana } from '../../engine/carrera/decisorAutomatico.js';
import { hastaDondeLlego, anotarHastaDonde } from '../../engine/carrera/hastaDonde.js';
import { iniciarComoAyudante } from '../../engine/entrenador/etapa.js';
import { registrarSemanaDeAlumnos } from '../../engine/entrenador/prestigio.js';
import { cabeceraDe, empaquetar, desempaquetar, resumenDe } from '../../guardado/formato.js';
import { crearGuardado } from '../../guardado/guardado.js';
import { crearAlmacenEnMemoria } from '../../guardado/almacen.js';
import { crearJuego } from '../../api/juego.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 7);
const nueva = () => crearPartida({ semilla, arranque: 'deAdolescente', familia: 'media' });
const con = (cambio) => { const p = nueva(); cambio(p); return hastaDondeLlego(p); };
const federado = (p, division) => { p.usuario.tmt.perfil = null; Object.assign(p.usuario.federacion, { division, posicion: 200 }); };

console.log('1. Los escalones del jugador');
verificar(con(() => {}) === 'comedor', 'al empezar: comedor');
verificar(con((p) => federado(p, 'octava')) === 'comedor' && con((p) => federado(p, 'septima')) === 'club', 'federado sigue en el comedor hasta que sube de división');
verificar(con((p) => { p.carrera.titulos.superSeries = 1; }) === 'club', 'su primer título también lo lleva al club');
verificar(con((p) => { p.carrera.titulos.tmt = 9; p.carrera.titulos.interescuelas = 2; }) === 'comedor', 'los del TMT y el Interescuelas no cuentan');
const jugo = (t) => con((p) => p.carrera.torneos.push({ anio: 2027, semana: 5, nivel: 1, wo: false, nombre: 'Uno', ...t }));
verificar(jugo({ tipo: 'nacional', categoria: 'Sub-19 Damas' }) === 'granTorneo' && jugo({ tipo: 'nacional', categoria: 'Todo Competidor' }) === 'granTorneo' && jugo({ tipo: 'abierto', categoria: 'Sub-23 Damas' }) === 'granTorneo', 'ganar el Campeonato Argentino o un abierto desde Sub-19: gran torneo');
verificar(jugo({ tipo: 'nacional', categoria: 'Sub-17 Damas' }) === 'comedor' && jugo({ tipo: 'nacional', categoria: 'Sub-19 Damas', nivel: 2 }) === 'comedor' && jugo({ tipo: 'nacional', categoria: 'Sub-19 Damas', llave: 'B' }) === 'comedor' && jugo({ tipo: 'abierto', categoria: 'Todo Competidor', nombre: 'Regional Abierto 2027 (sede ANTM)' }) === 'comedor', 'en Sub-17, perdiendo la final, en la llave B o en un Regional, no');
verificar(jugo({ tipo: 'continental', nivel: 5, categoria: 'Sudamericano Sub-15 y Sub-19 2027, Equipos Sub-19 Damas' }) === 'granTorneo' && jugo({ tipo: 'continental', nivel: 1, categoria: 'Sudamericano Sub-15 y Sub-19 2027, Equipos Sub-15 Damas' }) === 'comedor', 'jugar con la Selección desde Sub-19 alcanza; en Sub-15, no');
verificar(jugo({ tipo: 'wtt', nivel: 6, categoria: 'mayores' }) === 'comedor' && con((p) => { p.carrera.torneos.push({ tipo: 'wtt', nombre: 'Copa', categoria: 'mayores', anio: 2027, semana: 5, nivel: 6, wo: false }); p.usuario.historial.viajes.push({ evento: 'Copa', anio: 2027, semana: 5, pagaLaFederacion: true }); }) === 'granTorneo', 'un torneo del circuito cuenta si lo mandó la federación');
{
  const p = nueva();
  federado(p, 'septima'); anotarHastaDonde(p);
  federado(p, 'octava');
  verificar(hastaDondeLlego(p) === 'club', 'si baja de división, no vuelve al comedor');
}

console.log('2. El entrenador');
{
  const p = nueva();
  p.usuario.edad = 18; // antes no se puede dejar de jugar
  retirarse(p);
  verificar(hastaDondeLlego(p) === 'club', 'arranca en el club, aunque de jugador no haya salido del comedor');
  iniciarComoAyudante(p, p.ofertasPendientes.entrenador[0].clubId);
  p.entrenador.cargosDeTecnico.push({ categoria: 'sub11', desde: { anio: 2027 } });
  verificar(hastaDondeLlego(p) === 'club', 'dirigir menores no alcanza');
  p.entrenador.cargosDeTecnico.push({ categoria: 'mayores', desde: { anio: 2028 } });
  verificar(hastaDondeLlego(p) === 'granTorneo', 'dirigir la Mayor, sí');
  p.entrenador.cargosDeTecnico = [];
  const alumno = p.mundo.jugadores.find((j) => !j.retirado);
  const ganaEl = (clave) => registrarSemanaDeAlumnos(p.entrenador, [alumno], { nacional: { competencias: [{ clave, podio: [{ puesto: 'Campeón', ids: [alumno.id] }] }] } });
  ganaEl('sub13-m');
  verificar(hastaDondeLlego(p) === 'club', 'un alumno campeón nacional Sub-13, no');
  ganaEl('sub19-m');
  verificar(p.entrenador.titulosNacionalesDeAlumnos === 1 && hastaDondeLlego(p) === 'granTorneo', 'en Sub-19, sí');
  delete p.entrenador.titulosNacionalesDeAlumnos;
  const dirigiendo = (categoria) => { p.entrenador.tecnico = { categoria, torneos: [{ medallas: { oro: 0, plata: 1, bronce: 0 } }] }; return hastaDondeLlego(p); };
  verificar(dirigiendo('sub15') === 'club' && dirigiendo('sub19') === 'granTorneo', 'una medalla con la Selección cuenta desde Sub-19');
  p.entrenador.tecnico = null;
  const r = resumenDe(p);
  verificar(r.club.id === p.entrenador.clubId && r.club.nombre, `su club es donde trabaja: ${r.club.nombre}`);
  p.entrenador.clubId = null;
  verificar(resumenDe(p).club === null, 'sin club, viene vacío');
}

console.log('3. La lista de guardadas');
{
  const p = nueva();
  jugarSemana(p, decisionesDeLaSemana(p));
  verificar(p.carrera.hastaDonde !== undefined, 'se anota al cerrar la semana');
  const club = p.mundo.clubes.find((c) => c.id === p.usuario.clubId);
  const { resumen } = cabeceraDe(empaquetar(p));
  verificar(resumen.club.id === club.id && resumen.club.nombre === club.nombre && resumen.hastaDonde === p.carrera.hastaDonde, `la cabecera lo trae: ${JSON.stringify(resumen)}`);
  verificar(desempaquetar(empaquetar(p)).carrera.hastaDonde === p.carrera.hastaDonde, 'guardada y cargada sigue igual');
  const almacen = crearAlmacenEnMemoria();
  const juego = crearJuego({ partida: p, guardado: crearGuardado({ almacen }) });
  await juego.enviar({ tipo: 'guardar', ranura: 'manual1' });
  const lista = (await juego.enviar({ tipo: 'guardados' })).ranuras;
  verificar(lista[0].club.id === club.id && lista[0].hastaDonde, 'la API lo da en `guardados`');
  const { club: c, hastaDonde, ...vieja } = resumen;
  await almacen.guardar('manual2', new Uint8Array(1), { formato: 22, fecha: 1, resumen: vieja });
  const deAntes = (await juego.enviar({ tipo: 'guardados' })).ranuras.find((x) => x.ranura === 'manual2');
  verificar(deAntes.nombre && deAntes.club === null && deAntes.hastaDonde === null, 'las guardadas antes se listan igual, con los dos datos vacíos');
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
