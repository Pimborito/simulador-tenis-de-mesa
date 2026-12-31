// Decisor automático del club propio (v0.29): maneja el club como lo haría un dueño prudente (la cuota que aceptan los socios,
// contrata cuando hay demasiados socios por profe y despide cuando el club ya no los paga (v0.103), suma mesas con el club lleno (v0.127.0: también con plata suya), instala mejoras del local (v0.71) y vende mesas ociosas con la caja flaca, publica y acepta auspicios (v0.41), retira lo que sobra) y, cuando se puede, funda
// o compra. Lo usa la prueba de vidas (pruebas/vidas.js) y sirve de sugerencia para las pantallas. Las reglas no dependen
// de él: cualquier decisión se puede tomar a mano.

import { CAJA, FUNDAR, SOCIOS } from '../../data/club.js';
import { gastosFijosDe, cuotasDelClub, ingresoRegularDelClub, cuentaDelClub, noCubreHaceRato, reservaDelClub, retirable, maximoDePrestamoDelClub } from './caja.js';
import { cuotaPrudente } from './cuota.js';
import { sociosDelClub, cupoDeSocios } from './lugar.js';
import { costoDeMejora, mejorasDelClub, motivoDeNoInstalar, condicionDeMesas, costoDeRenovarMesas, costoDeRenovarMejora } from './local.js';
import { mejorasGastadas } from './desgaste.js';
import { mesasQueSePuedenVender } from './venta.js';
import { otraMesa } from './otraMesa.js';
import { maximoDeProfes, sueldoDeProfe } from './personal.js';
import { semanasDeCamisetas } from './camisetas.js';
import { cuentaDeCamisetas } from './encargoDeCamisetas.js';
import { puedeTenerClub, costoDeFundar, fundarClub, comprarClub } from './fundar.js';
import { clubesEnVenta, condicionesDelVendedor, gananciaDelClub, valorDelClub } from './valor.js';
import { loQueFaltaParaPonerseAlDia } from './pagoAlVendedor.js';
import { deudaTotal } from '../economia/prestamos.js';
import { alumnosDelEntrenador } from '../entrenador/profeDelUsuario.js';
import { decisionesDeRedesDelClub, responderAuspicios } from '../redes/decisor.js';
import { distanciaKm } from '../../data/geografia.js';

const SOCIOS_POR_PROFE = 12;
const PARTE_PARA_CAMISETAS = 0.5; // de lo que podría retirar, cuánto gasta como mucho en regalar las camisetas
const CONDICION_PARA_RENOVAR = 0.5; // renueva lo que bajó de esta condición (v0.73)
const COLCHON_PARA_RENOVAR = 0.5; // qué parte de la reserva tiene que quedar en la caja después de renovar (v0.80.2)
const VECES_PARA_APORTAR = 3; // el dueño pone plata para renovar el local si tiene al menos estas veces lo que falta (v0.103.1)
const VECES_PARA_INVERTIR = 2; // y para sumar una mesa con el club lleno, estas (v0.127.0)
const MESAS_QUE_ATIENDE = 12; // no agranda el local más que esto
const MARGEN_PARA_CONTRATAR = 1.1; // las cuotas tienen que superar en un 10 % los gastos fijos con el profe nuevo
// Qué mejoras instala un dueño prudente y en qué orden, con los socios que hacen falta para que rindan (la cantina cobra por socio,
// el gimnasio y la sala de video sirven con grupo, la sala de kinesiología solo con el kinesiólogo contratado).
const ORDEN_DE_MEJORAS = [
  { id: 'vestuario', cuando: () => true },
  { id: 'cantina', cuando: (socios) => socios >= 20 },
  { id: 'pisoYLuces', cuando: (socios) => socios >= 15 },
  { id: 'lanzabolas', cuando: (socios) => socios >= 20 },
  { id: 'gimnasio', cuando: (socios) => socios >= 25 },
  { id: 'salaDeVideo', cuando: (socios) => socios >= 25 },
  { id: 'salaDeKinesiologia', cuando: (socios, propio) => socios >= 25 && propio.kinesiologo },
];
const MESAS_DE_MARGEN = 1.25; // el decisor no vende mesas mientras los socios las llenen a menos de esto
const SOCIOS_PARA_KINESIOLOGO = 25; // su sueldo pesa como el de un profe: solo un club grande y con la caja con reserva lo contrata

/** Las decisiones de la semana de un dueño. */
export function decisionesDelClub(partida) {
  const { mundo, club: propio } = partida;
  const club = mundo.clubes.find((c) => c.id === propio.clubId);
  const socios = sociosDelClub(mundo, club.id).length;
  const ocupacion = socios / cupoDeSocios(club);
  const profes = club.profes.filter((p) => !p.usuario);
  const d = { inscripciones: { liga: true, copa: true } };

  // La cuota, cada 4 semanas: la que aceptan los socios, según lo lleno que está el club.
  if (partida.mundo.semana % 4 === 0) {
    const cuota = cuotaPrudente(partida, ocupacion);
    if (cuota !== propio.cuotaFactor) d.cuotaFactor = cuota;
  }

  const reserva = reservaDelClub(partida);
  // Las camisetas, cuando están por vencer: buenas y regaladas si sobra plata y, si no, las del barrio que pagan los jugadores.
  if (semanasDeCamisetas(partida) !== null && semanasDeCamisetas(partida) <= 1) {
    const sobra = cuentaDeCamisetas(partida, 'nacional', 1).delClub <= retirable(partida) * PARTE_PARA_CAMISETAS;
    d.camisetas = sobra ? { marca: 'nacional', parteDelClub: 1, auspiciante: true } : { marca: 'barrio', parteDelClub: 0, auspiciante: true };
  }
  const cuenta = cuentaDelClub(partida);
  // Si hace semanas que el club no cubre lo que gasta y la caja se achica, saca gente de a uno: primero el kinesiólogo y después el profe más caro de los que no se pagan.
  const ajusta = noCubreHaceRato(partida) && propio.caja.saldo < reserva;
  if (ajusta && propio.kinesiologo) d.kinesiologo = false;
  else if (ajusta && profes.length && club.profes.length > 1) {
    const deMas = profes.filter((p) => !cuenta.sePagan.has(p.id)).sort((a, b) => sueldoDeProfe(partida, b) - sueldoDeProfe(partida, a))[0];
    if (deMas) d.despedir = [deMas.id];
  }
  if (!ajusta && socios / Math.max(1, profes.length + 1) > SOCIOS_POR_PROFE && profes.length < maximoDeProfes(club) && propio.caja.saldo > reserva * 0.8 && puedePagarOtroProfe(partida, club)) d.contratar = [Math.round(club.nivel)];
  if (!ajusta && !propio.kinesiologo && socios >= SOCIOS_PARA_KINESIOLOGO && propio.caja.saldo > reserva * 1.5) d.kinesiologo = true;
  else if (propio.kinesiologo && propio.caja.saldo < reserva * 0.3) d.kinesiologo = false;
  // Renueva lo gastado: primero las mesas y después hasta dos mejoras por semana, de la más gastada a la menos. Alcanza con que la caja quede
  // con una parte de la reserva: en un club con poca caja el sueldo del dueño se lleva la ganancia y, si se esperara a tener la reserva entera,
  // el local se gastaría hasta el piso (v0.80.2). Mientras haya algo por renovar el dueño no retira (abajo).
  const gastadas = mejorasGastadas(club, CONDICION_PARA_RENOVAR);
  const costoDeMesas = condicionDeMesas(club) < CONDICION_PARA_RENOVAR ? costoDeRenovarMesas(partida.economia, club) : 0;
  let costoPendiente = costoDeMesas;
  let caja = propio.caja.saldo;
  // Si la caja no llega y al dueño le sobra, pone lo que falta (v0.103.1, para las mesas; v0.166.1, también para las mejoras).
  const renueva = (costo) => {
    const falta = Math.max(0, Math.ceil(reserva * COLCHON_PARA_RENOVAR + costo - caja));
    const aporte = (d.aportar ?? 0) + falta;
    if (falta) {
      if (partida.economia.saldo < aporte * VECES_PARA_APORTAR) return false;
      d.aportar = aporte;
    }
    caja += falta - costo;
    return true;
  };
  if (costoDeMesas && renueva(costoDeMesas)) d.renovarMesas = true;
  // Antes de perder el club por las cuotas atrasadas, pone lo suyo.
  const atrasado = loQueFaltaParaPonerseAlDia(propio.caja);
  if (atrasado) d.aportar = Math.min(partida.economia.saldo, Math.max(d.aportar ?? 0, atrasado * 2));
  const renovables = [];
  for (const id of gastadas) {
    const costo = costoDeRenovarMejora(partida.economia, club, id);
    costoPendiente += costo;
    if (renovables.length < 2 && renueva(costo)) renovables.push(id);
  }
  if (renovables.length) d.renovarMejoras = renovables;
  // Con el club lleno suma una mesa si conviene: con la caja o, si no llega, con lo suyo; mientras no pueda, no retira lo que la acerca (v0.127.0).
  const mesa = otraMesa(partida);
  const agranda = mesa.conviene && club.mesas < MESAS_QUE_ATIENDE;
  const faltaParaLaMesa = agranda ? Math.max(0, Math.ceil(reserva * COLCHON_PARA_RENOVAR + mesa.costo - caja)) : 0;
  const aporta = (d.aportar ?? 0) + faltaParaLaMesa;
  if (agranda && (!faltaParaLaMesa || partida.economia.saldo >= aporta * VECES_PARA_INVERTIR)) {
    d.mesas = 1;
    if (aporta) d.aportar = aporta;
  } else {
    if (agranda) costoPendiente += mesa.costo;
    // Instala la próxima mejora con lo que queda en la caja después de renovar; si todavía no alcanza, el dueño no retira lo que la acerca (v0.78.1).
    const mejora = proximaMejora(partida, club, socios);
    if (mejora && caja > reserva + mejora.costo) d.mejorar = [mejora.id];
    else if (mejora) costoPendiente += mejora.costo;
  }
  // Con la caja flaca y mesas que los socios no llenan, vende una antes de hundirse.
  const ociosas = club.mesas - Math.max(FUNDAR.mesasMinimas, Math.ceil(socios / SOCIOS.porMesa * MESAS_DE_MARGEN));
  if (partida.mundo.semana % 4 === 0 && ociosas >= 1 && mesasQueSePuedenVender(club) >= 1 && propio.caja.saldo < reserva * 0.3) d.venderMesas = 1;
  // Si lo que entra no cubre los gastos, lo que se debe se paga con la caja: no se toca (v0.103).
  const paraRetirar = retirable(partida) - costoPendiente - (cuenta.alcanza ? 0 : deudaTotal(propio.caja));
  if (paraRetirar > reserva * 0.5) d.retirar = Math.floor(paraRetirar * 0.7);
  Object.assign(d, decisionesDeRedesDelClub(partida, { reserva, socios }));
  return d;
}

/**
 * La próxima mejora que instalaría un dueño prudente, o null: la primera de ORDEN_DE_MEJORAS que tiene socios para rendir, que el
 * local aguanta y cuyo mantenimiento paga el ingreso regular del club con margen. Devuelve `{ id, costo }`; si la caja alcanza
 * para pagarla dejando la reserva lo decide quien la llama (si no, el dueño deja de retirar hasta juntarla).
 * @returns {{ id: string, costo: number }|null}
 */
function proximaMejora(partida, club, socios) {
  const { economia, club: propio } = partida;
  for (const { id, cuando } of ORDEN_DE_MEJORAS) {
    if (mejorasDelClub(club).includes(id)) continue;
    if (!cuando(socios, propio) || motivoDeNoInstalar(club, id)) continue;
    if (ingresoRegularAlcanzaCon(partida, club, { mejoras: [...mejorasDelClub(club), id] })) return { id, costo: costoDeMejora(economia, id) };
  }
  return null;
}

/**
 * Si las cuotas de hoy alcanzan para pagar un profe más (v0.39.1): un profe cuesta casi lo mismo que todo el resto del
 * club, y con pocos socios contratarlo hunde la caja aunque haya reserva.
 */
function puedePagarOtroProfe(partida, club) {
  return cuotasAlcanzanCon(partida, club, { profes: [...club.profes.filter((p) => !p.usuario), { nivel: Math.round(club.nivel) }] });
}

/** Si las cuotas de hoy pagan con un 10 % de margen los gastos fijos del club con un profe más (el sueldo pesa como media caja: solo las cuotas, a propósito). */
function cuotasAlcanzanCon(partida, club, cambios = {}) {
  return alcanza(partida, club, cuotasDelClub(partida), cambios);
}

/** Si el ingreso regular del club (ver `ingresoRegularDelClub`) paga con un 10 % de margen los gastos fijos con más mejoras. */
function ingresoRegularAlcanzaCon(partida, club, cambios) {
  return alcanza(partida, club, ingresoRegularDelClub(partida), cambios);
}

function alcanza(partida, club, ingreso, { profes = club.profes.filter((p) => !p.usuario), mejoras = club.mejoras } = {}) {
  const { economia, club: propio } = partida;
  const gastos = gastosFijosDe(economia, {
    mesas: club.mesas, zona: club.zona, profes,
    administrador: !!propio.administrador, kinesiologo: !!propio.kinesiologo, inscripciones: propio.inscripciones,
    mejoras, mesasDeTorneo: club.mesasDeTorneo, centro: club.altoRendimiento,
  });
  return ingreso > gastos * MARGEN_PARA_CONTRATAR;
}

/** Contesta los frenos del club: apuros, el banco presta si puede; en quiebra pone plata propia o cierra. @returns {Array<string>} lo que decidió */
export function responderFrenosDelClub(partida, frenos = []) {
  const hechos = responderAuspicios(partida);
  for (const f of frenos) {
    if (f.tipo === 'clubEnApuros' && partida.club) {
      const m = Math.min(maximoDePrestamoDelClub(partida, 0), Math.abs(f.saldo));
      if (m > 0) { partida.club.decisionPendiente = { prestamo: m }; hechos.push(`clubPrestamo:${m}`); }
    }
    if (f.tipo === 'clubEnQuiebra' && partida.club) {
      // Pone plata propia si le alcanza; si no, cierra.
      const aporte = Math.floor(Math.min(partida.economia.saldo * 0.6, Math.abs(f.saldo) * 1.5));
      if (aporte >= Math.abs(f.saldo)) { partida.club.decisionPendiente = { aportar: aporte }; hechos.push(`clubAporte:${aporte}`); }
      else { partida.club.decisionPendiente = { salir: 'cerrar' }; hechos.push('clubCierra'); }
    }
  }
  return hechos;
}

/**
 * Funda o compra un club si puede. `como`: 'fundar' o 'comprar'. Además del costo, pone plata de trabajo: la reserva de
 * semanas de gastos fijos que el club necesita en la caja (v0.39.1: sin ella arrancaba en cero y una mala racha lo hundía).
 * @returns {string|null} lo que hizo
 */
export function abrirUnClub(partida, como) {
  if (!puedeTenerClub(partida).ok) return null;
  const { mundo, usuario, economia } = partida;
  const capitalDeTrabajo = (club) => gastosFijosDe(economia, { mesas: club.mesas, zona: club.zona, profes: club.profes.filter((p) => !p.usuario) }) * CAJA.reservaDeSemanas;
  const dueñoMaximo = (necesidad, parteDeLoSuyo = 0.5) => {
    const aporte = Math.max(0, Math.min(economia.saldo * parteDeLoSuyo, necesidad));
    const prestamo = Math.ceil((necesidad - aporte) * 1.4);
    return prestamo <= maximoDePrestamoDelClub(partida, 0) ? { aporte, prestamo } : null;
  };
  if (como === 'comprar') {
    // El más cercano que pueda pagar y que deje para la cuota: lo más que acepte el dueño en cuotas y el resto con lo suyo y el banco.
    const cercanos = clubesEnVenta(mundo).filter((c) => gananciaDelClub(partida, c) > 0).sort((a, b) => distanciaKm(usuario.zona, a.zona) - distanciaKm(usuario.zona, b.zona));
    for (const c of cercanos) {
      const alVendedor = condicionesDelVendedor(partida, c).maximo;
      const f = dueñoMaximo(valorDelClub(partida, c) - alVendedor + capitalDeTrabajo(c), 0.7);
      if (f && comprarClub(partida, { clubId: c.id, ...f, alVendedor }).ok) return `compra:${c.id}`;
    }
    return null;
  }
  const zona = usuario.zona;
  // Un club nuevo con pocos alumnos no necesita un local grande: las mesas siguen al grupo que lo acompaña (v0.39.1: no a
  // todos los que entrena, porque solo lo siguen `alumnosQueLoSiguen`; con 6 mesas y 16 socios el club se hundía).
  const grupo = Math.min(alumnosDelEntrenador(mundo, partida.entrenador).length, FUNDAR.alumnosQueLoSiguen);
  for (const mesas of [6, 5, 4, 3, 2].filter((m) => m <= Math.max(2, Math.ceil(grupo / 4)))) {
    const f = dueñoMaximo(costoDeFundar(partida, zona, mesas) + capitalDeTrabajo({ mesas, zona, profes: [] }));
    if (f && fundarClub(partida, { nombre: `Club de ${usuario.nombre}`, zona, mesas, ...f }).ok) return `fundacion:${mesas}`;
  }
  return null;
}
