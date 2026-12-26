// Revisión de lo que se dice de los torneos y de la vida afuera (v0.131.0): de qué fue cada torneo, qué pasó en un selectivo, los que no jugó por estar de viaje, vivir en Europa,
// las ofertas y los textos de la lesión y de la ayuda de la familia. Mira api/vistas/torneosJugados.js, api/vistas/europa.js, api/vistas/jugador.js y api/frenos.js.
// Uso: node pruebas/revisiones/lo-de-afuera-escrito.js [semilla]   Qué tiene que dar: todo "ok" y al final "errores 0".
import { crearPartida } from '../../engine/carrera/partida.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { decisionesDeLaSemana } from '../../engine/carrera/decisorAutomatico.js';
import { avanzarSemanaMundo } from '../../engine/mundo.js';
import { salirDeViaje } from '../../engine/jugador.js';
import { torneosDeLaSemana } from '../../engine/carrera/legado.js';
import { cerrarLaCuenta } from '../../engine/economia/cierre.js';
import { margenDeDeuda } from '../../engine/economia/cuenta.js';
import { vistaDeTorneosJugados } from '../../api/vistas/torneosJugados.js';
import { vidaEnEuropa, ofertaDeEuropa } from '../../api/vistas/europa.js';
import { describirFreno } from '../../api/frenos.js';
import { crearJuego } from '../../api/juego.js';
import { EVENTOS_CALENDARIO, SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { ZONAS_LESION } from '../../data/lesiones.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 7);
const freno = (partida, delMotor) => describirFreno(partida, delMotor).publico;
const fila = (f) => ({ anio: 2027, semana: 5, categoria: null, nivel: null, wo: false, ganados: 0, perdidos: 0, partidos: [], ...f });
const vistas = (torneos) => vistaDeTorneosJugados({ carrera: { torneos: torneos.map(fila) }, usuario: { cruces: {} }, mundo: { jugadores: [], padrones: {}, internacional: { selecciones: {}, resto: { jugadores: [] } } } }).torneos.reverse();

console.log('1. De qué fue cada torneo');
{
  const nuevas = vistas([
    { tipo: 'nacional', nombre: 'Campeonato Argentino', categoria: 'Sub-15 Damas', modalidad: 'mixto', nivel: 2, llave: 'A' }, { tipo: 'nacional', nombre: 'Campeonato Argentino', categoria: 'Sub-15 Damas', modalidad: 'equipos', nivel: 1, llave: 'A' },
    { tipo: 'nacional', nombre: 'Campeonato Argentino', categoria: 'Sub-15 Damas', modalidad: 'individual', nivel: 1, llave: 'B' }, { tipo: 'nacional', nombre: 'Campeonato Argentino', categoria: 'Sub-15 Damas', modalidad: 'dobles', nivel: 6, llave: null },
  ]);
  verificar(nuevas.map((f) => f.modalidadTexto).join() === 'Dobles mixto,Equipos,Individual,Dobles', 'las cuatro del Campeonato Argentino se distinguen');
  verificar(nuevas[2].resultado === 'Campeón de la llave B' && nuevas[3].resultado === 'Quedó afuera en los grupos', `y se dice si fue en la llave B o en los grupos ("${nuevas[2].resultado}", "${nuevas[3].resultado}")`);
  const viejas = vistas([
    { tipo: 'continental', nombre: 'Sudamericano 2028', categoria: 'Sudamericano 2028, Dobles mixto Sub-19', nivel: 3 }, { tipo: 'wtt', nombre: 'WTT Youth Contender Lima, Dobles mixto Sub-15', categoria: 'sub15' },
    { tipo: 'wtt', nombre: 'WTT Contender Lima, Sub-19 Caballeros', categoria: 'sub19', nivel: 4 }, { tipo: 'nacional', nombre: 'Campeonato Argentino', categoria: 'Sub-15 Damas', nivel: 3, partidos: [{ modalidad: 'dobles', rivalIds: ['a', 'b'], sets: [] }] },
    { tipo: 'nacional', nombre: 'Campeonato Argentino', categoria: 'Sub-15 Damas', nivel: 3 }, { tipo: 'superSerie', nombre: 'Súper Serie Menores 1/2/2027 - Sub-15', nivel: 1 },
  ]);
  verificar(viejas.map((f) => f.modalidad).join() === 'mixto,mixto,individual,dobles,,individual', 'las guardadas antes la sacan del nombre o de sus partidos, y si no se sabe no se inventa');
  verificar(viejas[1].resultado === 'Quedó afuera antes del cuadro principal', `un WTT sin ronda ya no dice "Sin dato" ("${viejas[1].resultado}")`);
}

console.log('2. El selectivo');
{
  const partido = { ronda: 'Final', aId: 'yo', bId: 'x', ganadorId: 'yo', sets: [] };
  const selectivo = (en) => ({ selectivos: [{ nombre: 'Selectivo Sub-19 Damas 2027', categoria: 'sub19', sexo: 'f', partidosDelUsuario: [partido], selectivos: [{ resultados: [{ id: 'yo', nivel: 1 }] }], titulares: [], suplentes: [], ...en }] });
  const de = (en) => vistas(torneosDeLaSemana(selectivo(en), 'yo', { anio: 2027, semana: 5 }))[0].resultado;
  const [titular, suplente, afuera] = [de({ titulares: ['yo'] }), de({ suplentes: ['yo'] }), de({})];
  verificar(/titular/.test(titular) && /suplente/.test(suplente) && /No clasificó/.test(afuera), `dice cómo le fue: "${titular}", "${suplente}", "${afuera}"`);
  verificar(vistaDeTorneosJugados({ carrera: { torneos: [fila({ tipo: 'selectivo', nombre: 'Selectivo', nivel: 1, clasifico: 'titular' })] }, usuario: {}, mundo: {} }).resumen.titulos === 0, 'y no cuenta como un título');
}

console.log('3. Los torneos de acá, estando de viaje');
{
  const p = crearPartida({ semilla, arranque: 'deAdolescente', familia: 'pudiente' });
  const { semana } = EVENTOS_CALENDARIO.find((e) => e.tipo === 'grandSlam');
  while (p.mundo.semana !== semana) jugarSemana(p, {});
  if (!p.usuario.federacion?.division) Object.assign(p.usuario, { federacion: { ...p.usuario.federacion, division: 'quinta' } });
  // Sale de viaje apenas empieza el calendario, como quien vuelve de un WTT o del Sudamericano.
  const alAbrirEvento = (e) => { if (e?.tipo === 'internacional') salirDeViaje(p.usuario, { evento: 'WTT Contender', cansancio: 0 }); };
  const jugados = p.usuario.historial.partidosJugados;
  const r = avanzarSemanaMundo(p.mundo, p.azar, { jugadorUsuario: p.usuario, inscripcionesUsuario: { grandSlam: true, tmt: { torneoId: p.mundo.tmt.proximos[0]?.id } }, alAbrirEvento });
  const suyas = torneosDeLaSemana(r, p.usuario.id, { anio: 2027, semana }).filter((f) => ['grandSlam', 'tmt'].includes(f.tipo));
  verificar(r.torneos.some((t) => t.instancia) && !suyas.length && p.usuario.historial.partidosJugados === jugados, 'el Grand Slam se juega sin él: ni W.O. ni partidos perdidos');
  const viejas = vistas([{ tipo: 'grandSlam', nombre: 'Grand Slam 1/2/2027 - Pre-Qually', wo: true, perdidos: 3, partidos: Array(3).fill({ rivalId: 'x', sets: [], gano: false, wo: 'torneoInternacional' }) },
    { tipo: 'tmt', nombre: 'TMT', wo: true, partidos: [{ rivalId: 'x', sets: [], gano: false, wo: 'enfermedad' }] }]);
  verificar(viejas.length === 1 && viejas[0].resultado === 'W.O.', 'los que ya estaban guardados así no se muestran; un W.O. de verdad, sí');
}

console.log('4. Vivir en Europa');
{
  const juego = crearJuego({ partida: crearPartida({ semilla, arranque: 'deGrande', edad: 22, familia: 'media' }), autoguardar: false });
  const p = juego._partida();
  const inicio = () => juego.enviar({ tipo: 'ver', pantalla: 'inicioJugador' }).datos;
  verificar(inicio().europa === null && inicio().competenciasDeLaSemana.length >= 0, 'viviendo acá, nada');
  const { europa } = p.mundo.internacional;
  const division = europa.divisiones.find((d) => d.sexo === p.usuario.sexo && d.temporada);
  const equipo = division.equipos[0];
  const oferta = { id: 'of1', tipo: 'temporada', divisionId: division.id, equipoId: equipo.id, equipo: equipo.nombre, division: division.nombre, sueldo: 1200, vence: { anio: p.mundo.anio, semana: p.mundo.semana + 3 } };
  const chicos = { ...oferta, id: 'of2', tipo: 'medioAnio', sueldo: 0 };
  const [a, b] = [ofertaDeEuropa(p, oferta), ofertaDeEuropa(p, chicos)];
  verificar(/1\.?200 euros por mes/.test(a.sueldo.texto) && a.sueldo.porSemana.valor > 0 && a.duraEnSemanas > 0 && /No cobrás/.test(b.sueldo.texto) && b.dura === 'Medio año' && b.venceEnSemanas === 3, `la oferta dice cuánto y hasta cuándo: "${a.sueldo.texto}", "${a.dura}" / "${b.sueldo.texto}", "${b.dura}"`);
  const deEuropa = freno(p, { tipo: 'ofertaEuropa', ofertas: [oferta, chicos] });
  verificar(deEuropa.opciones.length === 3 && deEuropa.datos.ofertas[1].tipoTexto && !/undefined|NaN/.test(JSON.stringify(deEuropa)), `y así se elige: "${deEuropa.opciones[0].texto}"`);
  p.usuario.residencia = { tipo: 'temporada', divisionId: division.id, equipoId: equipo.id, desde: { anio: p.mundo.anio, semana: 1 }, hasta: { anio: p.mundo.anio, semana: 31 }, sueldo: 1200, semanasAfuera: 0 };
  const e = inicio().europa;
  verificar(e.equipo === equipo.nombre && e.division === division.nombre && e.quedanSemanas === 31 - p.mundo.semana && e.hasta, `en el inicio: ${e.equipo}, ${e.division}, quedan ${e.quedanSemanas} semanas`);
  const fechas = [];
  for (let s = p.mundo.semana; s <= SEMANAS_POR_ANIO; s++) { p.mundo.semana = s; fechas.push(vidaEnEuropa(p).proximaFecha); }
  verificar(fechas.some((f) => f?.enSemanas === 0 && f.rival && f.rival !== equipo.nombre) && fechas.every((f) => !f || f.enSemanas >= 0), `su próxima fecha: "${fechas[0]?.cuando ?? '-'}", ${fechas[0]?.fase ?? '-'} contra ${fechas[0]?.rival ?? '-'}`);
  const vistos = new Set();
  for (let s = 1; s <= SEMANAS_POR_ANIO; s++) { p.mundo.semana = s; for (const c of inicio().competenciasDeLaSemana) vistos.add(c.tipo); }
  verificar([...vistos].join() === 'campeonatoArgentino', 'de lo de acá solo le aparece el Campeonato Argentino');
}

console.log('5. Los textos');
{
  const p = crearPartida({ semilla, arranque: 'deAdolescente', familia: 'media' });
  const textos = Object.keys(ZONAS_LESION).map((zona) => freno(p, { tipo: 'lesion', lesion: { zona, gravedad: 'media', semanasRestantes: 3 } }).texto);
  verificar(textos.every((t) => / en (la|el|otra) /.test(t)), `la lesión: "${textos[0]}" / "${textos.at(-1)}"`);
  p.economia.saldo = -margenDeDeuda(p.economia) - 1;
  const ayuda = cerrarLaCuenta(p, p.mundo.anio, { puedeQuebrar: true }).find((f) => f.tipo === 'ayudaDeLaFamilia');
  verificar(ayuda.monto >= 25000, `la familia no ayuda con monedas: "${freno(p, ayuda).texto}"`);
  const d = decisionesDeLaSemana(p);
  verificar(Boolean(d), 'y la semana sigue');
}

console.log(`\nerrores ${errores}`);
process.exitCode = errores ? 1 : 0;
