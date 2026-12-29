// Revisión de cómo trabaja el profe los turnos del club del jugador (v0.158.0): engine/carrera/ejerciciosDeLaSemana.js y las franjas que usa planDelProfe.
//   node pruebas/revisiones/ejercicios-del-profe.js [semilla] [años] [vidas]
// Tiene que dar 0 errores: lo que muestra `plantilla` es lo que se entrena, el buen profe varía más y no deja afuera lo básico, el flojo repite, y
// entre tener un profe flojo y uno bueno la diferencia de nivel por la variedad y las franjas usadas es chica.

import { crearPartida } from '../../engine/carrera/partida.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { decisionesDeLaSemana } from '../../engine/carrera/decisorAutomatico.js';
import { planDelProfe } from '../../engine/carrera/planDelProfe.js';
import { ejerciciosDeLaSemana } from '../../engine/carrera/ejerciciosDeLaSemana.js';
import { profeEnSuClub } from '../../engine/carrera/profe.js';
import { crearJuego } from '../../api/juego.js';
import { nivelGeneral } from '../../engine/jugador.js';
import { TRABAJO_DEL_PROFE as T } from '../../data/sesionesDelProfe.js';

const [semilla = 7, anios = 4, vidas = 3] = process.argv.slice(2).map(Number);
let errores = 0;
const verificar = (ok, texto) => { if (!ok) errores += 1; console.log(`${ok ? 'ok   ' : 'ERROR'} ${texto}`); };
const clubDe = (p) => p.mundo.clubes.find((c) => c.id === p.usuario.clubId);
const profeDe = (p) => profeEnSuClub(clubDe(p), p.usuario);
const conProfeDeNivel = (p, nivel) => { for (const profe of clubDe(p).profes) profe.nivel = nivel; return p; };
const nueva = (s, edad = 14, nivel = 65) => { const p = crearPartida({ semilla: s, arranque: 'deAdolescente', familia: 'pudiente' }); p.usuario.edad = edad; return conProfeDeNivel(p, nivel); };
const deOtraSemana = (p, i) => { p.mundo.semana = 1 + i; return ejerciciosDeLaSemana(p, profeDe(p)); };

console.log('1. Lo que se muestra es lo que se entrena');
{
  const conSemana = () => { const p = nueva(semilla); p.usuario.semanaDelProfe = true; return p; };
  const juego = crearJuego({ partida: conSemana() });
  const plantilla = juego.enviar({ tipo: 'ver', pantalla: 'plantilla' });
  const turnos = plantilla.datos.dias.flatMap((d) => d.franjas.map((f) => ({ dia: d.dia, ...f }))).filter((f) => f.actividad.tipo === 'club');
  verificar(turnos.length > 0 && turnos.every((f) => f.delProfe?.length === 3 && f.delProfe.every((e) => e.nombre && e.trabaja.length)), `cada turno del club trae sus 3 ejercicios (${turnos.length} turnos)`);
  const p = conSemana();
  const esperado = ejerciciosDeLaSemana(p, profeDe(p));
  const antes = p.azar.obtenerEstado();
  ejerciciosDeLaSemana(p, profeDe(p));
  verificar(JSON.stringify(antes) === JSON.stringify(p.azar.obtenerEstado()), 'mirarlos no gasta azar');
  const { entrenamiento } = jugarSemana(p, {});
  const club = entrenamiento.sesiones.filter((s) => s.tipo === 'club');
  verificar(club.length > 0 && club.every((s) => JSON.stringify(s.ejercicios) === JSON.stringify(esperado.get(`${s.dia}:${s.franja}`))), 'al jugar la semana se entrenan los mismos');
}

console.log('2. Según el nivel del profe (12 semanas)');
{
  const medir = (nivel) => {
    const p = nueva(semilla, 14, nivel);
    const semanas = Array.from({ length: 12 }, (_, i) => deOtraSemana(p, i));
    const distintas = new Set(semanas.map((m) => JSON.stringify([...m.values()]))).size;
    const usados = new Set(semanas.flatMap((m) => [...m.values()].flat())).size;
    const sinBasico = semanas.filter((m) => T.basicos.some((g) => ![...m.values()].flat().some((id) => g.includes(id)))).length;
    return { distintas, usados, sinBasico };
  };
  const [flojo, medio, bueno] = [35, 65, 90].map(medir);
  console.log(`     flojo ${JSON.stringify(flojo)} · medio ${JSON.stringify(medio)} · bueno ${JSON.stringify(bueno)}`);
  verificar(flojo.distintas === 1 && bueno.distintas >= 10, 'el flojo repite la misma semana y el bueno arma una distinta');
  verificar(flojo.usados <= T.repertorioMinimo && bueno.usados > medio.usados - 1 && bueno.usados >= 8, 'el bueno usa más ejercicios');
  verificar(bueno.sinBasico === 0, 'al bueno no le falta nunca lo básico');
}

console.log('3. Las franjas libres y el foco');
{
  const plan = (nivel, edad) => planDelProfe(nueva(semilla, edad, nivel));
  for (const edad of [11, 16]) {
    const [flojo, bueno] = [plan(35, edad), plan(90, edad)];
    const libres = (x) => Object.values(x.plantilla).flatMap((d) => Object.values(d)).filter((a) => a.tipo === 'libre').length;
    verificar(libres(bueno) < libres(flojo) && bueno.motivos.some((m) => m.clave === 'foco') && !flojo.motivos.some((m) => m.clave === 'foco'), `${edad} años: el bueno deja ${libres(bueno)} libres y el flojo ${libres(flojo)}, y solo el bueno dice en qué se enfoca`);
  }
}

console.log(`4. Cuánto separa el trabajo del profe, con la misma calidad de sesión (${vidas} vidas de ${anios} años)`);
{
  // Para aislarlo, los dos profes tienen el mismo nivel en las sesiones y cambia solo cuánto se le nota el trabajo (porNivel).
  const original = T.porNivel;
  const vivir = (s, oficio) => {
    T.porNivel = [[0, oficio]];
    const p = crearPartida({ semilla: s, arranque: 'deChico', familia: 'pudiente' });
    p.usuario.semanaDelProfe = true;
    for (let i = 0; i < anios * 52; i++) { conProfeDeNivel(p, 65); const d = decisionesDeLaSemana(p); delete d.plantilla; delete d.pedido; jugarSemana(p, d); }
    T.porNivel = original;
    return nivelGeneral(p.usuario);
  };
  const media = (oficio) => Array.from({ length: vidas }, (_, i) => vivir(semilla + i, oficio)).reduce((a, b) => a + b, 0) / vidas;
  const [flojo, bueno] = [media(0), media(1)];
  console.log(`     nivel al final: flojo ${flojo.toFixed(1)} · bueno ${bueno.toFixed(1)} · diferencia ${(bueno - flojo).toFixed(1)}`);
  verificar(bueno - flojo > -1 && bueno - flojo < 5, 'la diferencia es chica');
}

console.log(`\n${errores} errores`);
process.exit(errores ? 1 : 0);
