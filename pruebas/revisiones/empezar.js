// Revisión de cómo empieza una vida (v0.116.0): la familia que toca con su beneficio y su contra, las zonas con sus clubes, cómo queda la plata, elegir el
// club, los exámenes, el renacer y las partidas viejas.
// Mira engine/carrera/dondeEmpieza.js, engine/carrera/escuela.js, engine/economia/familia.js y api/vistas/empezar.js.
// Uso: node pruebas/revisiones/empezar.js [semilla]
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearJuego } from '../../api/juego.js';
import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { estudiarYTrabajar, terminarLaEscuela } from '../../engine/carrera/estudioYTrabajo.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { ponerElEstudio, semanasParaLosExamenes } from '../../engine/carrera/escuela.js';
import { clubesParaEmpezar, comoLeQueda } from '../../engine/carrera/dondeEmpieza.js';
import { ofertasAlUsuario } from '../../engine/carrera/pases.js';
import { retirarseDeEntrenador } from '../../engine/carrera/retiro.js';
import { iniciarComoPrincipal } from '../../engine/entrenador/etapa.js';
import { cuotaDelClub } from '../../engine/economia/costos.js';
import { sortearFamilia, parteDelAportePorEstudio } from '../../engine/economia/familia.js';
import { estresDelPartido } from '../../engine/estado.js';
import { crearAzar } from '../../engine/azar.js';
import { crearGuardado } from '../../guardado/guardado.js';
import { crearAlmacenEnMemoria } from '../../guardado/almacen.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { migrar } from '../../guardado/migraciones.js';
import { CLUBES } from '../../data/clubes.js';
import { EXAMENES } from '../../data/escuela.js';
import { FAMILIAS } from '../../data/economia.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 6);
const CLAVES = Object.keys(FAMILIAS);
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const chico = (familia, mas = {}) => crearPartida({ semilla, arranque: 'deAdolescente', zona: 'cabaNorte', familia, mundo: { cantidadJugadores: 200 }, ...mas });

console.log('1. La familia toca al azar');
const almacen = crearAlmacenEnMemoria();
const abrir = () => crearJuego({ guardado: crearGuardado({ almacen }), autoguardar: false });
{
  const veces = { apretada: 0, media: 0, pudiente: 0 };
  const azar = crearAzar(semilla);
  for (let i = 0; i < 4000; i++) veces[sortearFamilia(azar)] += 1;
  verificar(CLAVES.every((c) => Math.abs(veces[c] / 4000 - FAMILIAS[c].peso) < 0.03), `con el peso de cada una (${CLAVES.map((c) => `${c} ${Math.round(veces[c] / 40)} %`).join(', ')})`);
  const una = await abrir().enviar({ tipo: 'proximaVida' });
  const juego = abrir();
  const otra = await juego.enviar({ tipo: 'proximaVida', arranque: 'deGrande', edad: 25 });
  verificar(una.ok && una.familia.beneficio && una.familia.contra && igual(una.familia, otra.familia), `volver a entrar no la cambia (${una.familia.nombre})`);
  verificar((await juego.enviar({ tipo: 'guardados' })).ranuras.length === 0 && (await juego.enviar({ tipo: 'cargarUltima' })).ok === false, 'y lo anotado no aparece como una partida guardada');
  await juego.enviar({ tipo: 'nuevaPartida', semilla, arranque: 'deChico', mundo: { cantidadJugadores: 200 } });
  const p = juego._partida();
  verificar(p.economia.familia.tipo === una.familia.clave && p.usuario.familia === una.familia.clave, 'la partida nueva empieza con esa familia');
  verificar(igual((await abrir().enviar({ tipo: 'proximaVida' })).familia, una.familia), 'salir sin jugar una semana tampoco la cambia');
  await juego.enviar({ tipo: 'continuar' });
  await new Promise((listo) => setTimeout(listo, 20));
  verificar((await almacen.listar())['nota:proximaFamilia'] === undefined, 'después de la primera semana ya se usó: a la próxima le toca otra');
}

console.log('\n2. El beneficio y la contra de cada una');
{
  const [apretada, media, pudiente] = CLAVES.map((c) => chico(c));
  const club = apretada.mundo.clubes.find((c) => c.id === apretada.usuario.clubId);
  const cuota = (p, edad = 15) => cuotaDelClub(p.economia, club, { ...p.usuario, edad });
  verificar(Math.abs(cuota(apretada) * 2 - cuota(media)) <= 1 && cuota(media) === cuota(pudiente) && cuota(apretada, 18) === cuota(media, 18), `con lo justo paga media cuota hasta los 18 (${cuota(apretada)} y ${cuota(media)})`);
  const becas = (p) => { p.usuario.reputacion = p.usuario.reputacion ?? {}; const azar = crearAzar(1); let n = 0, con = 0; for (let i = 0; i < 6000; i++) for (const o of ofertasAlUsuario(p.mundo, p.usuario, azar, { extra: 0.5 })) { n += 1; con += o.beca ? 1 : 0; } return n ? con / n : 0; };
  for (const p of [apretada, media]) for (const c of Object.keys(p.usuario.atributos)) p.usuario.atributos[c] = 70;
  for (const p of [apretada, media]) p.usuario.clubId = p.mundo.clubes.reduce((m, c) => (c.nivel < m.nivel ? c : m)).id;
  const [conBeca, normal] = [becas(apretada), becas(media)];
  verificar(conBeca > 0.7 && normal < 0.55 && normal > 0.45, `y le ofrecen más becas (${conBeca.toFixed(2)} y ${normal.toFixed(2)})`);
  const pierde = (familia, importante, edad = 15) => { const j = { familia, edad, atributos: { cabeza: 50 }, estado: { estres: 30 } }; estresDelPartido(j, { gano: false, importante }); return j.estado.estres - 30; };
  verificar(pierde('media', false) < pierde('apretada', false) && pierde('media', true) < pierde('apretada', true), 'a la clase media perder le pesa menos');
  verificar(pierde('pudiente', false) === pierde(undefined, false) && pierde('pudiente', true) > pierde(undefined, true), 'con buena situación, lo importante le pesa más');
  verificar(CLAVES.every((c) => pierde(c, true, 24) === pierde(undefined, true)), 'a los 24 ya no cambia nada');
  const aporte = (edad, ...cambios) => { const usuario = { familia: 'pudiente', edad: 18 }; terminarLaEscuela(usuario); for (const c of cambios) estudiarYTrabajar({ usuario, etapa: 'jugador' }, c); return parteDelAportePorEstudio({ ...usuario, edad }); };
  const [estudia, medio, deja] = [{ estudio: 'completo', carrera: 'otra' }, { estudio: 'medio', trabajo: 'medio', carrera: 'otra' }, { estudio: 'nada' }];
  verificar(aporte(19, estudia) === 1 && aporte(19, medio) === 1 && aporte(18, { trabajo: 'completo' }) === 0.5 && aporte(19, estudia, deja) === 0.5 && aporte(20, estudia, deja, medio) === 1 && aporte(17) === 1 && aporte(23, deja) === 1, 'y si no estudia, de los 18 a los 22, medio aporte (si retoma, vuelve entero)');
  verificar(parteDelAportePorEstudio(chico('pudiente', { arranque: 'deGrande' }).usuario) === 1, 'el que empieza de grande no los dejó: le ponen todo');
}

console.log('\n3. Los exámenes');
{
  const p = chico('media');
  p.mundo.semana = EXAMENES.semanas[0];
  const plantilla = () => Object.fromEntries(['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'].map((d) => [d, { manana: { tipo: 'libre' }, tarde: { tipo: 'club' }, noche: { tipo: 'libre' } }]));
  const una = plantilla(); una.jueves.tarde = { tipo: 'libre' };
  const cambios = ponerElEstudio(p, una);
  verificar(cambios.length === EXAMENES.franjas && una.jueves.tarde.tipo === 'estudiar' && una.sabado.tarde.tipo === 'club', `le piden ${EXAMENES.franjas} tardes, primero las libres (${cambios.map((c) => c.dia).join(' y ')})`);
  const suya = plantilla(); suya.lunes.noche = { tipo: 'estudiar' }; suya.sabado.manana = { tipo: 'estudiar' };
  verificar(ponerElEstudio(p, suya).length === 0, 'si las puso él donde quiso, no le tocan nada');
  verificar(['apretada', 'pudiente'].every((c) => semanasParaLosExamenes({ ...p, usuario: { ...p.usuario, familia: c } }) === null) && semanasParaLosExamenes({ ...p, usuario: { ...p.usuario, edad: 20, vida: { ...p.usuario.vida, trabajo: 'completo' } } }) === null, 'solo a la clase media, y solo si estudia');
  const ver = async (semana) => { p.mundo.semana = semana; const { datos } = await crearJuego({ partida: p, autoguardar: false }).enviar({ tipo: 'ver', pantalla: 'inicioJugador' }); return datos.examenes; };
  const [antes, esta, lejos] = [await ver(EXAMENES.semanas[0] - 2), await ver(EXAMENES.semanas[0]), await ver(10)];
  verificar(antes.faltan === 2 && esta.estaSemana && lejos === null, `lo avisa antes: ${antes.texto} | ${esta.texto}`);
  p.mundo.semana = EXAMENES.semanas[0];
  jugarSemana(p, {});
  const estudio = p.ultimaSemana.cronologia.franjas.filter((f) => f.realizado.tipo === 'estudiar');
  verificar(estudio.length === EXAMENES.franjas, 'y en la semana estudia de verdad');
}

console.log('\n4. Las zonas y los clubes');
const { opciones } = (await abrir().enviar({ tipo: 'estado' })).estado;
{
  const zonas = opciones.zonasParaEmpezar;
  const deCaba = zonas.filter((z) => z.clave.startsWith('caba')).map((z) => z.clubes.length);
  const todos = new Set(zonas.flatMap((z) => z.clubes.map((c) => c.id)));
  verificar(igual(deCaba, [4, 4, 5]) && todos.size === CLUBES.length, `CABA en tres (${deCaba.join(', ')}) y se puede empezar en los ${todos.size} clubes`);
  verificar(zonas.every((z) => z.texto && z.clubes.every((c) => c.nombre && 'identidad' in c && ['chico', 'mediano', 'grande'].includes(c.tamano.clave))), 'cada club trae nombre, identidad y tamaño');
  verificar(opciones.zonas.some((z) => z.clave === 'caba' && z.club.id) && opciones.familias.every((f) => f.beneficio && f.contra), 'lo de antes sigue estando');
  const bien = zonas.every((z) => z.clubes.every((c) => { const p = crearPartida({ semilla, zona: z.clave, clubId: c.id, mundo: { cantidadJugadores: 60 } }); return p.usuario.clubId === c.id && igual(p.usuario.historial.clubes, [c.id]) && !p.usuario.zona.startsWith('caba') === !z.clave.startsWith('caba') && (p.usuario.zona === 'caba' || p.usuario.zona === z.clave); }));
  verificar(bien, 'y se empieza en el que se elige, con la zona del mapa de siempre');
  const juego = abrir();
  const mal = await juego.enviar({ tipo: 'nuevaPartida', semilla, zona: 'cabaSur', clubId: 'river', mundo: { cantidadJugadores: 60 } });
  verificar(!mal.ok && mal.estado.estado === 'menu', `un club de otra zona no se puede: ${mal.motivo}`);
  verificar(clubesParaEmpezar({ clubes: CLUBES }, 'quilmes').length === 1, 'una zona sin club ofrece el más cercano');
}

console.log('\n5. Cómo queda la plata');
{
  const club = (id) => CLUBES.find((c) => c.id === id);
  const queda = (familia, id, edad = 10) => comoLeQueda(club(id), { familia, edad });
  verificar(CLAVES.every((f) => queda(f, 'studio').queda > queda(f, 'river').queda && queda(f, 'studio').cuota < queda(f, 'river').cuota), 'en un club grande sobra menos');
  verificar(queda('apretada', 'river').alcance === 'justo' && queda('media', 'river').alcance === 'elegir' && queda('pudiente', 'river').alcance === 'bien' && queda('apretada', 'river', 20).alcance === 'noAlcanza', 'y cada familia lo siente distinto');
  const grande = async (edad) => { const v = await abrir().enviar({ tipo: 'proximaVida', arranque: 'deGrande', edad }); return { v, p: crearPartida({ semilla, arranque: 'deGrande', edad, familia: 'media', mundo: { cantidadJugadores: 60 } }) }; };
  const [de20, de25] = [await grande(20), await grande(25)];
  verificar(de20.v.trabajo.clave === 'medio' && de25.v.trabajo.clave === 'completo' && de25.v.ahorros.valor > 0 && [de20, de25].every(({ v, p }) => p.usuario.vida.trabajo === v.trabajo.clave && p.economia.saldo === v.ahorros.valor), `de grande empieza trabajando y con ${de25.v.ahorros.texto}: "${de20.v.trabajo.texto}" a los 20 y "${de25.v.trabajo.texto}" a los 25`);
  verificar(de25.v.zonas.every((z) => z.clubes.every((x) => x.alcance.clave !== 'noAlcanza')), 'y con eso le alcanza en cualquier club');
  const v = await abrir().enviar({ tipo: 'proximaVida' });
  verificar(v.trabajo === null && v.ahorros.valor === 0, 'de chico, no');
  const c = v.zonas[0].clubes[1];
  verificar(v.zonas.every((z) => z.clubes.every((x) => x.cuota.texto && x.alcance.texto && !/undefined|NaN|\{/.test(x.alcance.texto))), `${v.familia.nombre} en ${c.nombre}: ${c.cuota.texto} por semana. ${c.alcance.texto}`);
}

console.log('\n6. Renacer');
{
  const p = crearPartida({ semilla, arranque: 'deGrande', edad: 30, familia: 'media', mundo: { cantidadJugadores: 200 } });
  retirarse(p); iniciarComoPrincipal(p, p.ofertasPendientes.entrenador[0].clubId);
  p.usuario.edad = 66;
  retirarseDeEntrenador(p);
  const juego = crearJuego({ partida: p, autoguardar: false });
  const { parametros } = (await juego.enviar({ tipo: 'estado' })).estado.acciones[0];
  const nuevo = await juego.enviar({ tipo: 'proximaVida' });
  const heredero = await juego.enviar({ tipo: 'proximaVida', modo: 'heredero' });
  verificar(igual(parametros.familia.nuevo, nuevo.familia) && igual(parametros.familia.heredero, heredero.familia) && igual(nuevo.familia, (await juego.enviar({ tipo: 'proximaVida' })).familia), `dice qué familia va a tocar: ${nuevo.familia.nombre}; de heredero, ${heredero.familia.nombre}`);
  verificar(!(await juego.enviar({ tipo: 'accion', id: 'renacer', parametros: { modo: 'nuevo', zona: 'cabaSur', clubId: 'river' } })).ok && p.etapa === 'retirado', 'con un club de otra zona no renace');
  const zona = parametros.clubId.zonas.find((z) => z.clubes.length > 1);
  const r = await juego.enviar({ tipo: 'accion', id: 'renacer', parametros: { modo: 'nuevo', zona: zona.clave, clubId: zona.clubes[1].id } });
  verificar(r.ok && p.usuario.clubId === zona.clubes[1].id && p.usuario.familia === nuevo.familia.clave && p.economia.familia.tipo === nuevo.familia.clave, 'y renace con esa familia en el club elegido');
}

console.log('\n7. Guardado');
{
  const p = chico('pudiente');
  const v = desempaquetar(empaquetar(p));
  verificar(v.usuario.familia === 'pudiente', 'se guarda');
  delete v.usuario.familia;
  verificar(migrar(v, 25, 26).usuario.familia === 'pudiente', 'y una partida del formato 25 la saca de su cuenta');
  const { datos } = await crearJuego({ partida: p, autoguardar: false }).enviar({ tipo: 'ver', pantalla: 'economia' });
  verificar(datos.familia.nombre && datos.familia.beneficio && datos.familia.contra && datos.familia.aporteRecortado === false, 'la pantalla de la plata la explica');
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
