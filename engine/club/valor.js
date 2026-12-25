// Cuánto vale un club y en qué condiciones se compra (v0.105.0; valores en COMPRAR y PAGO_AL_VENDEDOR de data/club.js). El precio sale de su local, por cómo está, y de
// lo que deja por semana, más lo que sobra después de pagarle a un principal: uno que anda bien es caro y uno flojo, accesible. Lo que deja es por lo que el club es (v0.108.0:
// la cuota que aceptan y los auspicios que junta por su nivel), sin el nombre de su dueño, que no se compra ni se vende. Lo mismo vale para vender el propio. Son funciones
// puras: comprar y vender están en fundar.js y pagarle las cuotas al dueño anterior, en pagoAlVendedor.js.

import { COMPRAR, INGRESOS, INVERSIONES, MEJORAS, PAGO_AL_VENDEDOR, SE_VENDEN_IGUAL } from '../../data/club.js';
import { CLUBES_INSTITUCIONALES } from '../../data/clubes.js';
import { ENTRENADOR } from '../../data/economia.js';
import { ROLES } from '../../data/entrenador.js';
import { precio } from '../economia/cuenta.js';
import { armarPrestamo, cuotaDeLaSemana } from '../economia/prestamos.js';
import { auspiciosDelClubSolo } from '../redes/club.js';
import { hashDeTexto } from '../util.js';
import { cuotaDeSocio, gastosFijosDe } from './caja.js';
import { cuotaDelClubSolo } from './cuota.js';
import { condicionDeMejora, ingresoPorSocioDelLocal, mejorasDelClub, mesasDeTorneoDelClub } from './local.js';
import { cupoDeSocios, sociosDelClub } from './lugar.js';
import { recuperoDelCentro } from './altoRendimiento.js';

/** Si se puede comprar: cualquier academia, también las que nacieron en la partida; los institucionales no se venden. */
export const seVende = (club) => !club.propio && !club.cerrado && (!CLUBES_INSTITUCIONALES.includes(club.id) || SE_VENDEN_IGUAL.includes(club.id));

/** Las academias que se pueden comprar hoy. */
export const clubesEnVenta = (mundo) => mundo.clubes.filter(seVende);

/** Cómo están las mesas de un club que se compra: lo que se lleva en cuenta o, en los del mundo, un estado propio de cada uno (sale de su id). */
export function condicionAlComprar(club) {
  const { desde, hasta } = COMPRAR.condicionDeLasMesas;
  return club.condicion?.mesas ?? desde + (hashDeTexto(club.id) % 100) / 100 * (hasta - desde);
}

/** Lo que vale el local a precios de hoy: las mesas por su estado, una parte de las mejoras y lo que se recupera del centro de alto rendimiento. */
function valorDelLocal(cuenta, club) {
  const deTorneo = mesasDeTorneoDelClub(club);
  const mesas = (club.mesas - deTorneo) * INVERSIONES.mesa.comun + deTorneo * INVERSIONES.mesa.deTorneo + club.mesas * INVERSIONES.ampliarLocal.porMesa;
  const mejoras = mejorasDelClub(club).reduce((s, id) => s + MEJORAS[id].costo * condicionDeMejora(club, id), 0) * COMPRAR.parteDeLasMejoras;
  return precio(cuenta, mesas * condicionAlComprar(club) + mejoras) + recuperoDelCentro(cuenta, club);
}

/**
 * Lo que deja el club por semana con la cuota que aceptan sus socios, sin auspicios y antes de pagarle a su dueño (puede ser negativo). El dueño reemplaza a un profe, el de menos nivel, como al comprarlo;
 * los socios que pasan de su cupo no se cuentan, porque no son para siempre.
 */
export function gananciaDelClub(partida, club) {
  const { economia: cuenta, mundo } = partida;
  const socios = sociosDelClub(mundo, club.id);
  const quedan = Math.min(1, cupoDeSocios(club) / Math.max(1, socios.length));
  const cuotas = socios.length * cuotaDeSocio(cuenta, club, cuotaDelClubSolo(club)) * INGRESOS.cobranza;
  const clases = socios.filter((j) => j.tomaClases && j.edad >= 8).length * precio(cuenta, INGRESOS.clasePrivada) * INGRESOS.comisionDeClases;
  const cantina = precio(cuenta, ingresoPorSocioDelLocal(club) * socios.length);
  const profes = club.propio ? club.profes.filter((p) => !p.usuario) : [...club.profes].sort((a, b) => a.nivel - b.nivel).slice(1);
  return (cuotas + clases + cantina) * quedan - gastosFijosDe(cuenta, { mesas: club.mesas, zona: club.zona, profes, mejoras: club.mejoras, mesasDeTorneo: club.mesasDeTorneo });
}

/** De qué está hecho el precio: `{ local, ganancia, total }`, a precios de hoy. */
export function detalleDelValor(partida, club) {
  const local = valorDelLocal(partida.economia, club);
  const deja = Math.max(0, gananciaDelClub(partida, club) + auspiciosDelClubSolo(partida.economia, club));
  const sueldo = precio(partida.economia, ENTRENADOR.sueldoSemanalBase * ROLES.principal.sueldo);
  const { hastaUnSueldo, porEncima } = COMPRAR.semanasDeGanancia;
  const ganancia = Math.min(deja, sueldo) * hastaUnSueldo + Math.max(0, deja - sueldo) * porEncima;
  return { local, ganancia, total: local + ganancia };
}

/** Lo que vale un club, a precios de hoy. */
export const valorDelClub = (partida, club) => detalleDelValor(partida, club).total;

/**
 * Cuánto acepta el dueño que le paguen en cuotas: una parte del precio, sin que la cuota se lleve más que una parte de lo que deja el club (uno que no gana, solo al contado).
 * @returns {{ maximo: number, alContado: number, cuotas: number, tasaAnual: number, primeraCuota: number }} `alContado`: lo que hay que poner sí o sí; `primeraCuota`: la más alta, financiando el máximo
 */
export function condicionesDelVendedor(partida, club) {
  const { parteDelPrecio, parteDeLaGanancia } = PAGO_AL_VENDEDOR;
  const { cuotas, tasaAnual } = PAGO_AL_VENDEDOR;
  const total = valorDelClub(partida, club);
  const cuotaDe = (monto) => { const { capital, interes } = cuotaDeLaSemana(armarPrestamo('vendedor', monto, PAGO_AL_VENDEDOR)); return capital + interes; };
  const quePagaElClub = Math.max(0, gananciaDelClub(partida, club)) * parteDeLaGanancia / cuotaDe(1);
  const maximo = Math.floor(Math.min(total * parteDelPrecio, quePagaElClub));
  return { maximo, alContado: Math.ceil(total - maximo), cuotas, tasaAnual, primeraCuota: cuotaDe(maximo) };
}
