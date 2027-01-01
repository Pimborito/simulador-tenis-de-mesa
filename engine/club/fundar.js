// Fundar o comprar un club (v0.29) y salir de él: vender o cerrar. Hace falta ser entrenador principal con algo de
// prestigio, el curso de nivel 1 y plata para el costo: propia, del banco y, al comprar, en cuotas al dueño anterior (v0.105.0). El club tiene su caja aparte (caja.js). El
// estado está en partida.club: { clubId, origen: 'fundado' | 'comprado', nombre, desde, cuotaFactor, administrador, kinesiologo (v0.39), redes (v0.41),
// inscripciones: { liga, copa }, caja, aportes, retiros, precioPagado }. Valores en data/club.js.

import { FUNDAR, REQUISITOS, SALIDA, GASTOS } from '../../data/club.js';
import { distanciaKm, ZONAS_GEO } from '../../data/geografia.js';
import { SEMANAS_POR_MES } from '../../data/economia.js';
import { TRASPASO } from '../../data/retiro.js';
import { asentar, precio } from '../economia/cuenta.js';
import { deudaTotal } from '../economia/prestamos.js';
import { crearProfe } from '../mundo.js';
import { alumnoDeNuevo } from '../entrenador/profeDelUsuario.js';
import { hacerLugarParaUnClub, quitarOfertasDeClubesCerrados, zonaCopaMasCercana } from '../vidaDeClubes.js';
import { alumnosDelEntrenador, pasarAPrincipal, quitarDelClub, sincronizarProfe } from '../entrenador/profeDelUsuario.js';
import { nivelGeneral } from '../jugador.js';
import { cambiarDeClub } from '../carrera/pases.js';
import { crearCajaDelClub, pedirPrestamoDelClub } from './caja.js';
import { cuotaDelClubSolo } from './cuota.js';
import { condicionAlComprar, condicionesDelVendedor, seVende, valorDelClub } from './valor.js';
import { deberleAlVendedor, deudaConElVendedor } from './pagoAlVendedor.js';
import { crearRedesDelClub } from '../redes/club.js';
import { sociosDelClub } from './lugar.js';
import { repartirSocios } from './socios.js';
import { ponerIdentidadAlAzar, revisarIdentidad } from './identidad.js';
import { conLasObrasTerminadas, terminarObras } from './obras.js';

/** Si puede tener un club propio hoy. @returns {{ ok: boolean, motivo?: string }} */
export function puedeTenerClub(partida) {
  const { entrenador, club } = partida;
  if (partida.etapa !== 'entrenador') return { ok: false, motivo: 'Solo se tiene un club propio en la etapa de entrenador' };
  if (club) return { ok: false, motivo: 'Ya tiene un club propio' };
  if (entrenador.rol !== REQUISITOS.rol) return { ok: false, motivo: 'Hace falta ser entrenador principal' };
  if (entrenador.semanasEnElRol < REQUISITOS.semanasEnElRol) return { ok: false, motivo: 'Todavía tiene poco tiempo como principal' };
  if (entrenador.prestigio < REQUISITOS.prestigioMinimo) return { ok: false, motivo: 'Todavía no tiene el prestigio para que lo banquen' };
  if (entrenador.formacion.nivel < REQUISITOS.cursoNivelMinimo) return { ok: false, motivo: 'Hace falta el curso de entrenador de nivel 1' };
  return { ok: true };
}

/** Lo que cuesta empezar un club de `mesas` mesas en una zona, a precios de hoy. */
export function costoDeFundar(partida, zona, mesas) {
  const c = FUNDAR.costo;
  const alquiler = mesas * GASTOS.alquilerPorMesa * (GASTOS.zonaDelAlquiler[zona] ?? 1);
  return precio(partida.economia, mesas * c.mesa + c.equipamiento + c.habilitacion + c.depositoDeAlquiler * SEMANAS_POR_MES * alquiler);
}

/**
 * Funda un club: elige nombre, zona y mesas; lleva a sus alumnos. Se paga con plata propia (`aporte`, de su saldo) y un
 * préstamo del banco; lo que sobra del costo queda de capital de trabajo, y tiene que alcanzar para unas semanas. `identidad` (v0.107.0) es su escudo y su camiseta;
 * si no la elige, le toca una al azar.
 * @returns {{ ok: boolean, motivo?: string, club?: object }}
 */
export function fundarClub(partida, { nombre, zona, mesas, aporte = 0, prestamo = 0, identidad = null }) {
  const quien = puedeTenerClub(partida);
  if (!quien.ok) return quien;
  const { mundo, azar, entrenador, economia } = partida;
  if (!nombre?.trim()) return { ok: false, motivo: 'Falta el nombre' };
  if (!ZONAS_GEO[zona]) return { ok: false, motivo: `Zona desconocida: ${zona}` };
  if (mesas < FUNDAR.mesasMinimas || mesas > FUNDAR.mesasMaximas) return { ok: false, motivo: `Entre ${FUNDAR.mesasMinimas} y ${FUNDAR.mesasMaximas} mesas` };
  const elegida = identidad && revisarIdentidad(identidad);
  if (elegida && !elegida.ok) return elegida;
  const costo = costoDeFundar(partida, zona, mesas);
  const pago = pagarElCosto(partida, costo, aporte, prestamo);
  if (!pago.ok) return pago;

  const alumnos = alumnosDelEntrenador(mundo, entrenador);
  const nivelAlumnos = alumnos.length ? alumnos.reduce((s, a) => s + nivelGeneral(a), 0) / alumnos.length : 0;
  const club = {
    id: azar.nuevoId('club'), nombre: nombre.trim(), zona, mesas,
    nivel: Math.min(FUNDAR.nivelInicial.maximo, FUNDAR.nivelInicial.base + nivelAlumnos * FUNDAR.nivelInicial.porNivelDeAlumnos),
    zonaCopa: zonaCopaMasCercana(mundo, zona), copa: 'habitual', liga: true, propio: true, mejoras: [], mesasDeTorneo: 0, condicion: { mesas: 1, mejoras: {} },
    reputacion: FUNDAR.reputacionInicial, perfilFormador: 0.6, profes: [],
  };
  club.profes.push(crearProfe(club, azar)); // lo reemplaza el usuario al pasar de principal
  const cerrado = hacerLugarParaUnClub(mundo); // con el mundo en el tope, cierra el club privado más débil
  if (cerrado) quitarOfertasDeClubesCerrados(partida.ofertasPendientes, [cerrado.id]);
  mundo.clubes.push(club);
  if (elegida) club.identidad = elegida.identidad; else ponerIdentidadAlAzar(mundo, club);
  empezar(partida, club, 'fundado', pago);

  for (const a of alumnos.slice(0, FUNDAR.alumnosQueLoSiguen)) {
    cambiarDeClub(mundo, a, club.id);
    a.profeId = entrenador.profeId;
    a.alumnoDe = alumnoDeNuevo(a);
  }
  return { ok: true, club };
}

/**
 * Compra una academia en venta: se queda con sus mesas (como estén), sus socios y sus profes (que pasan a ser empleados). `alVendedor` es lo que le paga en cuotas al dueño
 * anterior con lo que gana el club: si se atrasa demasiado, lo pierde.
 * @returns {{ ok: boolean, motivo?: string, club?: object, precio?: number }}
 */
export function comprarClub(partida, { clubId, aporte = 0, prestamo = 0, alVendedor = 0 }) {
  const quien = puedeTenerClub(partida);
  if (!quien.ok) return quien;
  const { mundo } = partida;
  const club = mundo.clubes.find((c) => c.id === clubId);
  if (!club || !seVende(club)) return { ok: false, motivo: 'Ese club no está en venta' };
  const monto = valorDelClub(partida, club);
  const { maximo } = condicionesDelVendedor(partida, club);
  if (alVendedor < 0) return { ok: false, motivo: 'Monto inválido' };
  if (alVendedor > maximo) return { ok: false, motivo: maximo > 0 ? `El dueño acepta hasta ${maximo} en cuotas` : 'El dueño solo vende al contado' };
  const pago = pagarElCosto(partida, monto, aporte, prestamo, alVendedor);
  if (!pago.ok) return pago;
  club.condicion ??= { mesas: condicionAlComprar(club), mejoras: {} };
  club.propio = true;
  club.liga = true;
  club.mejoras ??= [];
  club.mesasDeTorneo ??= 0;
  empezar(partida, club, 'comprado', pago);
  partida.club.precioPagado = monto;
  partida.club.cuotaFactor = cuotaDelClubSolo(club); // sigue la que cobraba
  return { ok: true, club, precio: monto };
}

/** Pone el club en marcha: la caja, el usuario como dueño y principal. */
function empezar(partida, club, origen, pago) {
  const { mundo, azar, entrenador } = partida;
  pasarAPrincipal(mundo, azar, entrenador, club);
  entrenador.desde = { anio: mundo.anio, semana: mundo.semana };
  entrenador.semanasEnElRol = 0;
  entrenador.roles.push({ rol: 'principal', clubId: club.id, anio: mundo.anio, semana: mundo.semana, dueño: true });
  if (!entrenador.contactos.clubes.includes(club.id)) entrenador.contactos.clubes.push(club.id);
  partida.ofertasPendientes.entrenador = [];
  partida.club = {
    clubId: club.id, origen, nombre: club.nombre, desde: { anio: mundo.anio, semana: mundo.semana },
    cuotaFactor: 1, administrador: null, kinesiologo: false, inscripciones: { liga: true, copa: true },
    redes: crearRedesDelClub(), // v0.41: visibilidad, community manager y auspicios (engine/redes/club.js)
    caja: pago.caja, aportes: pago.aporte, retiros: 0, precioPagado: 0, nombreOriginal: club.nombre,
  };
  // Con más profes en el club, los socios nuevos los reparten ellos; el dueño se queda con los que elige.
  club.profes.find((p) => p.usuario).soloAsignados = club.profes.length > 1;
  sincronizarProfe(mundo, entrenador);
}

/** Cobra el costo: aporte de su saldo + préstamo del banco para el club + lo que queda debiendo al vendedor; lo que sobra queda en la caja. */
function pagarElCosto(partida, costo, aporte, prestamo, alVendedor = 0) {
  const { economia } = partida;
  if (aporte < 0 || prestamo < 0) return { ok: false, motivo: 'Monto inválido' };
  if (aporte > Math.max(0, economia.saldo)) return { ok: false, motivo: 'No tiene esa plata propia' };
  const faltan = Math.round(costo - aporte - prestamo - alVendedor);
  if (faltan > 0) return { ok: false, motivo: 'No alcanza para el costo', faltan };
  const caja = crearCajaDelClub();
  const p = prestamo > 0 ? pedirPrestamoDelClub(partida, caja, prestamo) : { ok: true };
  if (!p.ok) return p;
  economia.saldo -= aporte;
  economia.anual.gastos.aporteAlClub = (economia.anual.gastos.aporteAlClub ?? 0) + aporte;
  asentar(caja, 'ingreso', 'aporteDelDueño', aporte);
  asentar(caja, 'gasto', 'puestaEnMarcha', costo - alVendedor);
  if (alVendedor > 0) deberleAlVendedor(caja, alVendedor);
  return { ok: true, caja, aporte };
}


/** Lo que recibe al vender: el valor del club menos lo que se descuenta (SALIDA) y menos la deuda de la caja. */
export function precioDeVenta(partida) {
  const { mundo } = partida;
  const club = mundo.clubes.find((c) => c.id === partida.club.clubId);
  // Lo que está en obra ya se pagó entero: cuenta como terminado (v0.176.0).
  return Math.round(valorDelClub(partida, conLasObrasTerminadas(club, { anio: mundo.anio, semana: mundo.semana })) * SALIDA.porcentajeDelValorAlVender);
}

/**
 * Sale del club. Vender: cobra el precio, la caja y los préstamos se arreglan y sigue de principal como empleado. Cerrar: se
 * pierde el club, los socios se reparten entre los clubes cercanos, la plata que debe pasa a su cuenta y queda sin club (le
 * llegan propuestas de principal de los clubes de la zona).
 * Traspasar (v0.31, al retirarse): el club pasa a un alumno formado sin precio; la caja y los préstamos se arreglan como al
 * vender y el club queda en el mundo como uno más.
 * Devolver (v0.105.0): el dueño anterior se queda con el club porque no le pagó las cuotas. Pierde lo que puso, ya no le debe nada a él y lo del banco pasa a su cuenta.
 * @param {'vender'|'cerrar'|'traspasar'|'devolver'} como
 * @param {object} [op]
 * @param {string} [op.alumnoId] a quién se traspasa (un formado de `entrenador.formados`, activo y de edad suficiente)
 */
export function salirDelClub(partida, como, { alumnoId = null } = {}) {
  const { mundo, entrenador, economia, club: propio } = partida;
  if (!propio) return { ok: false, motivo: 'No tiene un club propio' };
  const club = mundo.clubes.find((c) => c.id === propio.clubId);
  const caja = propio.caja;
  const resultado = { motivo: como, hasta: { anio: mundo.anio, semana: mundo.semana } };
  if (como === 'traspasar') {
    const alumno = mundo.jugadores.find((j) => j.id === alumnoId);
    if (!alumno || alumno.retirado || alumno.edad < TRASPASO.edadMinimaDelAlumno || !entrenador.formados.includes(alumnoId)) {
      return { ok: false, motivo: 'Hay que elegir a un alumno formado, activo y de 20 años o más' };
    }
    resultado.alumnoId = alumnoId;
  }
  if (como !== 'cerrar') terminarObras(club, { anio: mundo.anio, semana: mundo.semana });
  delete club.obras;
  if (como === 'vender' || como === 'traspasar') {
    resultado.cobro = como === 'vender' ? precioDeVenta(partida) : 0;
    const neto = resultado.cobro + caja.saldo - deudaTotal(caja);
    economia.saldo += neto;
    economia.anual.ingresos.ventaDelClub = (economia.anual.ingresos.ventaDelClub ?? 0) + Math.max(0, neto);
    club.propio = false;
    if (club.id.startsWith('club-')) club.nombre = propio.nombre;
    if (como === 'traspasar') club.traspaso = { alumnoId, anio: mundo.anio };
  } else if (como === 'devolver') {
    economia.saldo += caja.saldo;
    economia.prestamos.push(...caja.prestamos.filter((p) => p !== deudaConElVendedor(caja)));
    club.propio = false;
    quedarSinClub(partida, club);
  } else {
    economia.saldo += Math.min(0, caja.saldo);
    economia.prestamos.push(...caja.prestamos);
    repartirSocios(mundo, club, sociosDelClub(mundo, club.id));
    club.propio = false; club.cerrado = true; club.cerradoEn = mundo.anio; club.mesas = 0; club.mejoras = []; club.mesasDeTorneo = 0; delete club.condicion; club.copa = 'ninguna'; club.liga = false;
    quedarSinClub(partida, club);
    club.profes = [];
  }
  (entrenador.clubesPropios ??= []).push({
    clubId: club.id, nombre: propio.nombre, identidad: club.identidad ?? null, origen: propio.origen, desde: propio.desde, ...resultado,
    aportes: Math.round(propio.aportes), retiros: Math.round(propio.retiros), anios: caja.anios,
  });
  delete club.entrada;
  delete club.altoRendimiento; // el centro se va con él: al vender, su recupero ya está en el precio
  partida.club = null;
  if (como === 'vender') sincronizarProfe(mundo, entrenador);
  return { ok: true, ...resultado };
}

/** Deja de ser el principal de ese club, y le llegan propuestas de otros de la zona. */
function quedarSinClub(partida, club) {
  const { mundo, azar, entrenador } = partida;
  quitarDelClub(mundo, azar, entrenador);
  entrenador.rol = null;
  partida.ofertasPendientes.entrenador = propuestasDeZona(mundo, club.zona);
}

function propuestasDeZona(mundo, zona) {
  return [...mundo.clubes].filter((c) => !c.cerrado && c.mesas > 0 && !c.propio)
    .sort((a, b) => distanciaKm(zona, a.zona) - distanciaKm(zona, b.zona)).slice(0, 3)
    .map((c, i) => ({ clubId: c.id, rol: 'principal', fija: i === 0 }));
}
