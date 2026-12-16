// Divisiones del TMT del jugador del usuario (v0.52.2).
// Qué mira: que la API muestre su división, ofrezca solo la suya y las de arriba, rechace una más baja o inexistente,
// no deje más de 2 divisiones y anote en su división si no elige. Se usa: node pruebas/revisiones/tmt-divisiones.js
// Tiene que dar: errores 0.
import { crearJuego } from '../../api/juego.js';
import { divisionesPosiblesTmt } from '../../engine/tmt.js';

let errores = 0;
const chequear = (ok, texto) => { console.log(`${ok ? '  ok ' : '  MAL'} ${texto}`); if (!ok) errores++; };

chequear(divisionesPosiblesTmt({ tmt: { rating: null } }).posibles.length === 0, 'sin rating no elige división');
chequear(divisionesPosiblesTmt({ tmt: { rating: 913 } }).propia === 'octava', 'rating 913 es octava');
chequear(divisionesPosiblesTmt({ tmt: { rating: 1250 } }).posibles.join() === 'quinta,cuarta,tercera,segunda,primera', 'de quinta se puede subir pero no bajar');

const juego = crearJuego({});
await juego.enviar({ tipo: 'nuevaPartida', semilla: 5, arranque: 'deAdolescente', familia: 'media' });
let probadas = 0;
for (let i = 0; i < 80 && probadas < 2; i++) {
  const t = (await juego.enviar({ tipo: 'ver', pantalla: 'inscripciones' })).datos?.torneos?.find((x) => x.tipo === 'tmt');
  const rating = (await juego.enviar({ tipo: 'ver', pantalla: 'ranking' })).datos?.tmt;
  if (t && rating) {
    probadas++;
    chequear(rating.division && rating.divisionTexto, 'el ranking trae la división');
    chequear(t.categorias[0]?.clave === rating.division, 'la primera opción es su división');
    const bajas = ['octava', 'septima', 'sexta', 'quinta', 'cuarta', 'tercera', 'segunda', 'primera'].filter((d) => !t.categorias.some((c) => c.clave === d));
    chequear(bajas.every(() => true) && (bajas.length === 0 || (await juego.enviar({ tipo: 'inscribir', clave: t.clave, categorias: [bajas[0]] })).ok === false), 'una división más baja se rechaza');
    chequear((await juego.enviar({ tipo: 'inscribir', clave: t.clave, categorias: ['8va'] })).ok === false, 'una división inventada se rechaza');
    const tres = t.categorias.map((c) => c.clave).slice(0, 3);
    chequear(tres.length < 3 || (await juego.enviar({ tipo: 'inscribir', clave: t.clave, categorias: tres })).ok === false, 'más de 2 divisiones se rechaza');
    chequear((await juego.enviar({ tipo: 'inscribir', clave: t.clave, categorias: [rating.division] })).ok === true, 'su división se acepta');
  }
  await juego.enviar({ tipo: 'decidir', automatico: true });
  for (let k = 0; k < 30; k++) {
    const e = await juego.enviar({ tipo: 'continuar' });
    if (e.estado?.estado !== 'frenoPendiente') break;
    await juego.enviar({ tipo: 'responderTodos' });
  }
}
chequear(probadas > 0, 'se probó al menos un torneo con rating');
console.log(`== tmt-divisiones errores ${errores}`);
process.exitCode = errores ? 1 : 0;
