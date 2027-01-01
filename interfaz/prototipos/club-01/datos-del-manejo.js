// El club propio, ya teniéndolo (las pestañas «La caja», «Socios» y lo del personal en «El equipo»): lo que hay, lo que se puede decidir y lo que ya quedó anotado para la
// semana. Funciones puras. Lo decidido viaja entero en `decisiones.club`, así que acá también se arma el que sigue.

const CERCA = 1e-9;
const miles = (n) => Math.round(n / 1000) * 1000;
const clave = (turnos) => turnos.map((t) => `${t.dia}-${t.franja}`).sort().join();

export const DIAS = [['lunes', 'Lun'], ['martes', 'Mar'], ['miercoles', 'Mié'], ['jueves', 'Jue'], ['viernes', 'Vie'], ['sabado', 'Sáb'], ['domingo', 'Dom']];
export const FRANJAS = [['manana', 'Mañana'], ['tarde', 'Tarde'], ['noche', 'Noche']];

/** Si `valor` es lo que el club ya tiene, no hay nada que anotar. */
const SIN_CAMBIO = {
  parteDelSueldo: (v, c) => v === c.caja.sueldo.parte,
  cuotaFactor: (v, c) => Math.abs(v - c.cuota.factor) < CERCA,
  turnos: (v, c) => clave(v) === clave(c.turnos.turnos),
  inscripciones: (v, c) => v.liga === c.liga && v.copa === c.copa,
  publicar: (v) => !v,
  aportar: (v) => !v,
  retirar: (v) => !v,
  prestamo: (v) => !v,
  salir: (v) => !v,
  contratar: (v) => !v.length,
  despedir: (v) => !v.length,
  administrador: (v, c) => v === c.personal.administrador,
  kinesiologo: (v, c) => v === c.personal.kinesiologo,
  communityManager: (v, c) => v === c.personal.communityManager,
  mesas: (v) => !v,
  mesasDeTorneo: (v) => !v,
  venderMesas: (v) => !v,
  renovarMesas: (v) => !v,
  financiar: (v) => !v,
  mejorar: (v) => !v.length,
  renovarMejoras: (v) => !v.length,
  venderMejoras: (v) => !v.length,
};

/** El `decisiones.club` que queda después de elegir `valor` en `que`. */
export function decidirEnElClub(club, que, valor) {
  const { [que]: _, ...resto } = club.decisionesPuestas ?? {};
  return SIN_CAMBIO[que](valor, club) ? resto : { ...resto, [que]: valor };
}

const conSigno = (lineas) => lineas.map((l) => ({ texto: l.texto, valor: l.valor }));

/** La pestaña «La caja». `propio` es la plata que tiene él, fuera del club. */
function cajaALaVista({ club, puestas, propio }) {
  const { caja, personal: { cuenta }, salir } = club;
  const gastos = caja.gastosFijosPorSemana.valor;
  const aportes = [['1 mes', 4], ['3 meses', 13], ['6 meses', 26]].map(([texto, semanas]) => ({ texto, valor: miles(gastos * semanas) })).filter((a) => a.valor > 0 && a.valor <= propio);
  const retirable = caja.retirable.valor; const maximo = caja.maximoDePrestamo.valor; const deuda = caja.deuda.valor; const saldo = caja.saldo.valor;
  const venta = salir.precioDeVenta.valor;
  return {
    saldo, propio, enApuros: caja.enApuros, cuenta: { entra: cuenta.entraPorSemana.valor, sale: cuenta.gastosPorSemana.valor, sobra: cuenta.sobra.valor, aguanta: cuenta.semanasQueAguanta },
    reserva: caja.reserva.texto,
    semana: { ingresos: conSigno(caja.semana.ingresos), gastos: conSigno(caja.semana.gastos) }, anio: { ingresos: conSigno(caja.anio.ingresos), gastos: conSigno(caja.anio.gastos) },
    sueldo: {
      parte: puestas.parteDelSueldo ?? caja.sueldo.parte, anotado: puestas.parteDelSueldo !== undefined, ultimo: caja.sueldo.ultimo.valor, aclaracion: caja.sueldo.aclaracion,
      opciones: caja.sueldo.opciones.map((o) => ({ parte: o.parte, texto: o.texto, hasta: o.hasta.valor })),
    },
    aportar: { elegido: puestas.aportar ?? 0, opciones: aportes },
    retirar: { elegido: puestas.retirar ?? 0, hay: retirable, mitad: Math.floor(retirable / 2) },
    deuda, prestamos: caja.prestamos.map((p) => ({ origen: p.origen === 'vendedor' ? 'El dueño anterior' : 'El banco', restante: p.restante.valor, cuota: p.cuota.valor, faltan: p.faltan, atrasadas: p.atrasadas ?? 0, loPierdeCon: p.loPierdeCon })),
    paraPonerseAlDia: caja.paraPonerseAlDia.valor,
    prestamo: { elegido: puestas.prestamo ?? 0, maximo, mitad: Math.floor(maximo / 2) },
    salir: { elegido: puestas.salir ?? null, precio: venta, quedaAlVender: venta + saldo - deuda, pierdeAlCerrar: Math.max(0, saldo), debeAlCerrar: deuda + Math.max(0, -saldo) },
  };
}

/** La cuota elegida: cuánto sale, cómo la ven y cuántos se irían; y la de un paso para cada lado. */
function cuotaALaVista({ cuota }, puestas) {
  const factor = puestas.cuotaFactor ?? cuota.factor;
  const distancia = (o) => Math.abs(o.factor - factor);
  const i = cuota.opciones.reduce((mejor, o, j) => (distancia(o) < distancia(cuota.opciones[mejor]) ? j : mejor), 0);
  const { porSocio, seIrianPorAnio } = cuota.opciones[i];
  return {
    porSocio: porSocio.valor, seIrian: seIrianPorAnio, deLaNormal: Math.round((factor - 1) * 100), anotada: puestas.cuotaFactor !== undefined,
    cara: factor > cuota.aceptan.factor + CERCA, aceptan: cuota.aceptan.porSocio.valor,
    menos: cuota.opciones[i - 1]?.factor ?? null, mas: cuota.opciones[i + 1]?.factor ?? null,
  };
}

/** La pestaña «Socios». */
function sociosALaVista({ club, puestas, acciones }) {
  const { socios, turnos, redes, personal } = club;
  const elegidos = puestas.turnos ?? turnos.turnos;
  const inscripciones = { liga: puestas.inscripciones?.liga ?? club.liga, copa: puestas.inscripciones?.copa ?? club.copa };
  return {
    cantidad: socios.cantidad, cupo: club.cupoDeSocios, lesionados: socios.lesionados, lista: socios.lista,
    acciones: club.gestionGastaAcciones ? { quedan: acciones.quedan, noEntran: acciones.noEntran } : null,
    cuota: cuotaALaVista(club, puestas),
    turnos: { elegidos, anotados: puestas.turnos !== undefined, minimo: turnos.minimo, maximo: turnos.maximo },
    inscripciones: { ...inscripciones, anotadas: puestas.inscripciones !== undefined, costo: { liga: club.costoDeInscripcionPorAnio.liga.valor, copa: club.costoDeInscripcionPorAnio.copa.valor } },
    auspicios: {
      fama: redes.fama, visibilidad: redes.visibilidad, maximo: redes.maximoDeAuspicios, ofertas: redes.ofertas.length, conCommunityManager: personal.communityManager,
      contratos: redes.auspicios.map((a) => ({ marca: a.marca, paga: a.pagoSemanal.valor, quedan: a.semanasRestantes, pide: a.publicacionesPedidas, hechas: a.cumplimiento?.hechas ?? 0, aviso: a.cumplimiento?.aviso ?? null })),
    },
    publicar: puestas.publicar ?? 0,
  };
}

/** Lo de las dos pestañas. Sin club propio no están. */
export function manejoALaVista({ club, propio, acciones }) {
  if (!club.tiene) return { caja: { hay: false }, socios: { hay: false } };
  const puestas = club.decisionesPuestas ?? {};
  return {
    caja: { hay: true, ...cajaALaVista({ club, puestas, propio }) },
    socios: { hay: true, ...sociosALaVista({ club, puestas, acciones }) },
  };
}
