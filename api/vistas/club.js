// La vista del club propio (v0.50): lo que ve el dueño de un club. Sin club propio muestra si puede tener uno, qué le falta, qué
// academias se venden y cuánto cuesta fundar. Con club propio muestra la caja, los socios, el personal, las mesas, las redes y lo
// que se puede decidir esta semana. Solo lee: no cambia la partida. Cada decisión dice cómo se ejecuta (`via`) y qué restricciones tiene.

import { personaDelProfe } from '../../engine/carrera/aspecto.js';
import { CAJA, CAMISETAS, FUNDAR, REQUISITOS, INGRESOS, INVERSIONES, MEJORAS, OBRAS, ADMINISTRACION, GASTOS, PAGO_AL_VENDEDOR, SALIDA } from '../../data/club.js';
import { ZONAS_GEO } from '../../data/geografia.js';
import { precio } from '../../engine/economia/cuenta.js';
import { cuotaDeLaSemana, cuotasQueFaltan, deudaTotal } from '../../engine/economia/prestamos.js';
import { puedeTenerClub, costoDeFundar, precioDeVenta } from '../../engine/club/fundar.js';
import { clubesEnVenta, condicionAlComprar, condicionesDelVendedor, detalleDelValor, gananciaDelClub } from '../../engine/club/valor.js';
import { loQueFaltaParaPonerseAlDia } from '../../engine/club/pagoAlVendedor.js';
import { cuotaDeSocio, cuentaDelClub, gastosFijosDelClub, loQueFaltaJuntar, margenDelClub, parteDelSueldo, reservaDelClub, retirable, maximoDePrestamoDelClub } from '../../engine/club/caja.js';
import { sociosDelClub, cupoDeSocios } from '../../engine/club/lugar.js';
import { sociosQueSobranCon } from '../../engine/club/socios.js';
import {
  mejorasDelClub, mesasDeTorneoDelClub, topeDeMejoras, mantenimientoDelLocal, atractivoDelLocal, costoDeMesaNueva, costoDeSubirAMesaDeTorneo,
  costoDeMejora, recuperoDeMesa, recuperoDeMejora, motivoDeNoInstalar, condicionDeMesas, condicionDeMejora, costoDeRenovarMesas, costoDeRenovarMejora,
} from '../../engine/club/local.js';
import { esObraGrande, mejorasEnObra, obrasDelClub, rendimientoPorLasObras } from '../../engine/club/obras.js';
import { otraMesa } from '../../engine/club/otraMesa.js';
import { mesasQueSePuedenVender } from '../../engine/club/venta.js';
import { esDelCatalogo } from '../../engine/club/identidad.js';
import { indemnizacionDeProfe, maximoDeProfes, nivelesQueSePiden, sueldoDeProfe } from '../../engine/club/personal.js';
import { cuotaDelClubSolo, cuotaQueAceptan, chanceDeIrsePorLaCuota, comoEsLaCuota } from '../../engine/club/cuota.js';
import { cumplimientoDeLosContratos } from './redes.js';
import { REDES_DEL_CLUB } from '../../data/redes.js';
import { auspiciosDelClubSolo, famaDelClub, maximoDeAuspicios } from '../../engine/redes/club.js';
import { sueldoSemanal } from '../../engine/economia/semanaDelEntrenador.js';
import { nivelGeneral } from '../../engine/jugador.js';
import { clubVisto } from './clubes.js';
import { pesosEnPantalla, partirNombre } from './comun.js';
import { cantidad } from '../formato.js';
import { PATRONES } from '../../data/identidadDeClubes.js';
import { semanasDeCamisetas, visibilidadDeLasCamisetas } from '../../engine/club/camisetas.js';
import { chanceDeAuspiciante, cuentaDeCamisetas, chanceDeIrsePorLasCamisetas } from '../../engine/club/encargoDeCamisetas.js';
import { turnosDelClub } from '../../engine/club/turnos.js';
import { TURNOS } from '../../data/turnos.js';
import { lineas } from './economia.js';

// Cómo se ejecuta cada decisión desde la interfaz:
//   'decidir'      mensaje `decidir` con `decision: { club: {...} }`; se ejecuta al pasar la semana
//   'freno'        solo aparece como respuesta a un freno del motor
//   'accion'       mensaje `accion` con el `id` de la decisión (aparece en `estado.acciones`); se ejecuta en el momento
//   'faltaConectar' el motor lo tiene pero la API todavía no tiene un mensaje para pedirlo
const VIA = { decidir: 'decidir', accion: 'accion', freno: 'freno', falta: 'faltaConectar' };
const dinero = (monto) => ({ valor: Math.round(monto), texto: pesosEnPantalla(monto) });

/** Una academia en venta: cómo está, cuánto deja, de qué sale el precio y cuánto acepta el dueño en cuotas. */
function vistaDeUnaEnVenta(partida, c) {
  const { local, ganancia, total } = detalleDelValor(partida, c);
  const { maximo, alContado, cuotas, tasaAnual, primeraCuota } = condicionesDelVendedor(partida, c);
  return {
    ...clubVisto(partida, c.id), zona: ZONAS_GEO[c.zona]?.nombre ?? c.zona, nivel: Math.round(c.nivel), mesas: c.mesas, condicionDeMesas: Math.round(condicionAlComprar(c) * 100),
    socios: sociosDelClub(partida.mundo, c.id).length, profes: c.profes.length, cuota: cuotaDelClubSolo(c),
    dejaPorSemana: dinero(gananciaDelClub(partida, c)), auspiciosPorSemana: dinero(auspiciosDelClubSolo(partida.economia, c)),
    precio: dinero(total), precioDelLocal: dinero(local), precioDeLaGanancia: dinero(ganancia),
    enCuotas: { maximo: dinero(maximo), alContado: dinero(alContado), cuotas, tasaAnual, primeraCuota: dinero(primeraCuota) },
  };
}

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
    enVenta: etapaOk ? clubesEnVenta(mundo).map((c) => vistaDeUnaEnVenta(partida, c)) : [],
    fundar: {
      mesas: { minimo: FUNDAR.mesasMinimas, maximo: FUNDAR.mesasMaximas }, alumnosQueLoSiguen: FUNDAR.alumnosQueLoSiguen,
      zonas: Object.entries(ZONAS_GEO).map(([clave, z]) => ({
        clave, nombre: z.nombre,
        costoPorMesas: etapaOk ? Object.fromEntries(Array.from({ length: FUNDAR.mesasMaximas - FUNDAR.mesasMinimas + 1 }, (_, k) => { const m = FUNDAR.mesasMinimas + k; return [m, dinero(costoDeFundar(partida, clave, m))]; })) : {},
      })),
    },
    decisiones: [
      { clave: 'fundarClub', texto: 'Fundar un club', via: VIA.accion, pide: '{ nombre, zona, mesas, aporte, prestamo, identidad? }', restricciones: `Entre ${FUNDAR.mesasMinimas} y ${FUNDAR.mesasMaximas} mesas; aporte (plata propia) más préstamo del banco tienen que cubrir el costo; solo si puedeTener` },
      { clave: 'comprarClub', texto: 'Comprar una academia en venta', via: VIA.accion, pide: '{ clubId, aporte, prestamo, alVendedor }', restricciones: 'Solo las de `enVenta`; aporte, préstamo y lo que va en cuotas al dueño (hasta `enCuotas.maximo`) tienen que cubrir el precio, y lo que sobra queda en la caja; solo si puedeTener' },
    ],
  };
}

/** Lo que el club junta antes de pagar el sueldo entero: la reserva y lo que cuesta renovar el local. */
function vistaDeLaReserva(partida) {
  const falta = loQueFaltaJuntar(partida);
  const guardado = partida.club.sueldoGuardado ?? 0;
  return {
    semanas: dinero(reservaDelClub(partida)), falta: dinero(falta), completa: falta === 0, sueldoGuardado: dinero(guardado),
    texto: guardado > 0 ? `El club se guardó ${pesosEnPantalla(guardado)} de tu sueldo para armar la reserva y renovar el local` : falta > 0 ? 'Al club le falta juntar para la reserva y para renovar el local' : 'El club tiene su reserva completa',
  };
}

const TEXTO_DEL_SUELDO = { 1: 'Entero', 0.5: 'La mitad', 0: 'Nada: todo queda en el club' };

/** El sueldo del dueño (v0.127.0): lo que le toca por semana, qué parte eligió sacar y lo que cobró en la última. */
function vistaDelSueldo(partida) {
  const { economia, entrenador, club: propio } = partida;
  const completo = sueldoSemanal(economia, entrenador.rol, entrenador.prestigio);
  return {
    parte: parteDelSueldo(partida), completo: dinero(completo), ultimo: dinero(propio.caja.semana?.gastos?.sueldoDelDueño ?? 0),
    opciones: CAJA.partesDelSueldo.map((parte) => ({ parte, texto: TEXTO_DEL_SUELDO[parte], hasta: dinero(completo * parte) })),
    aclaracion: 'El club te paga hasta donde alcanza lo que ganó en la semana',
  };
}

/** Si conviene una mesa más (v0.127.0): cuánto cuesta, cuánto deja llena y en cuánto se paga. */
function vistaDeOtraMesa(partida) {
  const { lleno, entra, costo, deja, semanas, conviene } = otraMesa(partida);
  const texto = !entra ? 'El local no da para más mesas'
    : deja <= 0 ? 'Con esta cuota, otra mesa no deja plata'
      : !lleno ? 'Todavía te quedan lugares: otra mesa rinde recién con el club lleno'
        : conviene ? `El club está lleno: otra mesa se paga en ${cantidad(semanas, 'semana')}` : 'El club está lleno, pero primero tiene que cubrir lo que gasta';
  return { lleno, conviene, costo: dinero(costo), dejaPorSemana: dinero(deja), seRecuperaEnSemanas: semanas, texto };
}

const TEXTO_DE_LA_CUOTA = { barata: 'Tus socios pagarían más', justa: 'Tus socios la ven justa', cara: 'A tus socios les parece cara: se van y entran menos' };

/** La cuota: cuánto sale, cuánto aceptan los socios y cuántos se irían por año con cada una (dos libros de pases). */
function vistaDeLaCuota(partida, club, cantidadDeSocios) {
  const { economia, club: propio } = partida;
  const aceptan = cuotaQueAceptan(partida);
  const seIrian = (factor) => Math.round(cantidadDeSocios * (1 - (1 - chanceDeIrsePorLaCuota(partida, factor)) ** 2));
  const pasos = Array.from({ length: Math.round((INGRESOS.cuotaMaxima - INGRESOS.cuotaMinima) * 10) + 1 }, (_, i) => Math.round((INGRESOS.cuotaMinima + i / 10) * 10) / 10);
  const como = comoEsLaCuota(partida);
  return {
    factor: propio.cuotaFactor, minimo: INGRESOS.cuotaMinima, maximo: INGRESOS.cuotaMaxima, porSocio: dinero(cuotaDeSocio(economia, club, propio.cuotaFactor)), estandar: dinero(cuotaDeSocio(economia, club, 1)),
    aceptan: { factor: Math.round(aceptan * 100) / 100, porSocio: dinero(cuotaDeSocio(economia, club, aceptan)) }, como, texto: TEXTO_DE_LA_CUOTA[como], seIrianPorAnio: seIrian(propio.cuotaFactor),
    opciones: pasos.map((factor) => ({ factor, porSocio: dinero(cuotaDeSocio(economia, club, factor)), seIrianPorAnio: seIrian(factor) })),
  };
}

/** Una deuda del club: con el banco o con el dueño anterior, que además cuenta las cuotas atrasadas. */
function vistaDeUnaDeuda(p) {
  const { capital, interes } = cuotaDeLaSemana(p);
  return { origen: p.origen, restante: dinero(p.restante), cuota: dinero(capital + interes), faltan: cuotasQueFaltan(p), ...(p.origen === 'vendedor' ? { atrasadas: p.atrasadas, loPierdeCon: PAGO_AL_VENDEDOR.seLoQuedaCon } : {}) };
}

/** El club del usuario. */
function vistaConClub(partida, decisiones) {
  const { mundo, economia, entrenador, club: propio } = partida;
  const club = mundo.clubes.find((c) => c.id === propio.clubId);
  const socios = sociosDelClub(mundo, club.id);
  const gastos = gastosFijosDelClub(partida);
  const deuda = deudaTotal(propio.caja);
  const caja = propio.caja;
  const cuenta = cuentaDelClub(partida);
  const contratados = club.profes.filter((p) => !p.usuario);
  const puestas = decisiones?.club ?? null;
  const cumplimiento = cumplimientoDeLosContratos(partida, propio.redes, {
    puestas: Math.min(puestas?.publicar ?? 0, REDES_DEL_CLUB.visibilidad.maximoPorSemana), delCm: (puestas?.communityManager ?? propio.redes.communityManager) ? REDES_DEL_CLUB.communityManager.publicacionesPorSemana : 0,
  });
  return {
    tiene: true, id: club.id, nombre: propio.nombre, identidad: club.identidad ?? null, puedeCambiarLaIdentidad: !esDelCatalogo(club.id), origen: propio.origen, desde: propio.desde, zona: ZONAS_GEO[club.zona]?.nombre ?? club.zona,
    nivel: Math.round(club.nivel), mesas: club.mesas, cupoDeSocios: cupoDeSocios(club), reputacion: Math.round(club.reputacion ?? 0),
    liga: propio.inscripciones.liga, copa: propio.inscripciones.copa,
    costoDeInscripcionPorAnio: { liga: dinero(precio(economia, GASTOS.inscripcionLiga)), copa: dinero(precio(economia, GASTOS.inscripcionCopa)) },
    camisetas: vistaDeLasCamisetas(partida, club),
    caja: {
      saldo: dinero(caja.saldo), deuda: dinero(deuda), margenDeDeuda: dinero(margenDelClub(partida)), enApuros: Boolean(caja.enApuros), gastosFijosPorSemana: dinero(gastos),
      retirable: dinero(retirable(partida)), reserva: vistaDeLaReserva(partida), sueldo: vistaDelSueldo(partida), maximoDePrestamo: dinero(maximoDePrestamoDelClub(partida, deuda)),
      prestamos: caja.prestamos.map((p) => vistaDeUnaDeuda(p)),
      paraPonerseAlDia: dinero(loQueFaltaParaPonerseAlDia(caja)),
      semana: { ingresos: lineas(caja.semana?.ingresos), gastos: lineas(caja.semana?.gastos) }, anio: { ingresos: lineas(caja.anual?.ingresos), gastos: lineas(caja.anual?.gastos) },
      aportes: dinero(propio.aportes), retiros: dinero(propio.retiros),
    },
    cuota: vistaDeLaCuota(partida, club, socios.length),
    socios: {
      cantidad: socios.length, lesionados: socios.filter((j) => j.estado.lesion).length,
      lista: socios.map((j) => ({ id: j.id, ...partirNombre(j.nombre), edad: j.edad, nivel: Math.round(nivelGeneral(j)), esAlumno: j.profeId === entrenador.profeId, lesionado: Boolean(j.estado.lesion) }))
        .sort((a, b) => b.nivel - a.nivel),
    },
    personal: {
      profes: club.profes.map((p) => ({ id: p.id, nombre: p.nombre, nivel: Math.round(p.nivel), esVos: Boolean(p.usuario), sueldo: p.usuario ? null : dinero(sueldoDeProfe(partida, p)), sePaga: p.usuario ? null : cuenta.sePagan.has(p.id),
        costoDeDespido: p.usuario ? null : dinero(indemnizacionDeProfe(partida, p)), ...(p.usuario ? { edad: null, sexo: null, aspecto: null } : personaDelProfe(p, partida.semilla)) })),
      paraContratar: nivelesQueSePiden(partida).map(({ nivel, sueldo }) => ({ nivel, sueldoAproximado: dinero(sueldo) })),
      cuenta: { entraPorSemana: dinero(cuenta.ingreso), gastosPorSemana: dinero(cuenta.gastos), sobra: dinero(cuenta.sobra), alcanza: cuenta.alcanza, semanasQueAguanta: cuenta.alcanza ? null : Math.max(0, Math.floor(caja.saldo / -cuenta.sobra)) },
      maximoDeProfes: maximoDeProfes(club), contratados: contratados.length,
      administrador: Boolean(propio.administrador), kinesiologo: Boolean(propio.kinesiologo), communityManager: Boolean(propio.redes.communityManager),
      sueldos: { administrador: dinero(precio(economia, GASTOS.sueldoDelAdministrador)), kinesiologo: dinero(precio(economia, GASTOS.sueldoDelKinesiologo)), communityManager: dinero(precio(economia, GASTOS.sueldoDelCommunityManager)) },
    },
    local: vistaDelLocal(partida, club),
    turnos: { turnos: turnosDelClub(club), eligidosPorElDueno: Boolean(club.turnos), minimo: TURNOS.minimo, maximo: TURNOS.maximo },
    redes: {
      visibilidad: Math.round(propio.redes.visibilidad), fama: Math.round(famaDelClub(partida)), maximoDeAuspicios: maximoDeAuspicios(partida),
      auspicios: propio.redes.contratos.map((c) => ({ id: c.id, marca: c.marca, pagoSemanal: dinero(precio(partida.economia, c.pagoSemanal)), publicacionesPedidas: c.publicaciones, semanasRestantes: c.semanasRestantes, cumplimiento: cumplimiento[c.id] })),
      ofertas: propio.redes.ofertas.map((o) => ({ id: o.id, marca: o.marca, pagoSemanal: dinero(precio(partida.economia, o.pagoSemanal)), semanas: o.semanas })),
    },
    salir: { precioDeVenta: dinero(precioDeVenta(partida)), porcentajeDelValor: SALIDA.porcentajeDelValorAlVender },
    gestionGastaAcciones: !propio.administrador, accionesDeGestionPorSemana: ADMINISTRACION.accionesPorSemana,
    decisionesPuestas: puestas,
    decisiones: [
      { clave: 'cambiarIdentidad', texto: 'Cambiar el diseño de la camiseta', via: VIA.accion, pide: '{ identidad }', restricciones: 'Solo un club que no es del catálogo (`puedeCambiarLaIdentidad`); gratis y en el momento; solo cambia `camiseta.patron`: el escudo y los colores van como los tiene el club; las piezas están en `arte.identidadDeClubes`' },
      { clave: 'cuotaFactor', texto: 'Cambiar la cuota', via: VIA.decidir, pide: 'número', restricciones: `Entre ${INGRESOS.cuotaMinima} y ${INGRESOS.cuotaMaxima} de la cuota estándar; una acción de gestión; si pasa de \`cuota.aceptan\` se van socios en cada libro de pases y entran menos` },
      { clave: 'contratar', texto: 'Contratar profes', via: VIA.decidir, pide: '[nivel, ...]', restricciones: `Hasta ${maximoDeProfes(club)} profes contratados (uno cada tres mesas, más uno); una acción por profe; cobran sueldo semanal` },
      { clave: 'despedir', texto: 'Despedir profes', via: VIA.decidir, pide: '[idDelProfe, ...]', restricciones: 'Nunca al dueño ni dejando al club sin profes; cuesta 4 semanas de sueldo; una acción por profe; se hace antes que `contratar`, así en la misma semana se cambia uno' },
      { clave: 'mesas', texto: 'Sumar mesas', via: VIA.decidir, pide: 'cantidad', restricciones: `Hasta ${INVERSIONES.ampliarLocal.maximoDeMesas} mesas; sale de la caja del club (con \`financiar\`, el banco presta lo que falta); sube el alquiler; una acción` },
      { clave: 'mesasDeTorneo', texto: 'Pasar mesas comunes a mesas de torneo', via: VIA.decidir, pide: 'cantidad', restricciones: 'Solo mesas comunes; suman atractivo y mantenimiento; sale de la caja (o `financiar`); una acción' },
      { clave: 'mejorar', texto: 'Instalar mejoras del local', via: VIA.decidir, pide: '[idDeLaMejora, ...]', restricciones: 'Ids de `local.catalogo` con `puedeInstalar`; una mejora cada dos mesas; se paga al empezar (caja o `financiar`) y tarda sus `semanas`; una sola obra grande a la vez; una acción por mejora' },
      { clave: 'renovarMesas', texto: 'Renovar las mesas del local', via: VIA.decidir, pide: 'true', restricciones: 'Cuesta `local.costoDeRenovarMesas` (por lo gastado) y deja las mesas al 100 %; con `financiar`, el banco presta lo que falta; gasta una acción de gestión' },
      { clave: 'renovarMejoras', texto: 'Renovar mejoras del local', via: VIA.decidir, pide: '[idDeLaMejora, ...]', restricciones: 'Ids de `local.mejoras`; cuesta su `costoDeRenovar` y la deja al 100 %; gasta una acción de gestión cada una' },
      { clave: 'turnos', texto: 'Elegir los turnos de entrenamiento del club', via: VIA.decidir, pide: '[{ dia, franja }, ...]', restricciones: `Entre ${TURNOS.minimo} y ${TURNOS.maximo} turnos sin repetir; son los que usa el jugador del usuario cuando entrena en este club (v0.75). Sin elegir, salen del id del club. Cambiarlos no cuesta nada` },
      { clave: 'venderMesas', texto: 'Vender mesas', via: VIA.decidir, pide: 'cantidad', restricciones: 'Hasta `local.venta.mesasQueSePuedenVender` (mínimo 2 y las que piden las mejoras); recupera una parte de lo que costó; los socios que sobran del cupo se van (`local.venta.sociosQueSeIrian`); una acción' },
      { clave: 'venderMejoras', texto: 'Vender mejoras del local', via: VIA.decidir, pide: '[idDeLaMejora, ...]', restricciones: 'Ids de `local.mejoras`; recupera una parte de lo que costó; una acción por mejora' },
      { clave: 'financiar', texto: 'Financiar las inversiones de la semana con el banco', via: VIA.decidir, pide: 'true', restricciones: 'El banco presta lo que falta en la caja (hasta `caja.maximoDePrestamo`, nunca con la caja en rojo); se devuelve en 104 semanas' },
      { clave: 'administrador', texto: 'Contratar o despedir al administrador', via: VIA.decidir, pide: 'true | false', restricciones: 'Con administrador la gestión no gasta acciones; cobra sueldo' },
      { clave: 'kinesiologo', texto: 'Contratar o despedir al kinesiólogo', via: VIA.decidir, pide: 'true | false', restricciones: 'Una sesión gratis por semana a cada socio lesionado o volviendo; cobra sueldo' },
      { clave: 'communityManager', texto: 'Contratar o despedir al community manager', via: VIA.decidir, pide: 'true | false', restricciones: 'Publica por el club y sube la visibilidad; cobra sueldo; se va si la caja queda en rojo' },
      { clave: 'publicar', texto: 'Publicar por el club', via: VIA.decidir, pide: 'cuántas veces', restricciones: 'Una acción por publicación' },
      { clave: 'inscripciones', texto: 'Inscribir al club en la Liga y la Copa', via: VIA.decidir, pide: '{ liga?: boolean, copa?: boolean }', restricciones: 'Se paga por año' },
      { clave: 'camisetas', texto: 'Encargar las camisetas', via: VIA.decidir, pide: '{ marca, parteDelClub: 1 | 0.5 | 0, auspiciante?: true, patron? }', restricciones: 'Una por socio; `marca` y repartos en `camisetas`; la parte del club sale de la caja aunque no aparezca auspiciante; una acción de gestión; los colores no cambian y `patron` vale solo en un club que no es del catálogo' },
      { clave: 'parteDelSueldo', texto: 'Elegir cuánto de tu sueldo sacás', via: VIA.decidir, pide: '1 | 0.5 | 0', restricciones: 'Una de `caja.sueldo.opciones`; vale desde esta semana y hasta que la cambies; lo que no sacás queda en la caja; no gasta acciones' },
      { clave: 'aportar', texto: 'Poner plata propia en la caja', via: VIA.decidir, pide: 'monto', restricciones: 'Hasta lo que tiene en su saldo; no gasta acciones' },
      { clave: 'retirar', texto: 'Retirar ganancias', via: VIA.decidir, pide: 'monto | "todo"', restricciones: 'No deja a la caja por debajo de la reserva (campo `retirable`); no gasta acciones' },
      { clave: 'prestamo', texto: 'Pedir un préstamo del banco para el club', via: VIA.decidir, pide: 'monto', restricciones: 'Hasta `caja.maximoDePrestamo`; se devuelve en 104 semanas' },
      { clave: 'salir', texto: 'Vender o cerrar el club', via: VIA.decidir, pide: '"vender" | "cerrar"', restricciones: 'Vender cobra el valor menos el descuento; cerrar reparte los socios y deja al dueño sin club. Traspasar a un alumno formado solo se ofrece en el freno de retiro' },
      { clave: 'ofertasDeAuspicio', texto: 'Aceptar o rechazar auspicios', via: VIA.freno, pide: 'freno `ofertaAuspicio`', restricciones: 'Hasta `redes.maximoDeAuspicios` a la vez' },
    ],
  };
}

/** Las camisetas: cómo están hoy y lo que saldría encargar cada marca, sin contar el auspiciante. */
function vistaDeLasCamisetas(partida, club) {
  const puestas = partida.club.camisetas;
  const semanas = semanasDeCamisetas(partida);
  return {
    marca: puestas?.marca ?? null, nombre: puestas?.marca ? CAMISETAS.marcas[puestas.marca].nombre : null, auspiciante: puestas?.auspiciante ?? null,
    semanasRestantes: semanas, vencidas: semanas === 0, visibilidad: visibilidadDeLasCamisetas(partida),
    opciones: Object.entries(CAMISETAS.marcas).map(([clave, m]) => ({
      clave, texto: m.nombre, anios: m.anios, visibilidad: m.visibilidad, unidad: dinero(cuentaDeCamisetas(partida, clave).unidad), total: dinero(cuentaDeCamisetas(partida, clave).total),
      repartos: CAMISETAS.repartos.map(({ parteDelClub, texto }) => {
        const { delClub, porJugador } = cuentaDeCamisetas(partida, clave, parteDelClub);
        return { parteDelClub, texto, delClub: dinero(delClub), porJugador: dinero(porJugador), alcanza: delClub <= Math.max(0, partida.club.caja.saldo), seVan: Math.round(chanceDeIrsePorLasCamisetas(partida, porJugador) * 100) };
      }),
    })),
    cantidad: cuentaDeCamisetas(partida, 'barrio').cantidad,
    auspicio: { chance: Math.round(chanceDeAuspiciante(partida) * 100), cubre: CAMISETAS.auspiciante.cubre.map((x) => Math.round(x * 100)) },
    patron: club.identidad?.camiseta.patron ?? null, patrones: esDelCatalogo(club.id) ? [] : Object.keys(PATRONES),
  };
}

/** El local del club propio: mesas, mejoras puestas, el catálogo con lo que se puede instalar, y lo que se puede vender. */
function vistaDelLocal(partida, club) {
  const { economia } = partida;
  const puestas = mejorasDelClub(club);
  const tope = topeDeMejoras(club);
  // Lo que hace cada mejora: calidad = % más que rinden las sesiones de club por categoría (técnico, físico, mental), videos = % más que rinden
  // los análisis de video y kinesiología = % más de progreso de las sesiones del kinesiólogo y semanas de protección de más.
  const porcentaje = (x) => Math.round(x * 100);
  const efectos = (m) => ({
    atractivo: m.efectos.atractivo ?? 0,
    ingresoPorSocio: m.efectos.ingresoPorSocio ? dinero(precio(economia, m.efectos.ingresoPorSocio)) : null,
    calidad: m.efectos.calidad ? Object.fromEntries(Object.entries(m.efectos.calidad).map(([categoria, x]) => [categoria, porcentaje(x)])) : null,
    videos: m.efectos.videos ? porcentaje(m.efectos.videos) : null,
    kinesiologia: m.efectos.kinesiologia ? { progreso: porcentaje(m.efectos.kinesiologia.progreso ?? 0), proteccion: m.efectos.kinesiologia.proteccion ?? 0 } : null,
  });
  const deTorneo = mesasDeTorneoDelClub(club);
  const vendibles = mesasQueSePuedenVender(club);
  return {
    mesas: club.mesas, mesasDeTorneo: deTorneo, mesasComunes: club.mesas - deTorneo, maximoDeMesas: INVERSIONES.ampliarLocal.maximoDeMesas,
    costoPorMesa: dinero(costoDeMesaNueva(economia)), otraMesa: vistaDeOtraMesa(partida), costoDeSubirATorneo: dinero(costoDeSubirAMesaDeTorneo(economia)),
    atractivo: Math.round(atractivoDelLocal(club) * 10) / 10, mantenimientoPorSemana: dinero(precio(economia, mantenimientoDelLocal(club))),
    topeDeMejoras: tope,
    // La condición (v0.73) es un porcentaje de 0 a 100: los efectos y el atractivo valen en esa proporción; renovar cuesta por lo gastado.
    condicionDeMesas: porcentaje(condicionDeMesas(club)), costoDeRenovarMesas: dinero(costoDeRenovarMesas(economia, club)),
    mejoras: puestas.map((id) => ({
      id, nombre: MEJORAS[id].nombre, efectos: efectos(MEJORAS[id]), mantenimiento: dinero(precio(economia, MEJORAS[id].mantenimiento)),
      condicion: porcentaje(condicionDeMejora(club, id)), costoDeRenovar: dinero(costoDeRenovarMejora(economia, club, id)),
      recupero: dinero(recuperoDeMejora(economia, id, { condicion: condicionDeMejora(club, id) })),
    })),
    catalogo: Object.entries(MEJORAS).map(([id, m]) => {
      const motivo = motivoDeNoInstalar(club, id);
      return {
        id, nombre: m.nombre, costo: dinero(costoDeMejora(economia, id)), mantenimiento: dinero(precio(economia, m.mantenimiento)), mesasMinimas: m.mesasMinimas,
        efectos: efectos(m), semanas: m.semanas, obraGrande: esObraGrande(m.semanas), instalada: puestas.includes(id), enObra: mejorasEnObra(club).includes(id), puedeInstalar: !motivo, motivoDeNo: motivo,
      };
    }),
    // Lo que está en obra (v0.176.0): se pagó al empezar y sirve recién al terminar.
    obras: obrasDelClub(club).map((o) => ({
      clave: o.que === 'centro' ? 'centroDeAltoRendimiento' : o.id, nombre: o.que === 'centro' ? 'Centro de alto rendimiento' : MEJORAS[o.id].nombre,
      semanas: o.semanas, quedan: o.quedan, obraGrande: esObraGrande(o.semanas), texto: `${cantidad(o.quedan, 'semana')} de obra`,
    })),
    avisoDeObra: rendimientoPorLasObras(club) < 1 ? `Con el piso en obra, los entrenamientos rinden un ${Math.round((1 - OBRAS.rendimientoConElPisoEnObra) * 100)} % menos` : null,
    obraGrandeDesde: OBRAS.grandeDesde,
    venta: {
      mesasQueSePuedenVender: vendibles,
      recuperoPorMesaComun: dinero(recuperoDeMesa(economia, { condicion: condicionDeMesas(club) })), recuperoPorMesaDeTorneo: dinero(recuperoDeMesa(economia, { deTorneo: true, condicion: condicionDeMesas(club) })),
      sociosQueSeIrian: Array.from({ length: vendibles }, (_, i) => sociosQueSobranCon(partida, club.mesas - i - 1)), // de a 1, 2, 3... mesas vendidas
    },
  };
}

export function vistaDelClub(partida, decisiones = {}) {
  return partida.club ? vistaConClub(partida, decisiones) : vistaSinClub(partida);
}
