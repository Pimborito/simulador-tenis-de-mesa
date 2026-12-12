// Revisión de las metas y los logros (v0.32). Mira que cada cláusula de data/metas.js apunte a un campo que existe en la foto, que
// las condiciones (mínimo, máximo, vacío) anden, que una meta se marque una sola vez, que al retirarse sumen al legado, que los
// logros se junten entre vidas y sobrevivan al renacer, y que se guarden y migren bien.
// Uso: node pruebas/revisiones/metas.js [semilla]
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { decisionesDeLaSemana, responderFrenos, decidirRenacer } from '../../engine/carrera/decisorAutomatico.js';
import { iniciarComoAyudante } from '../../engine/entrenador/etapa.js';
import { retirarseDeEntrenador } from '../../engine/carrera/retiro.js';
import { cumple, fotoDeLaVida, fotoDeLasVidas, revisarMetas, revisarLogros } from '../../engine/metas.js';
import { puntajeDeLegado } from '../../engine/carrera/legado.js';
import { METAS, LOGROS, DIFICULTAD } from '../../data/metas.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { VERSION_PARTIDA } from '../../engine/carrera/partida.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 5);

function jugar(partida, semanas) {
  for (let s = 0; s < semanas; s++) responderFrenos(partida, jugarSemana(partida, decisionesDeLaSemana(partida)).frenos);
}
function entrenadorListo() {
  const p = crearPartida({ semilla, arranque: 'deGrande', edad: 24, estilo: 'defensor', familia: 'media' });
  jugar(p, 3);
  retirarse(p);
  iniciarComoAyudante(p, p.ofertasPendientes.entrenador[0].clubId);
  jugar(p, 10);
  return p;
}
const existe = (foto, campo) => {
  let o = foto;
  for (const k of campo.split('.')) { if (o == null || !(k in o)) return false; o = o[k]; }
  return true;
};

console.log('1. Los datos');
verificar(new Set([...METAS, ...LOGROS].map((m) => m.id)).size === METAS.length + LOGROS.length, 'todos los ids son únicos');
verificar([...METAS, ...LOGROS].every((m) => DIFICULTAD[m.dificultad] > 0 && m.cuando.length > 0 && m.titulo), 'todas tienen título, dificultad y condición');
const p = entrenadorListo();
const foto = fotoDeLaVida(p, { edad: 65, quiebra: 0 });
const malos = METAS.flatMap((m) => m.cuando.filter((c) => !existe(foto, c.campo)).map((c) => `${m.id}:${c.campo}`));
verificar(malos.length === 0, `todas las metas apuntan a un campo que existe en la foto${malos.length ? ` (faltan ${malos.join(', ')})` : ''}`);
const fotoVidas = fotoDeLasVidas(p);
const malosL = LOGROS.flatMap((l) => l.cuando.filter((c) => !existe(fotoVidas, c.campo)).map((c) => `${l.id}:${c.campo}`));
verificar(malosL.length === 0, `todos los logros apuntan a un campo que existe${malosL.length ? ` (faltan ${malosL.join(', ')})` : ''}`);

console.log('2. Condiciones');
const f = { a: { n: 5, v: null }, b: 0 };
verificar(cumple(f, [{ campo: 'a.n', min: 5 }]) && !cumple(f, [{ campo: 'a.n', min: 6 }]), 'mínimo');
verificar(cumple(f, [{ campo: 'a.n', max: 5 }]) && !cumple(f, [{ campo: 'a.n', max: 4 }]), 'máximo');
verificar(!cumple(f, [{ campo: 'a.v', max: 100 }]) && !cumple(f, [{ campo: 'a.noExiste', min: 0 }]), 'un campo vacío o inexistente no cumple');
verificar(cumple(f, [{ campo: 'b', max: 0 }]) && cumple(f, [{ campo: 'a.n', min: 1 }, { campo: 'b', max: 0 }]) && !cumple(f, [{ campo: 'a.n', min: 1 }, { campo: 'b', min: 1 }]), 'cero es un valor y se cumplen todas las cláusulas');

console.log('3. Marcar metas');
const q = crearPartida({ semilla, arranque: 'deAdolescente', familia: 'media' });
verificar(q.metas.cumplidas.length === 0 && q.logros.length === 0, 'una partida nueva no tiene metas ni logros');
q.carrera.titulos.superSeries = 1;
q.carrera.mejores.division = 'primera';
const f1 = revisarMetas(q);
const ids = q.metas.cumplidas.map((m) => m.id);
verificar(f1[0]?.tipo === 'metaCumplida' && ids.includes('tituloDeSuperSerie') && ids.includes('primeraDivision') && ids.includes('terceraDivision') && !ids.includes('honor'), `se marcan las que se cumplen (${ids.join(', ')})`);
verificar(revisarMetas(q).length === 0 && q.metas.cumplidas.length === ids.length, 'una meta no se marca dos veces');
q.carrera.mejores.puestoMundial = 40;
verificar(revisarMetas(q)[0].metas.map((m) => m.id).sort().join() === 'top100Mundial,top50Mundial', 'las nuevas del año salen en un freno aparte');
for (let s = 0; s < 55; s++) responderFrenos(q, jugarSemana(q, decisionesDeLaSemana(q)).frenos);
verificar(q.metas.cumplidas.length >= 4, 'jugando un año sigue andando sin errores');

console.log('4. Al retirarse: legado y logros');
const e = entrenadorListo();
e.usuario.edad = 66;
e.entrenador.alumnosFormados = 12;
e.carrera.titulos.ligaEquipos = 1;
const r = retirarseDeEntrenador(e);
const v = e.vidas[0];
const ids4 = v.metas.map((m) => m.id);
verificar(r.ok && ids4.includes('diezFormados') && ids4.includes('ligaDeEquipos') && ids4.includes('retiroSinQuiebra'), `la vida guarda sus metas (${ids4.join(', ')})`);
const sinMetas = puntajeDeLegado({ ...v, metas: [] });
const puntosEsperados = ids4.reduce((s, id) => s + DIFICULTAD[METAS.find((m) => m.id === id).dificultad], 0);
verificar(Math.abs(v.puntaje - sinMetas - puntosEsperados) < 0.2, `las metas suman al puntaje (${sinMetas} + ${puntosEsperados} = ${v.puntaje})`);
verificar(e.logros.some((l) => l.id === 'primeraVida'), 'terminar la primera vida da el logro "Una vida completa"');
const logrosAntes = e.logros.length;
decidirRenacer(e);
verificar(e.metas.cumplidas.length === 0 && e.logros.length === logrosAntes, 'al renacer las metas empiezan de nuevo y los logros se conservan');
const quiebra = entrenadorListo();
quiebra.usuario.edad = 70;
quiebra.economia.saldo = -1e12;
jugarSemana(quiebra, decisionesDeLaSemana(quiebra));
verificar(quiebra.etapa === 'retirado' && !quiebra.vidas[0].metas.some((m) => m.id === 'retiroSinQuiebra'), 'quebrar no da "Llegar a los 65 sin quebrar" aunque tenga más de 65');
verificar(revisarLogros(e).length === 0, 'revisar los logros otra vez no repite ninguno');

console.log('5. Guardado');
const copia = desempaquetar(empaquetar(e));
verificar(JSON.stringify(copia.logros) === JSON.stringify(e.logros) && JSON.stringify(copia.vidas) === JSON.stringify(e.vidas), 'se guardan y cargan los logros y las vidas con metas');
const vieja = desempaquetar(empaquetar({ ...e, version: 4, metas: undefined, logros: undefined }));
verificar(vieja.version === VERSION_PARTIDA && vieja.metas.cumplidas.length === 0 && vieja.logros.length === 0, 'una partida del formato 4 se migra al 5 sin metas ni logros');

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
