// Decisor automático del club propio (v0.29): maneja el club como lo haría un dueño prudente (cuota según la ocupación,
// contrata cuando hay demasiados socios por profe, suma mesas con la caja llena, retira lo que sobra) y, cuando se puede, funda
// o compra. Lo usa la prueba de vidas (pruebas/vidas.js) y sirve de sugerencia para las pantallas. Las reglas no dependen
// de él: cualquier decisión se puede tomar a mano.

import { CAJA } from '../../data/club.js';
import { gastosFijosDelClub, retirable, maximoDePrestamoDelClub } from './caja.js';
import { sociosDelClub, cupoDeSocios } from './socios.js';
import { maximoDeProfes } from './personal.js';
import { puedeTenerClub, clubesEnVenta, valorDelClub, costoDeFundar, fundarClub, comprarClub } from './fundar.js';
import { alumnosDelEntrenador } from '../entrenador/profeDelUsuario.js';
import { distanciaKm } from '../../data/geografia.js';

const SOCIOS_POR_PROFE = 12;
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
  if (socios / Math.max(1, profes.length + 1) > SOCIOS_POR_PROFE && profes.length < maximoDeProfes(club) && propio.caja.saldo > reserva * 0.8) d.contratar = [Math.round(club.nivel)];
  if (!propio.kinesiologo && socios >= SOCIOS_PARA_KINESIOLOGO && propio.caja.saldo > reserva * 1.5) d.kinesiologo = true;
  else if (propio.kinesiologo && propio.caja.saldo < reserva * 0.3) d.kinesiologo = false;
  if (ocupacion > 0.95 && propio.caja.saldo > reserva * 2) d.mesas = 1;
  else if (!club.mejoras && propio.caja.saldo > reserva * 3) d.mejorarLocal = true;
  if (retirable(partida) > reserva * 0.5) d.retirar = Math.floor(retirable(partida) * 0.7);
  return d;
}

/** Contesta los frenos del club: apuros, el banco presta si puede; en quiebra pone plata propia o cierra. @returns {Array<string>} lo que decidió */
export function responderFrenosDelClub(partida, frenos = []) {
  const hechos = [];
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
 * Funda o compra un club si puede. `como`: 'fundar' o 'comprar'.
 * @returns {string|null} lo que hizo
 */
export function abrirUnClub(partida, como) {
  if (!puedeTenerClub(partida).ok) return null;
  const { mundo, usuario, economia } = partida;
  const dueñoMaximo = (costo) => {
    const aporte = Math.max(0, Math.min(economia.saldo * 0.5, costo));
    const prestamo = Math.ceil((costo - aporte) * 1.4);
    return prestamo <= maximoDePrestamoDelClub(partida, 0) ? { aporte, prestamo } : null;
  };
  if (como === 'comprar') {
    const baratos = clubesEnVenta(mundo).map((c) => ({ c, valor: valorDelClub(partida, c) })).sort((a, b) => distanciaKm(usuario.zona, a.c.zona) - distanciaKm(usuario.zona, b.c.zona));
    for (const { c, valor } of baratos) {
      const f = dueñoMaximo(valor);
      if (f && comprarClub(partida, { clubId: c.id, ...f }).ok) return `compra:${c.id}`;
    }
    return null;
  }
  const zona = usuario.zona;
  // Un club nuevo con pocos alumnos no necesita un local grande: las mesas siguen a su grupo.
  const grupo = alumnosDelEntrenador(mundo, partida.entrenador).length;
  for (const mesas of [6, 5, 4, 3, 2].filter((m) => m <= Math.max(2, Math.ceil(grupo / 4)))) {
    const f = dueñoMaximo(costoDeFundar(partida, zona, mesas));
    if (f && fundarClub(partida, { nombre: `Club de ${usuario.nombre}`, zona, mesas, ...f }).ok) return `fundacion:${mesas}`;
  }
  return null;
}
