// La plata del usuario, de jugador o de entrenador: el saldo, en qué entra y se va, los préstamos y la evolución. Solo lee.

import { familiaVista } from './empezar.js';
import { tratoDeLaFamilia, parteDelAportePorEstudio } from '../../engine/economia/familia.js';
import { PRESTAMOS } from '../../data/economia.js';
import { deudaTotal, condicionesDePrestamo, ingresoQuePideElBanco, armarPrestamo, cuotaDeLaSemana, cuotasQueFaltan } from '../../engine/economia/prestamos.js';
import { margenDeDeuda } from '../../engine/economia/cuenta.js';
import { pesosEnPantalla } from './comun.js';

const monto = (valor) => ({ valor: Math.round(valor), texto: pesosEnPantalla(valor) });

/** Cómo se llama cada cosa que se anota en la cuenta (los conceptos de `asentar`), también en la caja del club propio. */
export const CONCEPTOS = {
  // Lo que entra
  aporteFamiliar: 'Aporte de la familia', ayudaDeLaFamilia: 'Ayuda de la familia', trabajo: 'Trabajo', darClases: 'Dar clases', manoEnElClub: 'Dar una mano en el club',
  premios: 'Premios', contratoEuropeo: 'Contrato en Europa', sponsors: 'Marcas', prestamo: 'Préstamo', sueldo: 'Sueldo', sueldoSeleccion: 'Sueldo de la Selección', reventa: 'Venta de material',
  tmtPropio: 'Tu TMT', retiroDelClub: 'Retiro del club', ventaDeBienes: 'Venta de la casa o el auto',
  // Lo que se va
  vida: 'Vida diaria', vidaAfuera: 'Vivir en Europa', cuotaDelClub: 'Cuota del club', material: 'Material', clasesParticulares: 'Clases particulares', inscripciones: 'Inscripciones', viajes: 'Viajes',
  torneosDeAfuera: 'Torneos de afuera', campamento: 'Campamento', salidas: 'Salidas con amigos', psicologo: 'Psicólogo', kinesiologia: 'Kinesiología', preparador: 'Preparador físico', nutricionista: 'Nutricionista',
  curso: 'Curso de entrenador', cursos: 'Cursos', communityManager: 'Community manager', multaDeSponsor: 'Multa de una marca', eventoDeVida: 'Cosas de la vida', psicologoDeAlumnos: 'Psicólogo para alumnos',
  kinesiologiaDeAlumnos: 'Kinesiología para alumnos', viajesDeScouting: 'Viajes para ver chicos', viajesDeCompetencia: 'Viajes con tus alumnos', giras: 'Giras de alumnos', becas: 'Becas de alumnos', equipoPropio: 'Sueldos de tu equipo', equipoPersonal: 'Sueldo de tu equipo', escuelita: 'Tu escuelita', aperturaDeEscuelita: 'Abrir tu escuelita', compraDeBienes: 'Compra de la casa o el auto', gastosDeLaCasa: 'Gastos de la casa', gastosDelAuto: 'Gastos del auto', gastosDeLosHijos: 'Gastos de los hijos', ampliacionDeLaCasa: 'Sumar lugar en la casa', arregloDeLaCasa: 'Arreglo de la casa', vacaciones: 'Vacaciones', pasantia: 'La pasantía afuera',
  camisetas: 'Camisetas',
  cuotaAlVendedor: 'Cuota al dueño anterior', interesAlVendedor: 'Interés al dueño anterior',
  cuotaDePrestamo: 'Cuota del préstamo', interesDePrestamo: 'Interés del préstamo', interesDelSaldo: 'Interés por estar en rojo',
  // El club propio
  cuotas: 'Cuotas de los socios', clases: 'Clases', cantina: 'Cantina', aporteDelDueño: 'Lo que pusiste vos', ventaDeMesas: 'Venta de mesas', ventaDeMejoras: 'Venta de mejoras', ventaDelCentro: 'Venta del centro de alto rendimiento', altoRendimiento: 'Centro de alto rendimiento', entrenadorDelCentro: 'Entrenador del centro', indemnizaciones: 'Indemnizaciones', alquiler: 'Alquiler',
  mantenimiento: 'Mantenimiento', sueldosDeProfes: 'Sueldos de los profes', administrador: 'Administrador', kinesiologo: 'Kinesiólogo', sueldoDelDueño: 'Tu sueldo', inversion: 'Inversiones en el local', puestaEnMarcha: 'Puesta en marcha',
};
/** Las líneas de un lado de la cuenta: `[{ clave, texto, monto, valor }]`. */
export const lineas = (objeto) => Object.entries(objeto ?? {}).map(([clave, valor]) => ({ clave, texto: CONCEPTOS[clave] ?? clave, monto: pesosEnPantalla(valor), valor: Math.round(valor) }));

const ORIGENES = { familia: 'Tu familia', banco: 'El banco', vendedor: 'El dueño anterior de tu club' };
const POR_QUE_NO_PRESTAN = {
  familia: { edad: () => 'A tu edad, tu familia ya no te presta plata', sinAyuda: () => 'Tu familia ya no te puede prestar más por este año' },
  banco: {
    edad: () => `El banco presta desde los ${PRESTAMOS.banco.edadMinima} años`,
    ingresos: (cuenta) => `El banco pide que ganes al menos ${pesosEnPantalla(ingresoQuePideElBanco(cuenta))} por semana`,
    yaDebe: () => 'Ya le debés al banco todo lo que te puede prestar',
  },
};

/** Un origen con sus condiciones de hoy y, si no presta, el motivo escrito. */
export function ofertaDePrestamo({ economia, usuario }, origen) {
  const { maximo, cuotas, tasaAnual, motivo } = condicionesDePrestamo(economia, origen, usuario.edad);
  return { origen, origenTexto: ORIGENES[origen], maximo, texto: pesosEnPantalla(maximo), puede: !motivo, motivo: motivo && POR_QUE_NO_PRESTAN[origen][motivo](economia), cuotas, tasaAnual, tasaTexto: tasaAnual ? `${Math.round(tasaAnual * 100)} % anual` : 'Sin interés' };
}

/** Una deuda: lo pedido, lo que resta, lo que se paga esta semana y cuántas cuotas faltan. */
function vistaDeUnPrestamo(p) {
  const { capital, interes } = cuotaDeLaSemana(p);
  return { origen: p.origen, origenTexto: ORIGENES[p.origen], restante: pesosEnPantalla(p.restante), pedido: monto(p.principal), resta: monto(p.restante), cuota: monto(capital + interes), interes: monto(interes), faltan: cuotasQueFaltan(p), tasaAnual: p.tasaAnual };
}

/** Su familia: el nombre y, mientras lo sostiene, el beneficio y la contra (null si ya se independizó), y si le bajó el aporte por no seguir la facultad. */
function vistaDelTrato({ economia, usuario }) {
  const familia = familiaVista(economia.familia?.tipo);
  const loSostiene = Object.keys(tratoDeLaFamilia(usuario)).length > 0;
  return { nombre: familia?.nombre ?? null, beneficio: loSostiene ? familia.beneficio : null, contra: loSostiene ? familia.contra : null, aporteRecortado: parteDelAportePorEstudio(usuario) < 1 };
}

/** La plata del usuario: saldo, lo de la semana y del año, deudas, lo que puede pedir prestado y lo que ya pidió para esta semana. */
export function vistaDeEconomia(partida, decisiones = {}) {
  const { economia } = partida;
  const pedido = decisiones.prestamo;
  return {
    saldo: pesosEnPantalla(economia.saldo), saldoNumero: Math.round(economia.saldo), enAjuste: Boolean(economia.enAjuste),
    deuda: pesosEnPantalla(deudaTotal(economia)), margenDeDeuda: pesosEnPantalla(margenDeDeuda(economia)),
    familia: { tipo: economia.familia?.tipo ?? null, ...vistaDelTrato(partida), ayudaDisponible: pesosEnPantalla(economia.familia?.ayudaDisponible ?? 0) },
    semana: { ingresos: lineas(economia.semana?.ingresos), gastos: lineas(economia.semana?.gastos) },
    anio: { ingresos: lineas(economia.anual?.ingresos), gastos: lineas(economia.anual?.gastos) },
    prestamos: economia.prestamos.map(vistaDeUnPrestamo),
    puedePedir: Object.keys(PRESTAMOS).map((origen) => ofertaDePrestamo(partida, origen)),
    prestamoPedido: pedido ? vistaDeUnPrestamo(armarPrestamo(pedido.origen, pedido.monto)) : null,
  };
}

/**
 * La evolución de la plata (v0.65.0): el saldo y lo que entró y salió en cada una de las últimas semanas (hasta 104, de la más vieja a la más nueva)
 * y, por año ya cerrado, el total por concepto. `semanas` pide cuántas de las últimas (todas por defecto). Los montos van como `{ valor, texto }`;
 * `real` es el saldo en pesos de 2026 (para comparar entre años con inflación). Las partidas de antes de la v0.65.0 arrancan sin historia semanal.
 */
export function vistaDeHistorialDeEconomia(partida, { semanas = null } = {}) {
  const { economia } = partida;
  const todas = economia.historial ?? [];
  const cuantas = semanas == null ? todas.length : Math.max(0, Math.min(todas.length, Math.round(Number(semanas) || 0)));
  const ultimas = todas.slice(todas.length - cuantas);
  const vista = (s) => ({
    anio: s.anio, semana: s.semana, saldo: monto(s.saldo), ingresos: monto(s.ingresos), gastos: monto(s.gastos), neto: monto(s.ingresos - s.gastos),
    real: monto(Math.round(s.saldo / s.indice)),
  });
  const neto = (s) => s.ingresos - s.gastos;
  const mejor = ultimas.reduce((m, s) => (!m || neto(s) > neto(m) ? s : m), null);
  const peor = ultimas.reduce((m, s) => (!m || neto(s) < neto(m) ? s : m), null);
  return {
    semanas: ultimas.map(vista),
    mejorSemana: mejor ? vista(mejor) : null,
    peorSemana: peor ? vista(peor) : null,
    anios: (economia.anios ?? []).map((a) => ({
      anio: a.anio, saldo: monto(a.saldo), ingresos: lineas(a.ingresos), gastos: lineas(a.gastos),
      totalIngresos: monto(Math.round(Object.values(a.ingresos).reduce((s, m) => s + m, 0))), totalGastos: monto(Math.round(Object.values(a.gastos).reduce((s, m) => s + m, 0))),
    })),
  };
}
