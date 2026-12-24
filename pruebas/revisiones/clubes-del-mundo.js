// Revisión de la vida de los clubes del mundo (v0.30): los privados cierran y nacen academias, los institucionales (el de Berazategui
// incluido) nunca cierran, el tope de clubes activos, los clubes protegidos (del usuario, donde trabaja o juega), que no
// queden jugadores en clubes cerrados ni inexistentes, que se purguen los cerrados viejos y que las ofertas de un club que
// cierra se saquen. Juega años del mundo solo, con varias semillas.
// Uso: node pruebas/revisiones/clubes-del-mundo.js [años] [semilla]
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearAzar } from '../../engine/azar.js';
import { crearMundo, avanzarSemanaMundo, SEMANAS_POR_ANIO } from '../../engine/mundo.js';
import { cerrarAnioDeLosClubes, abrirAcademiaDelMundo, hacerLugarParaUnClub, quitarOfertasDeClubesCerrados } from '../../engine/vidaDeClubes.js';
import { CLUBES_INSTITUCIONALES, CLUBES } from '../../data/clubes.js';
import { cupoDeSocios, sociosDelClub } from '../../engine/club/lugar.js';
import { seVende } from '../../engine/club/valor.js';
import { VIDA_DE_CLUBES } from '../../data/vidaDeClubes.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const ANIOS = argumento(0, 15);
const semilla = argumento(1, 3);

console.log('1. Datos');
verificar(CLUBES_INSTITUCIONALES.every((id) => CLUBES.some((c) => c.id === id)), 'todos los institucionales existen');
verificar(CLUBES_INSTITUCIONALES.includes('tmr'), 'el club de Berazategui es institucional (el mundo no lo cierra)');
verificar(['river', 'san-lorenzo'].every((id) => !seVende(CLUBES.find((c) => c.id === id))), 'los dos clubes más grandes no se venden');

console.log(`2. ${ANIOS} años del mundo solo, 2 semillas`);
for (const s of [semilla, semilla + 100]) {
  const azar = crearAzar(s);
  const mundo = crearMundo({ azar });
  let abrieron = 0, cerraron = 0, maximo = 0, huerfanos = 0, enCerrados = 0, masLleno = 0, pasados = 0;
  for (let a = 0; a < ANIOS; a++) {
    for (let w = 0; w < SEMANAS_POR_ANIO; w++) {
      const r = avanzarSemanaMundo(mundo, azar);
      if (!r.vidaDeClubes) continue;
      abrieron += r.vidaDeClubes.abrieron.length;
      cerraron += r.vidaDeClubes.cerraron.length;
    }
    const ids = new Set(mundo.clubes.map((c) => c.id));
    maximo = Math.max(maximo, mundo.clubes.filter((c) => !c.cerrado).length);
    const ocupacion = mundo.clubes.filter((c) => !c.cerrado).map((c) => sociosDelClub(mundo, c.id).length / cupoDeSocios(c));
    if (a >= 5) { masLleno = Math.max(masLleno, ...ocupacion); pasados += ocupacion.filter((x) => x > 1).length; }
    huerfanos += mundo.jugadores.filter((j) => !j.retirado && !ids.has(j.clubId)).length;
    enCerrados += mundo.jugadores.filter((j) => !j.retirado && mundo.clubes.find((c) => c.id === j.clubId)?.cerrado).length;
  }
  const nombres = mundo.clubes.map((c) => c.nombre);
  verificar(CLUBES_INSTITUCIONALES.every((id) => mundo.clubes.find((c) => c.id === id && !c.cerrado)), `semilla ${s}: ningún institucional cerró`);
  verificar(abrieron > 0 && cerraron > 0, `semilla ${s}: nacieron ${abrieron} y cerraron ${cerraron} clubes`);
  verificar(maximo <= VIDA_DE_CLUBES.tope, `semilla ${s}: nunca más de ${VIDA_DE_CLUBES.tope} clubes activos (máximo ${maximo})`);
  verificar(huerfanos === 0 && enCerrados === 0, `semilla ${s}: ningún jugador en un club inexistente (${huerfanos}) ni cerrado (${enCerrados})`);
  verificar(new Set(nombres).size === nombres.length, `semilla ${s}: los nombres de los clubes son únicos`);
  verificar(mundo.clubes.every((c) => !c.cerrado || mundo.anio - c.cerradoEn < VIDA_DE_CLUBES.purgaEnAnios), `semilla ${s}: no queda ningún cerrado de más de ${VIDA_DE_CLUBES.purgaEnAnios} años`);
  verificar(masLleno <= 1.15 && pasados <= ANIOS, `semilla ${s}: desde el sexto año los socios entran en sus clubes (el más lleno, ${Math.round(masLleno * 100)} %; pasados de su lugar ${pasados} veces)`);
  verificar(CLUBES_INSTITUCIONALES.every((id) => mundo.clubes.find((c) => c.id === id).mesas >= CLUBES.find((c) => c.id === id).mesas), `semilla ${s}: ningún institucional tiene menos mesas que al empezar`);
  verificar(mundo.clubes.filter((c) => !c.cerrado).every((c) => c.mesas >= 2), `semilla ${s}: todo club activo tiene 2 mesas o más`);
}

console.log('3. Clubes protegidos y el tope');
{
  const azar = crearAzar(semilla);
  const mundo = crearMundo({ azar });
  const privados = mundo.clubes.filter((c) => !CLUBES_INSTITUCIONALES.includes(c.id));
  const [propio, trabaja, juega, libre] = privados;
  propio.propio = true;
  trabaja.profes[0].usuario = true;
  const cierra = { ...VIDA_DE_CLUBES.cierre };
  VIDA_DE_CLUBES.cierre.base = 1; VIDA_DE_CLUBES.cierre.maximo = 1;
  const r = cerrarAnioDeLosClubes(mundo, azar, { jugadorUsuario: { clubId: juega.id } });
  Object.assign(VIDA_DE_CLUBES.cierre, cierra);
  verificar(!propio.cerrado && !trabaja.cerrado && !juega.cerrado, 'no cierran el club del usuario, donde trabaja ni donde juega');
  verificar(libre.cerrado && r.cerraron.includes(libre.id), 'con probabilidad total, un privado libre cierra');
  verificar(CLUBES_INSTITUCIONALES.every((id) => !mundo.clubes.find((c) => c.id === id).cerrado), 'con probabilidad total, ningún institucional cierra');

  // El tope: se llena de academias y al hacer lugar cierra el privado más débil que no está protegido.
  while (mundo.clubes.filter((c) => !c.cerrado).length < VIDA_DE_CLUBES.tope) abrirAcademiaDelMundo(mundo, azar);
  const activos = () => mundo.clubes.filter((c) => !c.cerrado).length;
  verificar(activos() === VIDA_DE_CLUBES.tope, `se llena hasta el tope de ${VIDA_DE_CLUBES.tope}`);
  const cerrado = hacerLugarParaUnClub(mundo);
  verificar(cerrado && cerrado.cerrado && activos() === VIDA_DE_CLUBES.tope - 1, 'al fundar el usuario con el mundo lleno, cierra un club y deja lugar');
  verificar(hacerLugarParaUnClub(mundo) === null, 'con lugar, no cierra nada');

  const ofertas = { clubes: [{ clubId: 'a' }, { clubId: 'b' }], entrenador: [{ clubId: 'b' }, { clubId: 'c' }] };
  quitarOfertasDeClubesCerrados(ofertas, ['b']);
  verificar(ofertas.clubes.length === 1 && ofertas.entrenador.length === 1, 'las ofertas de un club que cierra se sacan');
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
