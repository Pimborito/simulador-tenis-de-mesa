// Decisor automático del club propio (v0.29): maneja el club como lo haría un dueño prudente (cuota según la ocupación,
// contrata cuando hay demasiados socios por profe, suma mesas con la caja llena, instala mejoras del local (v0.71) y vende mesas ociosas con la caja flaca, publica y acepta auspicios (v0.41), retira lo que sobra) y, cuando se puede, funda
// o compra. Lo usa la prueba de vidas (pruebas/vidas.js) y sirve de sugerencia para las pantallas. Las reglas no dependen
// de él: cualquier decisión se puede tomar a mano.

import { CAJA, FUNDAR, INGRESOS, SOCIOS } from '../../data/club.js';
import { gastosFijosDelClub, gastosFijosDe, cuotaDeSocio, retirable, maximoDePrestamoDelClub } from './caja.js';
import { sociosDelClub, cupoDeSocios } from './socios.js';
import { costoDeMejora, mejorasDelClub, motivoDeNoInstalar, condicionDeMesas, costoDeRenovarMesas, costoDeRenovarMejora } from './local.js';
import { mejorasGastadas } from './desgaste.js';
import { mesasQueSePuedenVender } from './venta.js';
import { maximoDeProfes } from './personal.js';
import { puedeTenerClub, clubesEnVenta, valorDelClub, costoDeFundar, fundarClub, comprarClub } from './fundar.js';
import { alumnosDelEntrenador } from '../entrenador/profeDelUsuario.js';
import { decisionesDeRedesDelClub, responderAuspicios } from '../redes/decisor.js';
import { distanciaKm } from '../../data/geografia.js';

const SOCIOS_POR_PROFE = 12;
const CONDICION_PARA_RENOVAR = 0.5; // renueva lo que bajó de esta condición (v0.73)
const COLCHON_PARA_RENOVAR = 0.5; // qué parte de la reserva tiene que quedar en la caja después de renovar (v0.80.2)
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

  // La cuota sigue a la ocupación: llena, sube; vacía, baja.
  if (partida.mundo.semana % 4 === 0) {
    if (ocupacion > 0.9) d.cuotaFactor = propio.cuotaFactor + 0.1;
    else if (ocupacion < 0.55) d.cuotaFactor = propio.cuotaFactor - 0.1;
  }
  if (propio.caja.saldo < 0 && ocupacion >= 0.7) d.cuotaFactor = Math.max(d.cuotaFactor ?? 0, propio.cuotaFactor + 0.05);

  const reserva = gastosFijosDelClub(partida) * CAJA.reservaDeSemanas;
  if (socios / Math.max(1, profes.length + 1) > SOCIOS_POR_PROFE && profes.length < maximoDeProfes(club) && propio.caja.saldo > reserva * 0.8 && puedePagarOtroProfe(partida, club, socios)) d.contratar = [Math.round(club.nivel)];
  if (!propio.kinesiologo && socios >= SOCIOS_PARA_KINESIOLOGO && propio.caja.saldo > reserva * 1.5) d.kinesiologo = true;
  else if (propio.kinesiologo && propio.caja.saldo < reserva * 0.3) d.kinesiologo = false;
  // Renueva lo gastado: primero las mesas y después hasta dos mejoras por semana, de la más gastada a la menos. Alcanza con que la caja quede
  // con una parte de la reserva: en un club con poca caja el sueldo del dueño se lleva la ganancia y, si se esperara a tener la reserva entera,
  // el local se gastaría hasta el piso (v0.80.2). Mientras haya algo por renovar el dueño no retira (abajo).
  const gastadas = mejorasGastadas(club, CONDICION_PARA_RENOVAR);
  const costoDeMesas = condicionDeMesas(club) < CONDICION_PARA_RENOVAR ? costoDeRenovarMesas(partida.economia, club) : 0;
  let costoPendiente = costoDeMesas;
  let caja = propio.caja.saldo;
  const paga = (costo) => { if (caja <= reserva * COLCHON_PARA_RENOVAR + costo) return false; caja -= costo; return true; };
  if (costoDeMesas && paga(costoDeMesas)) d.renovarMesas = true;
  const renovables = [];
  for (const id of gastadas) {
    const costo = costoDeRenovarMejora(partida.economia, club, id);
    costoPendiente += costo;
    if (renovables.length < 2 && paga(costo)) renovables.push(id);
  }
  if (renovables.length) d.renovarMejoras = renovables;
  if (ocupacion > 0.95 && caja > reserva * 2) d.mesas = 1;
  else {
    // Instala la próxima mejora con lo que queda en la caja después de renovar; si todavía no alcanza, el dueño no retira lo que la acerca (v0.78.1).
    const mejora = proximaMejora(partida, club, socios);
    if (mejora && caja > reserva + mejora.costo) d.mejorar = [mejora.id];
    else if (mejora) costoPendiente += mejora.costo;
  }
  // Con la caja flaca y mesas que los socios no llenan, vende una antes de hundirse.
  const ociosas = club.mesas - Math.max(FUNDAR.mesasMinimas, Math.ceil(socios / SOCIOS.porMesa * MESAS_DE_MARGEN));
  if (partida.mundo.semana % 4 === 0 && ociosas >= 1 && mesasQueSePuedenVender(club) >= 1 && propio.caja.saldo < reserva * 0.3) d.venderMesas = 1;
  const paraRetirar = retirable(partida) - costoPendiente;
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
    if (ingresoRegularAlcanzaCon(partida, club, socios, { mejoras: [...mejorasDelClub(club), id] })) return { id, costo: costoDeMejora(economia, id) };
  }
  return null;
}

/**
 * Lo que el club cobra cada semana sin contar lo que viene a golpes (el TMT propio y la reventa): lo de la última semana cerrada
 * (cuotas, clases, cantina y auspicios) o, en un club recién abierto, solo las cuotas de hoy (v0.78.1).
 */
function ingresoRegular(partida, club, socios) {
  const cuotas = cuotasDelClub(partida, club, socios);
  const ultima = partida.club.caja.semana?.ingresos ?? {};
  const regular = Object.entries(ultima).reduce((t, [concepto, monto]) => (concepto === 'tmtPropio' || concepto === 'reventa' ? t : t + monto), 0);
  return Math.max(cuotas, regular);
}

/**
 * Si las cuotas de hoy alcanzan para pagar un profe más (v0.39.1): un profe cuesta casi lo mismo que todo el resto del
 * club, y con pocos socios contratarlo hunde la caja aunque haya reserva.
 */
function puedePagarOtroProfe(partida, club, socios) {
  return cuotasAlcanzanCon(partida, club, socios, { profes: [...club.profes.filter((p) => !p.usuario), { nivel: Math.round(club.nivel) }] });
}

/** Si las cuotas de hoy pagan con un 10 % de margen los gastos fijos del club con un profe más (el sueldo pesa como media caja: solo las cuotas, a propósito). */
function cuotasAlcanzanCon(partida, club, socios, cambios = {}) {
  return alcanza(partida, club, socios, cuotasDelClub(partida, club, socios), cambios);
}

/** Si el ingreso regular del club (ver `ingresoRegular`) paga con un 10 % de margen los gastos fijos con más mejoras. */
function ingresoRegularAlcanzaCon(partida, club, socios, cambios) {
  return alcanza(partida, club, socios, ingresoRegular(partida, club, socios), cambios);
}

const cuotasDelClub = (partida, club, socios) => socios * cuotaDeSocio(partida.economia, club, partida.club.cuotaFactor) * INGRESOS.cobranza;

function alcanza(partida, club, socios, ingreso, { profes = club.profes.filter((p) => !p.usuario), mejoras = club.mejoras } = {}) {
  const { economia, club: propio } = partida;
  const gastos = gastosFijosDe(economia, {
    mesas: club.mesas, zona: club.zona, profes,
    administrador: !!propio.administrador, kinesiologo: !!propio.kinesiologo, inscripciones: propio.inscripciones,
    mejoras, mesasDeTorneo: club.mesasDeTorneo,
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
  const dueñoMaximo = (necesidad) => {
    const aporte = Math.max(0, Math.min(economia.saldo * 0.5, necesidad));
    const prestamo = Math.ceil((necesidad - aporte) * 1.4);
    return prestamo <= maximoDePrestamoDelClub(partida, 0) ? { aporte, prestamo } : null;
  };
  if (como === 'comprar') {
    const baratos = clubesEnVenta(mundo).map((c) => ({ c, valor: valorDelClub(partida, c) })).sort((a, b) => distanciaKm(usuario.zona, a.c.zona) - distanciaKm(usuario.zona, b.c.zona));
    for (const { c, valor } of baratos) {
      const f = dueñoMaximo(valor + capitalDeTrabajo(c));
      if (f && comprarClub(partida, { clubId: c.id, ...f }).ok) return `compra:${c.id}`;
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
