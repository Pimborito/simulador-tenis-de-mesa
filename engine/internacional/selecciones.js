// Selecciones de América: jugadores completos, como los padrones de las otras afiliadas (engine/nacional/padrones.js),
// porque son los rivales de la Selección en los torneos continentales y se juegan punto por punto (v0.21). Mientras
// tanto juegan el circuito de forma resumida. No entrenan semana a semana: una vez por año progresan de forma
// resumida (progresarUnAnio), se retiran y entran chicos nuevos. Cada país mantiene su fuerza: si le faltan mayores,
// se completa el plantel con el nivel de su puesto (SELECCIONES_AMERICA en data/internacional/paises.js).

import { SELECCIONES_AMERICA, EDADES_PLANTEL_MAYOR, CARRERA_DE_AFUERA, RESTO_DEL_MUNDO } from '../../data/internacional/paises.js';
import { CLAVES_ATRIBUTOS, ESCALA } from '../../data/atributos.js';
import { crearJugador, nivelGeneral } from '../jugador.js';
import { progresarUnAnio } from '../nacional/padrones.js';
import { crearPerfilTactico } from '../partido/ia.js';
import { nombreAlAzar, parteDelTecho } from './restoDelMundo.js';
import { limitar } from '../util.js';

const EDAD_MAXIMA_JUVENIL = RESTO_DEL_MUNDO.edadesJuveniles[1];

/** Selecciones iniciales: { pais: { jugadores: [] } }. */
export function crearSelecciones(azar) {
  const selecciones = {};
  for (const [pais, config] of Object.entries(SELECCIONES_AMERICA)) {
    const jugadores = [];
    for (const sexo of ['m', 'f']) {
      const rama = config[sexo];
      for (let puesto = 0; puesto < rama.adultos; puesto++) {
        const edad = Number(azar.elegirPonderado(EDADES_PLANTEL_MAYOR));
        jugadores.push(crearDeSeleccion(azar, pais, { sexo, edad, nivel: nivelDelPuesto(rama, puesto) + azar.normal(0, 1) }));
      }
      for (let i = 0; i < rama.juveniles; i++) jugadores.push(crearChico(azar, pais, sexo, azar.entero(12, EDAD_MAXIMA_JUVENIL)));
    }
    for (const figura of config.figuras ?? []) {
      jugadores.push(crearDeSeleccion(azar, pais, { sexo: figura.sexo, edad: figura.edad, nivel: figura.nivel, techo: figura.techo }));
    }
    selecciones[pais] = { jugadores };
  }
  return selecciones;
}

/** Todos los jugadores activos de las selecciones. */
export function jugadoresDeSelecciones(selecciones) {
  return Object.values(selecciones).flatMap((s) => s.jugadores.filter((j) => !j.retirado));
}

/**
 * Fin de año: progresión resumida, cumpleaños, retiros, chicos que no llegan, plantel mayor con su tamaño (se van los
 * de menos nivel; si faltan, se completa con el nivel de cada puesto) y chicos nuevos.
 */
export function cerrarAnioSelecciones(selecciones, azar) {
  const c = CARRERA_DE_AFUERA;
  for (const [pais, seleccion] of Object.entries(selecciones)) {
    const config = SELECCIONES_AMERICA[pais];
    for (const j of seleccion.jugadores) {
      progresarUnAnio(j);
      j.edad += 1;
      const chanceRetiro = j.edad >= c.retiroSeguro ? 1 : Math.max(0, j.edad - c.retiroDesde) * c.chancePorAnio;
      if (azar.chance(chanceRetiro)) j.retirado = true;
    }
    for (const sexo of ['m', 'f']) {
      const rama = config[sexo];
      const activos = seleccion.jugadores.filter((j) => j.sexo === sexo && !j.retirado);
      const mayores = activos.filter((j) => j.edad > EDAD_MAXIMA_JUVENIL).sort((a, b) => nivelGeneral(b) - nivelGeneral(a));
      // Los que sobran (los de menos nivel) dejan la selección; las figuras de la rama no ocupan lugar.
      const figuras = (config.figuras ?? []).filter((f) => f.sexo === sexo).length;
      for (const j of mayores.slice(rama.adultos + figuras)) j.retirado = true;
      for (let puesto = mayores.length; puesto < rama.adultos; puesto++) {
        seleccion.jugadores.push(crearDeSeleccion(azar, pais, { sexo, edad: azar.entero(19, 24), nivel: nivelDelPuesto(rama, puesto) + azar.normal(0, 1) }));
      }
      const chicos = activos.filter((j) => j.edad <= EDAD_MAXIMA_JUVENIL).length;
      for (let i = chicos; i < rama.juveniles; i++) seleccion.jugadores.push(crearChico(azar, pais, sexo, 12));
    }
    seleccion.jugadores = seleccion.jugadores.filter((j) => !j.retirado);
  }
}

function nivelDelPuesto(rama, puesto) {
  return rama.mejor - puesto * rama.caida;
}

/** Un chico que sigue la federación: su techo sale del de los mejores chicos del país (de figura, muy de vez en cuando). */
function crearChico(azar, pais, sexo, edad) {
  const config = SELECCIONES_AMERICA[pais];
  const figura = azar.chance(config.chanceFigura);
  const techo = figura ? azar.entre(102, 108) : config[sexo].techoJuvenil - Math.abs(azar.normal(0, 5));
  return crearDeSeleccion(azar, pais, { sexo, edad, techo, nivel: techo * parteDelTecho(edad, 0.4) + azar.normal(0, 1.5) });
}

/**
 * Un jugador de una selección con un nivel dado: se crea con el motor de siempre (escala de élite) y se llevan sus
 * atributos a ese nivel. techo: el techo medio al que puede llegar (si falta, un poco más que su nivel).
 */
function crearDeSeleccion(azar, pais, { sexo, edad, nivel, techo }) {
  const config = SELECCIONES_AMERICA[pais];
  const j = crearJugador({
    azar, edad, sexo, techoMedio: techo ?? nivel + 1.5, techoMaximo: ESCALA.techoElite, puedeSerFenomeno: false,
    precocidad: edad <= EDAD_MAXIMA_JUVENIL ? 0.4 : undefined,
    nombre: nombreAlAzar(azar, config.lengua, sexo),
  });
  llevarANivel(j, nivel);
  j.pais = pais;
  j.perfilTactico = crearPerfilTactico(j, azar);
  j.dedicacion = 5; // de selección: entrenan como profesionales
  j.esNpc = true;
  j.elo = Math.round(1000 + (nivel - 30) * 12);
  return j;
}

/** Mueve todos los atributos lo mismo hasta que el nivel general sea el pedido; el techo nunca queda por debajo. */
function llevarANivel(j, objetivo) {
  for (let vuelta = 0; vuelta < 3; vuelta++) {
    const diferencia = objetivo - nivelGeneral(j);
    for (const clave of CLAVES_ATRIBUTOS) {
      j.atributos[clave] = Math.round(limitar(j.atributos[clave] + diferencia, 1, ESCALA.techoElite) * 10) / 10;
      j.techos[clave] = Math.max(j.techos[clave], Math.ceil(j.atributos[clave]));
    }
  }
}
