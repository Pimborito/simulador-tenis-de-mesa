// Cuánto pesa lo que elige el usuario en el cuaderno: los mismos partidos, enteros y decidiendo todos los puntos, con distintas formas de elegir.
//   node medir.mjs [partidos] [carácter del profe] [bueno|flojo] [marcas]
// Con `marcas` separa qué pesa de lo que marca el profe: el golpe, el lado o los dos, siempre sobre la elección con criterio.
// Imprime, por forma de elegir, los partidos y los puntos ganados. Las semillas son las mismas para todas, así se comparan entre sí.

import { crearAzar } from '../../engine/azar.js';
import { crearNotas } from './js/notas.js';
import { crearPartido } from './js/partido.js';
import { crearProfe, loQueMarca } from './js/profe.js';

const partidos = Number(process.argv[2] ?? 20);
const caracter = process.argv[3] ?? 'equilibrado';
const cual = process.argv[4] ?? 'bueno';

const alguno = (azar, lista) => azar.elegir(lista);
const alAzar = ({ golpes, zonas }, azar) => ({ tipo: alguno(azar, golpes).clave, zona: alguno(azar, zonas).clave });
/** La zona con el rival más lejos, o la más cerca de él. */
const segunHueco = (zonas, azar, mejor) => { const tope = (mejor ? Math.max : Math.min)(...zonas.map((z) => z.descubierto ?? 0)); return alguno(azar, zonas.filter((z) => (z.descubierto ?? 0) === tope)).clave; };
const primeros = (...listas) => listas.find((l) => l.length);

const conCriterio = ({ golpes, zonas }, azar) => ({ tipo: alguno(azar, primeros(golpes.filter((g) => g.condicion === 'buena' && !g.previsible), golpes.filter((g) => g.condicion !== 'mala' && !g.previsible), golpes)).clave, zona: segunHueco(zonas, azar, true) });

/** Cómo elige cada uno: `(elecciones, marcado, azar)`. */
const FORMAS = {
  // Todo lo que la hoja deja ver con la mejor lectura: un golpe que le queda bien y que no se esperan, al hueco.
  'con criterio': (elecciones, _, azar) => conCriterio(elecciones, azar),
  'siguiendo al profe': (elecciones, marcado, azar) => { const otra = alAzar(elecciones, azar); return { tipo: marcado.golpes.length ? alguno(azar, marcado.golpes) : otra.tipo, zona: marcado.zona ?? otra.zona }; },
  // El golpe marcado solo si no le queda mal ni se lo esperan, y el lado marcado una de cada dos veces; en lo demás, con criterio.
  'profe con criterio': (elecciones, marcado, azar) => {
    const propia = conCriterio(elecciones, azar); const sirven = elecciones.golpes.filter((g) => marcado.golpes.includes(g.clave) && g.condicion !== 'mala' && !g.previsible);
    return { tipo: sirven.length ? alguno(azar, sirven).clave : propia.tipo, zona: marcado.zona && azar.chance(0.5) ? marcado.zona : propia.zona };
  },
  'al azar': (elecciones, _, azar) => alAzar(elecciones, azar),
  'a propósito mal': ({ golpes, zonas }, _, azar) => ({ tipo: alguno(azar, primeros(golpes.filter((g) => g.condicion === 'mala'), golpes.filter((g) => g.condicion !== 'buena'), golpes)).clave, zona: segunHueco(zonas, azar, false) }),
  'siempre lo mismo': ({ golpes, zonas }) => ({ tipo: golpes[0].clave, zona: zonas[0].clave }),
};

/** Con criterio, pero obedeciendo siempre lo marcado en el golpe, en el lado o en los dos. */
const obedeciendo = (elGolpe, elLado) => (elecciones, marcado, azar) => {
  const propia = conCriterio(elecciones, azar);
  return { tipo: elGolpe && marcado.golpes.length ? alguno(azar, marcado.golpes) : propia.tipo, zona: (elLado && marcado.zona) || propia.zona };
};
const SEPARADAS = { 'con criterio': obedeciendo(false, false), 'solo el golpe': obedeciendo(true, false), 'solo el lado': obedeciendo(false, true), 'golpe y lado': obedeciendo(true, true) };
const marcas = process.argv[5] === 'marcas';
const formas = marcas ? SEPARADAS : FORMAS;
const conMarca = { decisiones: 0, golpe: 0, lado: 0 }; // en cuántas decisiones había algo marcado

const terminaElSet = ([a, b]) => Math.max(a, b) >= 11 && Math.abs(a - b) >= 2;

function jugar(numero, forma) {
  const azar = crearAzar(90000 + numero); const profe = crearProfe(caracter, cual); const notas = crearNotas();
  const partido = crearPartido({ desde: 'principio', cuanto: 'todo', profe: profe.enElBanco, numero });
  let marca = null; let anotados = 0;
  for (;;) {
    const ahora = partido.avanzar(); const { puntos, decision, usuario, rival } = ahora;
    for (; anotados < puntos.length; anotados++) notas.anotar(puntos[anotados]);
    if (ahora.resultado) return { gano: ahora.resultado.gano, ganados: puntos.filter((p) => p.ganoElUsuario).length, puntos: puntos.length };
    if (decision.tipo === 'plan') {
      const cortes = puntos.map((p, i) => (terminaElSet(p.marcador) ? i + 1 : null)).filter((i) => i !== null);
      const delSet = puntos.slice(cortes.at(-2) ?? 0, cortes.at(-1));
      marca = puntos.length ? profe.entreSets({ usuario, puntos: delSet, gano: delSet.at(-1).ganoElUsuario, ladoFlojo: notas.ladoFlojo() }).marca : profe.antes({ usuario, rival }).marca;
      partido.contestar({ plan: 'equilibrado' });
    } else if (decision.tipo === 'minuto') partido.contestar({ plan: decision.situacion.minuto.plan?.clave ?? null });
    else {
      const marcado = loQueMarca(marca, decision); conMarca.decisiones += 1; conMarca.golpe += Number(marcado.golpes.length > 0); conMarca.lado += Number(Boolean(marcado.zona));
      partido.contestar(formas[forma](decision.elecciones, marcado, azar));
    }
  }
}

console.log(`Profe ${caracter} ${cual}, ${partidos} partidos enteros por forma de elegir\n`);
for (const forma of Object.keys(formas)) {
  const inicio = Date.now(); const jugados = Array.from({ length: partidos }, (_, n) => jugar(n, forma));
  const suma = (de) => jugados.reduce((t, p) => t + Number(p[de]), 0);
  console.log(`${forma.padEnd(20)} partidos ${(100 * suma('gano') / partidos).toFixed(0).padStart(3)} %   puntos ${(100 * suma('ganados') / suma('puntos')).toFixed(1)} %   (${((Date.now() - inicio) / 1000).toFixed(0)} s)`);
}

const parte = (n) => Math.round((100 * n) / conMarca.decisiones);
console.log(`\nDecisiones con golpe marcado: ${parte(conMarca.golpe)} %, con lado marcado: ${parte(conMarca.lado)} %`);
