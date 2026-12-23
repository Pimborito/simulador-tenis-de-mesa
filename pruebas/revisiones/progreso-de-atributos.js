// Revisión del progreso de los atributos (v0.104.0): `progreso` de `fichaJugador` (llega a 1 justo cuando cambia el número), la barra de cada sesión y `atributos` de
// `entrenamientoDeLaSemana` (antes, después y los motivos, que suman el cambio), con vidas de un chico, un adulto y un veterano.
// Uso: node pruebas/revisiones/progreso-de-atributos.js [semanas] [semilla]
// Qué tiene que dar: todo "ok"; cada línea empieza con "ok" o "MAL" y al final dice "errores 0".
import { crearPartida } from '../../engine/carrera/partida.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { decisionesDeLaSemana, responderFrenos } from '../../engine/carrera/decisorAutomatico.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { conProgreso } from '../../api/vistas/comun.js';
import { vistaDeFichaJugador, vistaDelEntrenamientoDeLaSemana } from '../../api/vistas/jugador.js';
import { DIAS, FRANJAS } from '../../data/actividades.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semanas = argumento(0, 30);
const semilla = argumento(1, 7);
const cerca = (a, b, margen) => Math.abs(a - b) <= margen;

console.log('1. La barra');
verificar(JSON.stringify([54, 54.25, 54.4999, 54.5].map(conProgreso)) === JSON.stringify([{ valor: 54, progreso: 0.5 }, { valor: 54, progreso: 0.75 }, { valor: 54, progreso: 0.999 }, { valor: 55, progreso: 0 }]), 'se completa justo cuando el número pasa de 54 a 55');

for (const [arranque, edad, nombre] of [['deChico', 10, 'un chico'], ['deGrande', 20, 'un adulto'], ['deGrande', 42, 'un veterano']]) {
  console.log(`2. ${semanas} semanas de ${nombre}`);
  const p = crearPartida({ semilla, arranque, familia: 'media' });
  p.usuario.edad = edad;
  const motivos = {};
  const mal = { suma: 0, exacta: 0, encadena: 0, partidos: 0, falta: 0 };
  for (let s = 0; s < semanas && p.etapa === 'jugador'; s++) {
    const antes = { ...p.usuario.atributos };
    const r = jugarSemana(p, decisionesDeLaSemana(p));
    const exactos = p.ultimaSemana.atributos;
    for (const c of exactos) {
      if (!cerca(Object.values(c.motivos).reduce((a, b) => a + b, 0), c.despues - c.antes, 1e-9)) mal.exacta += 1;
      if (c.motivos.partidos && !['lecturaTactica', 'cabeza'].includes(c.atributo)) mal.partidos += 1;
      for (const m of Object.keys(c.motivos)) motivos[m] = (motivos[m] ?? 0) + 1;
    }
    for (const [clave, v] of Object.entries(p.usuario.atributos)) if (Math.abs(v - antes[clave]) > 1e-9 && !exactos.some((c) => c.atributo === clave)) mal.falta += 1;
    const v = vistaDelEntrenamientoDeLaSemana(p);
    for (const c of v.atributos) if (!cerca(c.despues.valor + c.despues.progreso - c.antes.valor - c.antes.progreso, c.cambio, 0.0021)) mal.suma += 1;
    const ultima = {};
    for (const x of v.sesiones) for (const g of x.ganancias) {
      if (ultima[g.atributo] && g.atributo !== 'lecturaTactica' && // entre sesiones también suma con las series y el análisis de video
        !cerca(g.antes.valor + g.antes.progreso, ultima[g.atributo].valor + ultima[g.atributo].progreso, 0.0021)) mal.encadena += 1;
      ultima[g.atributo] = g.despues;
    }
    responderFrenos(p, r.frenos);
  }
  verificar(Object.values(mal).every((n) => n === 0), `los motivos suman el cambio, no falta ninguno y las sesiones se encadenan ${JSON.stringify(mal)}`);
  console.log(`   motivos vistos: ${JSON.stringify(motivos)}`);
  verificar(motivos.entrenamiento > 0 && (edad < 12 || motivos.series > 0) && motivos.partidos > 0 && (edad < 30 || motivos.edad > 0), 'aparecen los motivos que tocan a esa edad');
  const atributos = vistaDeFichaJugador(p).grupos.flatMap((g) => g.atributos);
  verificar(atributos.every((a) => a.progreso >= 0 && a.progreso < 1 && cerca(a.valor + a.progreso - 0.5, p.usuario.atributos[a.clave], 0.0011)), 'la ficha trae el progreso de cada atributo');
  verificar(JSON.stringify(vistaDelEntrenamientoDeLaSemana(desempaquetar(empaquetar(p)))) === JSON.stringify(vistaDelEntrenamientoDeLaSemana(p)), 'guardada y cargada muestra lo mismo');
}

console.log('3. Una semana sin entrenar y una partida vieja');
{
  const p = crearPartida({ semilla, arranque: 'deGrande', familia: 'media' });
  jugarSemana(p, { plantilla: Object.fromEntries(DIAS.map((d) => [d, Object.fromEntries(FRANJAS.map((f) => [f, { tipo: 'libre' }]))])) });
  const v = vistaDelEntrenamientoDeLaSemana(p);
  verificar(v.atributos.some((c) => c.cambio === -0.12 && c.motivos[0].clave === 'pocasSesiones'), 'sin entrenar, lo físico y lo técnico bajan 0,12 con su motivo');
  delete p.ultimaSemana.atributos; for (const s of p.ultimaSemana.entrenamiento.sesiones) delete s.desde;
  verificar(vistaDelEntrenamientoDeLaSemana(p).atributos.length === 0, 'una partida de antes no lo trae y no falla');
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
