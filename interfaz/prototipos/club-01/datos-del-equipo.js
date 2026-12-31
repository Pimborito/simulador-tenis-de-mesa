// De lo que contesta la API a lo que muestra «El equipo»: la gente que paga la caja del club propio y la que paga el entrenador. Funciones puras.

const PUESTOS_DEL_CLUB = [
  ['administrador', 'Administrador', 'Se ocupa de la gestión del club: no te gasta acciones'],
  ['kinesiologo', 'Kinesiólogo', 'Una sesión gratis por semana a cada socio lesionado'],
  ['communityManager', 'Community manager', 'Publica por el club y hace que se vea más'],
];

/** El personal del club propio, con lo que ya quedó anotado para la semana. */
function personalALaVista({ club, acciones, fotos }) {
  const { personal } = club; const puestas = club.decisionesPuestas ?? {};
  const niveles = personal.paraContratar.map((o) => ({ nivel: o.nivel, sueldo: o.sueldoAproximado.valor }));
  const sueldoDe = (nivel) => niveles.find((o) => o.nivel === nivel)?.sueldo;
  const pedidos = (puestas.contratar ?? []).map((nivel) => ({ nivel, sueldo: sueldoDe(nivel) }));
  const deNivel = niveles.reduce((mejor, o) => (Math.abs(o.nivel - club.nivel) < Math.abs(mejor - club.nivel) ? o.nivel : mejor), niveles[0].nivel);
  return {
    alcanza: personal.cuenta.alcanza, sobra: personal.cuenta.sobra.valor,
    acciones: club.gestionGastaAcciones ? { quedan: acciones.quedan, noEntran: acciones.noEntran } : null,
    profes: personal.profes.map((p) => ({
      id: p.id, nombre: p.nombre, nivel: p.nivel, esVos: p.esVos, sueldo: p.sueldo?.valor, sePaga: p.sePaga, cuestaDespedirlo: p.costoDeDespido?.valor,
      seVa: Boolean(puestas.despedir?.includes(p.id)), foto: fotos[p.id] ?? null,
    })),
    // el que se va deja su lugar recién cuando pasa la semana
    maximo: personal.maximoDeProfes, lugares: personal.maximoDeProfes - personal.contratados - pedidos.length, pedidos, niveles, deNivel,
    puestos: PUESTOS_DEL_CLUB.map(([clave, nombre, hace]) => ({
      clave, nombre, hace, sueldo: personal.sueldos[clave].valor, tiene: puestas[clave] ?? personal[clave], anotado: puestas[clave] !== undefined,
    })),
  };
}

/** El equipo que paga él. Solo de principal. */
function propioALaVista(equipoPropio) {
  if (!equipoPropio.disponible) return null;
  return {
    pago: equipoPropio.sueldosPorSemana.valor, alcanza: equipoPropio.semanasQueAlcanza,
    gente: equipoPropio.gente.map((g) => ({ clave: g.clave, nombre: g.nombre, efecto: g.efecto, sueldo: g.sueldo.valor, contratado: g.contratado, desde: g.desde?.texto ?? null, puede: g.puedeContratarlo, motivo: g.motivo })),
  };
}

/** La pestaña «El equipo». No está si no tiene ni club propio ni a quién contratar para él. */
export function equipoALaVista({ club, equipoPropio, acciones, fotos }) {
  const personal = club.tiene ? personalALaVista({ club, acciones, fotos }) : null;
  const mio = propioALaVista(equipoPropio);
  return { hay: Boolean(personal || mio), personal, mio };
}
