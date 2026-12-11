// Revisión del sistema de competencia FATM (grupos, llave A y B, por etapas): con 3 a 140 participantes ordenados
// por fuerza y el más fuerte siempre ganando, cada uno aparece una vez y el podio es el de los cuatro mejores.
// Uso: node pruebas/revisiones/llaves-fatm.js (al final, "errores 0")

import { crearAzar } from '../../engine/azar.js';
import { jugarCompetenciaFatm } from '../../engine/nacional/sistemaFatm.js';

const azar = crearAzar(1);
const AFILIADAS = ['fetemba', 'asateme', 'fecoteme', 'fmtm'];
const preclasificadosPara = (n) => (n >= 58 ? 16 : n >= 35 ? 8 : n >= 19 ? 4 : 0);

let errores = 0;
for (let n = 3; n <= 140; n++) {
  for (const caso of [{}, { porEtapas: true }, { preclasificados: preclasificadosPara(n), llaveB: true }]) {
    const participantes = Array.from({ length: n }, (_, i) => ({ id: `p${i}`, elo: 2000 - i, afiliada: AFILIADAS[i % 4] }));
    const jugar = (a, b) => (a.elo > b.elo ? a : b);
    const r = jugarCompetenciaFatm({ participantes, jugar, valor: (p) => p.elo, azar, mejorDeLlaveA: caso.porEtapas ? 7 : 5, ...caso });
    const ids = r.posiciones.map((p) => p.id);
    const podio = r.podio.map((p) => p.ids[0]);
    const podioBien = podio[0] === 'p0' && podio[1] === 'p1' && (n <= 5 || podio.slice(2).sort().join() === 'p2,p3');
    if (new Set(ids).size !== n || ids.length !== n || !podioBien) {
      errores += 1;
      if (errores < 10) console.log('falla', n, JSON.stringify(caso), podio, ids.length);
    }
  }
}
console.log('errores', errores);
