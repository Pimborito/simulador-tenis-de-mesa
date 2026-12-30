// Arrancar una vida de ayudante (v0.157.0): los tres pasados, con lo que cada uno da y lo que cuesta, la partida nueva y el renacer, la API y el guardado.
// Uso: node pruebas/revisiones/arranque-de-ayudante.js [semilla] [años] [vidas por pasado]
// Qué tiene que dar: todo "ok" y al final "errores 0". La tabla del final compara los tres pasados con las mismas semillas: ninguno tiene que ganar en todo.

import { ARRANQUES, DE_AYUDANTE } from '../../data/carrera.js';
import { crearPartida } from '../../engine/carrera/partida.js';
import { renacer } from '../../engine/carrera/renacer.js';
import { alumnosDelEntrenador, nivelDeEntrenador } from '../../engine/entrenador/profeDelUsuario.js';
import { chanceDeOtroClub } from '../../engine/entrenador/ofertas.js';
import { decisionesDelEntrenador, responderFrenosDelEntrenador } from '../../engine/entrenador/decisorAutomatico.js';
import { jugarSemanaEntrenador } from '../../engine/entrenador/semanaDelEntrenador.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { crearJuego } from '../../api/juego.js';
import { argumento } from './comun.js';

const semilla = argumento(0, 5);
const anios = argumento(1, 3);
const vidas = argumento(2, 2);
let errores = 0;
const ver = (bien, texto) => { if (!bien) errores++; console.log(`${bien ? 'ok ' : 'MAL'} ${texto}`); };

const PASADOS = Object.keys(DE_AYUDANTE.pasados);
const nueva = (pasado, s = semilla, op = {}) => crearPartida({ semilla: s, arranque: 'deAyudante', pasado, edad: 30, familia: 'media', ...op });
const promedio = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const relacionConLosAlumnos = (p) => promedio(alumnosDelEntrenador(p.mundo, p.entrenador).map((a) => a.relacionProfe));

const hechas = Object.fromEntries(PASADOS.map((clave) => [clave, nueva(clave)]));
for (const [clave, p] of Object.entries(hechas)) {
  ver(p.etapa === 'entrenador' && p.entrenador.rol === 'ayudante' && p.entrenador.clubId === p.usuario.clubId, `${clave}: arranca de ayudante en su club`);
  ver(p.usuario.edad === 30 && p.entrenador.formacion.nivel === DE_AYUDANTE.curso && p.entrenador.practica === DE_AYUDANTE.pasados[clave].practica, `${clave}: 30 años, curso ${p.entrenador.formacion.nivel}, ${p.entrenador.practica} clases dadas`);
  ver(p.carrera.anios.length === 0 && p.metas.cumplidas.length === 0 && Object.values(p.carrera.titulos).every((n) => n === 0), `${clave}: sin historia inventada`);
  console.log(`    nivel de profe ${nivelDeEntrenador(p.entrenador)}, prestigio ${Math.round(p.entrenador.prestigio)}, alumnos ${alumnosDelEntrenador(p.mundo, p.entrenador).length} (relación ${Math.round(relacionConLosAlumnos(p))}), principal ${p.entrenador.principal?.relacion}, ahorros ${p.economia.saldo}`);
}
const { comedor, club, granTorneo } = hechas;
ver(granTorneo.entrenador.prestigio > club.entrenador.prestigio && club.entrenador.prestigio > comedor.entrenador.prestigio, 'el prestigio sube con hasta dónde llegó');
ver(relacionConLosAlumnos(comedor) > relacionConLosAlumnos(club) && relacionConLosAlumnos(club) > relacionConLosAlumnos(granTorneo), 'los alumnos siguen más al de comedor que al de gran torneo');
ver(club.entrenador.principal.relacion > comedor.entrenador.principal.relacion, 'al de club lo conoce el principal');
ver(granTorneo.economia.saldo < club.economia.saldo, 'al de gran torneo le quedaron menos ahorros');

const sinPasado = { ...club.entrenador, pasado: null };
const chance = (e, anio) => chanceDeOtroClub(e, { relacion: 80 }, anio);
ver(chance(club.entrenador, club.mundo.anio) === chance(sinPasado) * 0.5, 'al de club, al empezar, los de afuera lo llaman la mitad');
ver(chance(club.entrenador, club.mundo.anio + DE_AYUDANTE.pasados.club.afuera.anios) === chance(sinPasado), '...y a los tres años ya da igual');

let fallo = null;
try { crearPartida({ semilla, arranque: 'deAyudante' }); } catch (e) { fallo = e.message; }
ver(Boolean(fallo?.includes('pasado')), 'sin elegir el pasado no se puede');
ver(nueva('club', semilla, { edad: 12 }).usuario.edad === ARRANQUES.deAyudante.edad && nueva('club', semilla, { edad: 70 }).usuario.edad === ARRANQUES.deAyudante.edadMaxima, 'la edad queda entre 24 y 50');
const otra = desempaquetar(JSON.parse(JSON.stringify(empaquetar(club))));
ver(otra.entrenador.pasado.clave === 'club' && otra.etapa === 'entrenador', 'se guarda y se carga');

const retirada = nueva('comedor');
retirada.etapa = 'retirado';
retirada.vidas.push({ nombre: retirada.usuario.nombre, puntaje: 0, titulos: {} });
const r = renacer(retirada, { arranque: 'deAyudante', pasado: 'granTorneo' });
ver(r.ok && retirada.etapa === 'entrenador' && retirada.entrenador.pasado.clave === 'granTorneo', 'se puede renacer de ayudante');
ver(!renacer({ ...retirada, etapa: 'retirado' }, { arranque: 'deAyudante' }).ok, 'al renacer también hay que elegir el pasado');

const juego = crearJuego();
const menu = (await juego.enviar({ tipo: 'estado' })).estado;
ver(menu.opciones.deAyudante.pasados.length === 3 && !menu.opciones.arranques.some((a) => a.clave === 'deAyudante'), 'la API lo ofrece aparte de los arranques de jugador');
const proxima = await juego.enviar({ tipo: 'proximaVida', arranque: 'deAyudante', edad: 30, pasado: 'granTorneo' });
ver(proxima.ok && JSON.stringify(proxima).includes('100.000'), 'proximaVida dice los ahorros del pasado');
const creada = await juego.enviar({ tipo: 'nuevaPartida', semilla, arranque: 'deAyudante', pasado: 'club', edad: 30 });
ver(creada.ok, 'nuevaPartida por la API');
for (const pantalla of ['inicio', 'plantel', 'economia', 'legado', 'puestoDePrincipal']) {
  const v = await juego.enviar({ tipo: 'ver', pantalla });
  ver(v.ok, `pantalla ${pantalla}${v.ok ? '' : `: ${v.motivo}`}`);
}
await juego.enviar({ tipo: 'responderTodos' }); // al empezar pregunta el tipo de entrenador
ver((await juego.enviar({ tipo: 'continuar' })).ok, 'se juega la primera semana por la API');

console.log(`\nCon el decisor automático, ${anios} años, ${vidas} vidas por pasado:`);
for (const clave of PASADOS) {
  const filas = [];
  for (let v = 0; v < vidas; v++) {
    const p = nueva(clave, semilla + v, { edad: 28 });
    let principalEn = null;
    for (let s = 0; s < anios * SEMANAS_POR_ANIO && p.etapa === 'entrenador'; s++) {
      responderFrenosDelEntrenador(p, jugarSemanaEntrenador(p, decisionesDelEntrenador(p)).frenos);
      if (principalEn === null && p.entrenador?.rol === 'principal') principalEn = s;
    }
    filas.push({ viva: p.etapa === 'entrenador', nivel: nivelDeEntrenador(p.entrenador), prestigio: p.entrenador.prestigio, principal: principalEn === null ? anios : principalEn / SEMANAS_POR_ANIO, alumnos: alumnosDelEntrenador(p.mundo, p.entrenador).length, plata: p.economia.saldo / p.economia.indice });
  }
  const m = (k) => promedio(filas.map((f) => f[k]));
  ver(filas.every((f) => f.viva), `${clave}: nivel ${m('nivel').toFixed(0)}, prestigio ${m('prestigio').toFixed(0)}, principal al año ${m('principal').toFixed(1)}, alumnos ${m('alumnos').toFixed(1)}, plata ${Math.round(m('plata') / 1000)}k`);
}
console.log(`\nerrores ${errores}`);
