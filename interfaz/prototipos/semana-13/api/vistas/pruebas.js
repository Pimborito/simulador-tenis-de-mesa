// SOLO PARA LA ETAPA DE PRUEBAS (v0.50.11): lo que el juego esconde de un jugador, para ver si avanza muy rápido hacia su tope. No es una pantalla
// del juego: se puede borrar sin tocar nada más (la quita `api/pantallas.js` y el archivo). Solo lee. Del jugador, su propia ficha oculta; del
// entrenador, la de cada alumno. Todo en niveles generales (la misma escala que `nivel` en el resto de la API).
//   techoFinal: el nivel que alcanzaría con todos sus atributos en el techo (su tope de grande)
//   techoDeHoy: hasta dónde puede llegar a esta edad por su madurez (ver data/madurez.js)
//   avance: nivel de hoy / techoFinal; sobreElDeHoy: nivel de hoy / techoDeHoy
//   mundo: lo mismo para los chicos del mundo de su edad y rama (mediana, mejor 10 % y máximo), para comparar el ritmo

import { ATRIBUTOS } from '../../data/atributos.js';
import { parteDeMadurez } from '../../data/madurez.js';
import { PRECOCIDAD } from '../../data/madurez.js';
import { nivelGeneral, techoAlcanzable } from '../../engine/jugador.js';
import { jugadoresArgentinos } from '../../engine/internacional/seleccion.js';
import { alumnosDelEntrenador } from '../../engine/entrenador/profeDelUsuario.js';

const r1 = (n) => Math.round(n * 10) / 10;
const pct = (n) => Math.round(n * 1000) / 10;
const nivelCon = (j, atributos) => nivelGeneral({ estilo: j.estilo, atributos });
const claves = Object.keys(ATRIBUTOS);

/** La edad (en años enteros) desde la que ya puede llegar a todo su techo (todos los atributos al 99 % o más). */
function edadDelTecho(j) {
  for (let edad = 8; edad <= 45; edad += 1) if (claves.every((k) => parteDeMadurez(k, edad, j.precocidad ?? 0) >= 0.99)) return edad;
  return null;
}

function fichaOculta(j) {
  const techos = Object.fromEntries(claves.map((k) => [k, j.techos[k]]));
  const deHoy = Object.fromEntries(claves.map((k) => [k, techoAlcanzable(j, k)]));
  const nivel = nivelGeneral(j);
  const techoFinal = nivelCon(j, techos);
  const techoDeHoy = nivelCon(j, deHoy);
  return {
    nivel: r1(nivel), techoFinal: r1(techoFinal), techoDeHoy: r1(techoDeHoy),
    avance: pct(nivel / techoFinal), sobreElDeHoy: pct(nivel / techoDeHoy),
    talento: j.talento, precocidad: j.precocidad ?? 0, esProdigio: (j.precocidad ?? 0) >= PRECOCIDAD.rangoProdigio[0], edadDelTecho: edadDelTecho(j),
  };
}

/** Los chicos del mundo de la misma edad y rama (sin contar al jugador), con su avance hacia el techo. */
function delMundo(partida, j) {
  const par = jugadoresArgentinos(partida.mundo).filter((x) => x.id !== j.id && x.edad === j.edad && x.sexo === j.sexo);
  if (!par.length) return null;
  const orden = (valores) => [...valores].sort((a, b) => a - b);
  const niveles = orden(par.map(nivelGeneral));
  const avances = orden(par.map((x) => nivelGeneral(x) / nivelCon(x, x.techos)));
  const en = (arr, q) => arr[Math.min(arr.length - 1, Math.floor(arr.length * q))];
  const suyo = nivelGeneral(j);
  const suAvance = suyo / nivelCon(j, j.techos);
  return {
    cuantos: par.length,
    nivel: { mediana: r1(en(niveles, 0.5)), mejorDiezPorCiento: r1(en(niveles, 0.9)), maximo: r1(niveles.at(-1)) },
    avance: { mediana: pct(en(avances, 0.5)), mejorDiezPorCiento: pct(en(avances, 0.9)), maximo: pct(avances.at(-1)) },
    superaAlPorcentaje: { enNivel: Math.round((100 * niveles.filter((n) => n <= suyo).length) / niveles.length), enAvance: Math.round((100 * avances.filter((a) => a <= suAvance).length) / avances.length) },
  };
}

/** El tope por edad del jugador: hasta qué nivel podría llegar a cada edad (con su precocidad), para dibujar la curva. */
function curvaDelTecho(j) {
  const filas = [];
  for (let edad = 8; edad <= 30; edad += 2) {
    const alcanzable = Object.fromEntries(claves.map((k) => [k, j.techos[k] * parteDeMadurez(k, edad, j.precocidad ?? 0)]));
    filas.push({ edad, techoDeEsaEdad: r1(nivelCon(j, alcanzable)) });
  }
  return filas;
}

const atributosDe = (j) => claves.map((k) => ({ clave: k, nombre: ATRIBUTOS[k].nombre, valor: r1(j.atributos[k]), techo: r1(j.techos[k]), techoDeHoy: r1(techoAlcanzable(j, k)) }));

export function vistaDePruebas(partida) {
  const aviso = 'Solo para pruebas: son datos que el jugador no ve en el juego. Esta pantalla se puede borrar sin tocar nada más.';
  if (partida.etapa === 'entrenador') {
    const alumnos = alumnosDelEntrenador(partida.mundo, partida.entrenador)
      .map((j) => ({ id: j.id, nombre: j.nombre, edad: j.edad, sexo: j.sexo, ...fichaOculta(j), mundo: delMundo(partida, j) }))
      .sort((a, b) => b.avance - a.avance);
    return { aviso, etapa: 'entrenador', alumnos };
  }
  const j = partida.usuario;
  return { aviso, etapa: 'jugador', persona: { nombre: j.nombre, edad: j.edad, sexo: j.sexo, estilo: j.estilo }, ...fichaOculta(j), mundo: delMundo(partida, j), curvaDelTecho: curvaDelTecho(j), atributos: atributosDe(j) };
}
