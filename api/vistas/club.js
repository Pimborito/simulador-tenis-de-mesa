// La vista del club propio (v0.50): lo que ve el dueño de un club. Sin club propio muestra si puede tener uno, qué le falta, qué
// academias se venden y cuánto cuesta fundar. Con club propio muestra la caja, los socios, el personal, las mesas, las redes y lo
// que se puede decidir esta semana. Solo lee: no cambia la partida. Cada decisión dice cómo se ejecuta (`via`) y qué restricciones tiene.

import { FUNDAR, REQUISITOS, INGRESOS, INVERSIONES, ADMINISTRACION, GASTOS, SALIDA } from '../../data/club.js';
import { ZONAS_GEO } from '../../data/geografia.js';
import { precio } from '../../engine/economia/cuenta.js';
import { deudaTotal } from '../../engine/economia/prestamos.js';
import { puedeTenerClub, clubesEnVenta, valorDelClub, costoDeFundar, precioDeVenta } from '../../engine/club/fundar.js';
import { cuotaDeSocio, gastosFijosDelClub, margenDelClub, retirable, maximoDePrestamoDelClub } from '../../engine/club/caja.js';
import { sociosDelClub, cupoDeSocios } from '../../engine/club/socios.js';
import { maximoDeProfes, sueldoDeProfe } from '../../engine/club/personal.js';
import { famaDelClub, maximoDeAuspicios } from '../../engine/redes/club.js';
import { nivelGeneral } from '../../engine/jugador.js';
import { pesosEnPantalla, partirNombre } from './comun.js';
import { lineas } from './jugador.js';

// Cómo se ejecuta cada decisión desde la interfaz:
//   'decidir'      mensaje `decidir` con `decision: { club: {...} }`; se ejecuta al pasar la semana
//   'freno'        solo aparece como respuesta a un freno del motor
//   'accion'       mensaje `accion` con el `id` de la decisión (aparece en `estado.acciones`); se ejecuta en el momento
//   'faltaConectar' el motor lo tiene pero la API todavía no tiene un mensaje para pedirlo
const VIA = { decidir: 'decidir', accion: 'accion', freno: 'freno', falta: 'faltaConectar' };
const dinero = (monto) => ({ valor: Math.round(monto), texto: pesosEnPantalla(monto) });

/** Sin club propio: si puede tener uno y qué le falta, las academias en venta y el costo de fundar. */
function vistaSinClub(partida) {
  const { entrenador, economia, mundo } = partida;
  const puede = puedeTenerClub(partida);
  const requisitos = [
    { clave: 'rol', texto: 'Ser entrenador principal', cumple: entrenador?.rol === REQUISITOS.rol, actual: entrenador?.rol ?? null, pide: REQUISITOS.rol },
    { clave: 'semanasEnElRol', texto: 'Tiempo como principal', cumple: (entrenador?.semanasEnElRol ?? 0) >= REQUISITOS.semanasEnElRol, actual: entrenador?.semanasEnElRol ?? 0, pide: REQUISITOS.semanasEnElRol, unidad: 'semanas' },
    { clave: 'prestigio', texto: 'Prestigio', cumple: (entrenador?.prestigio ?? 0) >= REQUISITOS.prestigioMinimo, actual: Math.round((entrenador?.prestigio ?? 0) * 10) / 10, pide: REQUISITOS.prestigioMinimo },
    { clave: 'curso', texto: 'Curso de entrenador de nivel 1', cumple: (entrenador?.formacion?.nivel ?? 0) >= REQUISITOS.cursoNivelMinimo, actual: entrenador?.formacion?.nivel ?? 0, pide: REQUISITOS.cursoNivelMinimo },
  ];
  const etapaOk = partida.etapa === 'entrenador';
  return {
    tiene: false, puedeTener: puede.ok, motivoDeNo: puede.ok ? null : puede.motivo, requisitos: etapaOk ? requisitos : [],
    saldo: dinero(economia.saldo), maximoDePrestamo: dinero(etapaOk ? maximoDePrestamoDelClub(partida, 0) : 0),
    enVenta: etapaOk ? clubesEnVenta(mundo).map((c) => ({
      id: c.id, nombre: c.nombre, zona: ZONAS_GEO[c.zona]?.nombre ?? c.zona, nivel: Math.round(c.nivel), mesas: c.mesas,
      socios: sociosDelClub(mundo, c.id).length, profes: c.profes.length, precio: dinero(valorDelClub(partida, c)),
    })) : [],
    fundar: {
      mesas: { minimo: FUNDAR.mesasMinimas, maximo: FUNDAR.mesasMaximas }, alumnosQueLoSiguen: FUNDAR.alumnosQueLoSiguen,
      zonas: Object.entries(ZONAS_GEO).map(([clave, z]) => ({
        clave, nombre: z.nombre,
        costoPorMesas: etapaOk ? Object.fromEntries(Array.from({ length: FUNDAR.mesasMaximas - FUNDAR.mesasMinimas + 1 }, (_, k) => { const m = FUNDAR.mesasMinimas + k; return [m, dinero(costoDeFundar(partida, clave, m))]; })) : {},
      })),
    },
    decisiones: [
      { clave: 'fundarClub', texto: 'Fundar un club', via: VIA.accion, pide: '{ nombre, zona, mesas, aporte, prestamo }', restricciones: `Entre ${FUNDAR.mesasMinimas} y ${FUNDAR.mesasMaximas} mesas; aporte (plata propia) más préstamo del banco tienen que cubrir el costo; solo si puedeTener` },
      { clave: 'comprarClub', texto: 'Comprar una academia en venta', via: VIA.accion, pide: '{ clubId, aporte, prestamo }', restricciones: 'Solo las de `enVenta`; aporte más préstamo tienen que cubrir el precio; solo si puedeTener' },
    ],
  };
}

/** El club del usuario. */
function vistaConClub(partida, decisiones) {
  const { mundo, economia, entrenador, club: propio } = partida;
  const club = mundo.clubes.find((c) => c.id === propio.clubId);
  const socios = sociosDelClub(mundo, club.id);
  const gastos = gastosFijosDelClub(partida);
  const deuda = deudaTotal(propio.caja);
  const caja = propio.caja;
  const cuotaEstandar = cuotaDeSocio(economia, club, 1);
  const costoMesa = precio(economia, INVERSIONES.mesaNueva + INVERSIONES.ampliarLocal.porMesa);
  const contratados = club.profes.filter((p) => !p.usuario);
  const mejoras = club.mejoras ?? 0;
  const puestas = decisiones?.club ?? null;
  return {
    tiene: true, id: club.id, nombre: propio.nombre, origen: propio.origen, desde: propio.desde, zona: ZONAS_GEO[club.zona]?.nombre ?? club.zona,
    nivel: Math.round(club.nivel), mesas: club.mesas, cupoDeSocios: cupoDeSocios(club), reputacion: Math.round(club.reputacion ?? 0), mejoras,
    liga: propio.inscripciones.liga, copa: propio.inscripciones.copa,
    caja: {
      saldo: dinero(caja.saldo), deuda: dinero(deuda), margenDeDeuda: dinero(margenDelClub(partida)), enApuros: Boolean(caja.enApuros), gastosFijosPorSemana: dinero(gastos),
      retirable: dinero(retirable(partida)), maximoDePrestamo: dinero(maximoDePrestamoDelClub(partida, deuda)),
      prestamos: caja.prestamos.map((p) => ({ origen: p.origen, restante: dinero(p.restante) })),
      semana: { ingresos: lineas(caja.semana?.ingresos), gastos: lineas(caja.semana?.gastos) }, anio: { ingresos: lineas(caja.anual?.ingresos), gastos: lineas(caja.anual?.gastos) },
      aportes: dinero(propio.aportes), retiros: dinero(propio.retiros),
    },
    cuota: { factor: propio.cuotaFactor, minimo: INGRESOS.cuotaMinima, maximo: INGRESOS.cuotaMaxima, porSocio: dinero(cuotaDeSocio(economia, club, propio.cuotaFactor)), estandar: dinero(cuotaEstandar) },
    socios: {
      cantidad: socios.length, lesionados: socios.filter((j) => j.estado.lesion).length,
      lista: socios.map((j) => ({ id: j.id, ...partirNombre(j.nombre), edad: j.edad, nivel: Math.round(nivelGeneral(j)), esAlumno: j.profeId === entrenador.profeId, lesionado: Boolean(j.estado.lesion) }))
        .sort((a, b) => b.nivel - a.nivel),
    },
    personal: {
      profes: club.profes.map((p) => ({ id: p.id, nombre: p.nombre, nivel: Math.round(p.nivel), esVos: Boolean(p.usuario), sueldo: p.usuario ? null : dinero(sueldoDeProfe(partida, p)) })),
      maximoDeProfes: maximoDeProfes(club), contratados: contratados.length,
      administrador: Boolean(propio.administrador), kinesiologo: Boolean(propio.kinesiologo), communityManager: Boolean(propio.redes.communityManager),
      sueldos: { administrador: dinero(precio(economia, GASTOS.sueldoDelAdministrador)), kinesiologo: dinero(precio(economia, GASTOS.sueldoDelKinesiologo)), communityManager: dinero(precio(economia, GASTOS.sueldoDelCommunityManager)) },
    },
    local: {
      mesas: club.mesas, maximoDeMesas: INVERSIONES.ampliarLocal.maximoDeMesas, costoPorMesa: dinero(costoMesa),
      mejoras, maximoDeMejoras: 3, costoDeMejora: dinero(precio(economia, INVERSIONES.mejorarElLocal.costo)),
    },
    redes: {
      visibilidad: Math.round(propio.redes.visibilidad), fama: Math.round(famaDelClub(partida)), maximoDeAuspicios: maximoDeAuspicios(partida),
      auspicios: propio.redes.contratos.map((c) => ({ id: c.id, marca: c.marca, pagoSemanal: dinero(c.pagoSemanal) })),
      ofertas: propio.redes.ofertas.map((o) => ({ id: o.id, marca: o.marca, pagoSemanal: dinero(o.pagoSemanal), semanas: o.semanas })),
    },
    salir: { precioDeVenta: dinero(precioDeVenta(partida)), porcentajeDelValor: SALIDA.porcentajeDelValorAlVender },
    gestionGastaAcciones: !propio.administrador, accionesDeGestionPorSemana: ADMINISTRACION.accionesPorSemana,
    decisionesPuestas: puestas,
    decisiones: [
      { clave: 'cuotaFactor', texto: 'Cambiar la cuota', via: VIA.decidir, pide: 'número', restricciones: `Entre ${INGRESOS.cuotaMinima} y ${INGRESOS.cuotaMaxima} de la cuota estándar; una acción de gestión; con cuota alta algunos socios se van en el libro de pases` },
      { clave: 'contratar', texto: 'Contratar profes', via: VIA.decidir, pide: '[nivel, ...]', restricciones: `Hasta ${maximoDeProfes(club)} profes contratados (uno cada tres mesas, más uno); una acción por profe; cobran sueldo semanal` },
      { clave: 'despedir', texto: 'Despedir profes', via: VIA.decidir, pide: '[idDelProfe, ...]', restricciones: 'Nunca al dueño ni dejando al club sin profes; cuesta 4 semanas de sueldo; una acción por profe' },
      { clave: 'mesas', texto: 'Sumar mesas', via: VIA.decidir, pide: 'cantidad', restricciones: `Hasta ${INVERSIONES.ampliarLocal.maximoDeMesas} mesas; sale de la caja del club (no se invierte a deuda); sube el alquiler; una acción` },
      { clave: 'mejorarLocal', texto: 'Mejorar el local', via: VIA.decidir, pide: 'true', restricciones: 'Hasta 3 mejoras; sale de la caja del club; una acción' },
      { clave: 'administrador', texto: 'Contratar o despedir al administrador', via: VIA.decidir, pide: 'true | false', restricciones: 'Con administrador la gestión no gasta acciones; cobra sueldo' },
      { clave: 'kinesiologo', texto: 'Contratar o despedir al kinesiólogo', via: VIA.decidir, pide: 'true | false', restricciones: 'Una sesión gratis por semana a cada socio lesionado o volviendo; cobra sueldo' },
      { clave: 'communityManager', texto: 'Contratar o despedir al community manager', via: VIA.decidir, pide: 'true | false', restricciones: 'Publica por el club y sube la visibilidad; cobra sueldo; se va si la caja queda en rojo' },
      { clave: 'publicar', texto: 'Publicar por el club', via: VIA.decidir, pide: 'cuántas veces', restricciones: 'Una acción por publicación' },
      { clave: 'inscripciones', texto: 'Inscribir al club en la Liga y la Copa', via: VIA.decidir, pide: '{ liga?: boolean, copa?: boolean }', restricciones: 'Se paga por año' },
      { clave: 'aportar', texto: 'Poner plata propia en la caja', via: VIA.decidir, pide: 'monto', restricciones: 'Hasta lo que tiene en su saldo; no gasta acciones' },
      { clave: 'retirar', texto: 'Retirar ganancias', via: VIA.decidir, pide: 'monto | "todo"', restricciones: 'No deja a la caja por debajo de la reserva (campo `retirable`); no gasta acciones' },
      { clave: 'prestamo', texto: 'Pedir un préstamo del banco para el club', via: VIA.decidir, pide: 'monto', restricciones: 'Hasta `caja.maximoDePrestamo`; se devuelve en 104 semanas' },
      { clave: 'salir', texto: 'Vender o cerrar el club', via: VIA.decidir, pide: '"vender" | "cerrar"', restricciones: 'Vender cobra el valor menos el descuento; cerrar reparte los socios y deja al dueño sin club. Traspasar a un alumno formado solo se ofrece en el freno de retiro' },
      { clave: 'ofertasDeAuspicio', texto: 'Aceptar o rechazar auspicios', via: VIA.freno, pide: 'freno `ofertaAuspicio`', restricciones: 'Hasta `redes.maximoDeAuspicios` a la vez' },
    ],
  };
}

export function vistaDelClub(partida, decisiones = {}) {
  return partida.club ? vistaConClub(partida, decisiones) : vistaSinClub(partida);
}
