// La lista de torneos que jugó el usuario (v0.57): carrera.torneos, torneosDeLaSemana y la pantalla `torneosJugados`.
// Qué mira: que el extractor reconozca cada tipo de cuadro (con datos armados a mano), que en una vida real la lista coincida con los
// títulos de la carrera, que la pantalla filtre y pagine, que sobreviva a guardar y cargar y cuánto pesa el guardado.
// Uso: node pruebas/revisiones/torneos-jugados.js [semilla] [semanas]   Qué tiene que dar: "errores 0".
import { torneosDeLaSemana } from '../../engine/carrera/legado.js';
import { crearJuego } from '../../api/juego.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { gzipSync } from 'node:zlib';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 7);
const semanas = argumento(1, 150);

console.log('1. El extractor con cuadros armados a mano');
const yo = 'u1';
const r = {
  torneos: [{ nombre: 'Super Serie 1', claveCarrera: 'sub15-m', posiciones: [{ id: yo, nivel: 2 }, { id: 'x', nivel: 1 }], partidos: [{ ronda: 'Final', aId: yo, bId: 'x', ganadorId: 'x', sets: [[8, 11], [9, 11], [11, 7]] }, { ronda: 'Semifinal', aId: 'y', bId: yo, ganadorId: yo, sets: [[5, 11], [4, 11], [11, 9]] }] },
    { nombre: 'Grand Slam', granSlam: true, claveCarrera: 'honor', posiciones: [{ id: 'x', nivel: 1 }] }],
  tmt: { torneos: [{ nombre: 'TMT en un club', division: 'octava', posiciones: [{ id: yo, nivel: 1 }] }] },
  interescuelas: [{ nombre: 'Interescuelas', categoria: 'sub14', posiciones: [{ id: yo, wo: true, nivel: 9 }] }],
  nacional: { nombre: 'Campeonato Argentino', competencias: [{ nombre: 'Sub 17', posiciones: [{ ids: [yo], nivel: 3, llave: 'A' }] }] },
  torneosAbiertos: [{ nombre: 'Abierto de la República', competencias: [{ categoria: 'Primera', posiciones: [{ id: 'z', nivel: 1 }] }] }],
  internacional: [{ nombre: 'WTT Contender', lista: 'sub19', argentinos: [{ id: yo, ronda: 4 }] }],
  continentales: [{ nombre: 'Sudamericano 2027', competencias: [{ nombre: 'Equipos', argentinos: [{ ids: [yo, 'k'], nivel: 2, llave: 'A' }] }] }],
  liga: { campeones: [{ categoria: 'Primera', podio: [['a'], [yo], []] }] },
  copa: { campeones: [] },
};
const filas = torneosDeLaSemana(r, yo, { anio: 2027, semana: 5 });
const de = (tipo) => filas.find((f) => f.tipo === tipo);
verificar(filas.length === 7, `7 cuadros del usuario (${filas.length})`);
verificar(de('superSerie')?.nivel === 2 && de('superSerie').ganados === 1 && de('superSerie').perdidos === 1 && de('superSerie').categoria === 'sub15-m', 'Super Serie: final, 1 ganado y 1 perdido');
verificar(!filas.some((f) => f.tipo === 'grandSlam'), 'el Grand Slam sin él no figura');
verificar(de('tmt')?.nivel === 1, 'TMT: campeón');
verificar(de('interescuelas')?.wo === true && de('interescuelas').nivel === null, 'Interescuelas: W.O.');
verificar(de('nacional')?.nivel === 3 && de('abierto') === undefined, 'Nacional: semifinal; el abierto sin él no figura');
verificar(de('wtt')?.nivel === 4 && de('continental')?.nivel === 2, 'WTT y continental');
verificar(de('liga')?.nivel === 2 && filas.every((f) => f.anio === 2027 && f.semana === 5), 'Liga: subcampeón; todas con su fecha');

console.log('2. Una vida real');
const juego = crearJuego({});
juego.enviar({ tipo: 'nuevaPartida', semilla, arranque: 'deAdolescente', familia: 'pudiente' });
for (let i = 0; i < semanas; i++) {
  juego.enviar({ tipo: 'decidir', automatico: true });
  const e = juego.enviar({ tipo: 'continuar' });
  if (e.estado?.estado === 'frenoPendiente') juego.enviar({ tipo: 'responderTodos' });
  if (e.estado?.estado === 'finDeVida') break;
}
const partida = juego._partida();
const lista = partida.carrera.torneos;
console.log(`   ${lista.length} cuadros en ${semanas} semanas; tipos: ${[...new Set(lista.map((f) => f.tipo))].join(', ')}`);
verificar(lista.length > 10, 'el usuario jugó torneos y quedaron anotados');
const cuenta = (tipos) => lista.filter((f) => tipos.includes(f.tipo) && f.nivel === 1).length;
const t = partida.carrera.titulos;
verificar(cuenta(['superSerie', 'grandSlam']) === t.superSeries + t.grandSlam && cuenta(['tmt']) === t.tmt && cuenta(['interescuelas']) === t.interescuelas, `los títulos de la lista coinciden con los de la carrera (${t.superSeries + t.grandSlam} SS/GS, ${t.tmt} TMT, ${t.interescuelas} Interescuelas)`);
verificar(lista.every((f) => f.anio >= 2026 && f.semana >= 1 && f.semana <= 52), 'todas tienen año y semana');

console.log('3. La pantalla');
const v = juego.enviar({ tipo: 'ver', pantalla: 'torneosJugados' }).datos;
verificar(v.resumen.jugados === lista.length && v.torneos.length === Math.min(30, lista.length) && v.pagina === 1, 'resumen y primera página');
verificar(v.torneos[0].anio >= v.torneos.at(-1).anio && v.torneos.every((f) => f.resultado && f.tipoTexto), 'del más nuevo al más viejo y con el resultado escrito');
const tipo = lista[0].tipo;
const porTipo = juego.enviar({ tipo: 'ver', pantalla: 'torneosJugados', tipoDeTorneo: tipo }).datos;
verificar(porTipo.resumen.jugados === lista.filter((f) => f.tipo === tipo).length && porTipo.torneos.every((f) => f.tipo === tipo), 'filtrar por tipo');
const anio = lista[0].anio;
const porAnio = juego.enviar({ tipo: 'ver', pantalla: 'torneosJugados', anio }).datos;
verificar(porAnio.torneos.every((f) => f.anio === anio) && porAnio.anios.includes(anio), 'filtrar por año');
const chicas = juego.enviar({ tipo: 'ver', pantalla: 'torneosJugados', porPagina: 5, pagina: 2 }).datos;
verificar(chicas.pagina === 2 && chicas.torneos.length === Math.min(5, Math.max(0, lista.length - 5)) && chicas.paginas === Math.ceil(lista.length / 5), 'paginar de a 5');
verificar(juego.enviar({ tipo: 'ver', pantalla: 'torneosJugados', pagina: 999 }).datos.pagina >= 1, 'una página que no existe no rompe');

console.log('4. Guardar, cargar y cuánto pesa');
const texto = empaquetar(partida);
const vuelta = desempaquetar(texto);
verificar(JSON.stringify(vuelta.carrera.torneos) === JSON.stringify(lista), 'la lista sobrevive a guardar y cargar');
const sin = empaquetar({ ...partida, carrera: { ...partida.carrera, torneos: [] } });
const peso = (s) => ({ crudo: Buffer.byteLength(s), gzip: gzipSync(s).length });
const con = peso(texto); const sinLista = peso(sin);
console.log(`   guardado: ${(con.crudo / 1024).toFixed(0)} KB crudo, ${(con.gzip / 1024).toFixed(0)} KB comprimido; la lista suma ${((con.crudo - sinLista.crudo) / 1024).toFixed(1)} KB crudo y ${((con.gzip - sinLista.gzip) / 1024).toFixed(1)} KB comprimido para ${lista.length} cuadros`);
verificar(con.gzip - sinLista.gzip < 0.1 * sinLista.gzip, 'la lista comprimida pesa menos del 10 % del guardado');

console.log(`== torneos-jugados errores ${errores}`);
process.exitCode = errores ? 1 : 0;
