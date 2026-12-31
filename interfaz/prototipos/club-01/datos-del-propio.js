// El club propio, antes de tenerlo (la pestaña «Uno mío»): qué le falta, fundar uno y las academias en venta, y cómo queda la plata. Funciones puras.

import { escudoDe } from '../comun/escudo.js';

const FALTA = {
  rol: () => 'Todavía sos ayudante',
  semanasEnElRol: ({ actual, pide }) => `Llevás ${actual} de ${pide} semanas`,
  prestigio: ({ actual, pide }) => `Tenés ${String(actual).replace('.', ',')} y piden ${pide}`,
  curso: () => 'Te falta hacerlo',
};

/** Lo que cambia la plata según lo elegido: cuánto pone él, cuánto el banco y cuánto queda debiendo al dueño anterior. */
export function cuentaDelClubPropio({ costo, saldo, maximoDePrestamo, alVendedor = 0 }, { banco = 'nada', extra = 0 }) {
  const deMas = Math.round(costo * extra); const total = costo - alVendedor + deMas;
  const tope = Math.min(maximoDePrestamo, total);
  const prestamo = banco === 'todo' ? tope : banco === 'mitad' ? Math.floor(tope / 2) : 0;
  const aporte = total - prestamo;
  return { costo, prestamo, aporte, alVendedor, deMas, faltan: Math.max(0, aporte - Math.floor(saldo)), queda: saldo - aporte };
}

const enVentaALaVista = (c) => ({
  id: c.id, nombre: c.nombre, identidad: c.identidad, escudo: escudoDe(c.id, c.nombre, c.identidad), zona: c.zona, nivel: c.nivel, mesas: c.mesas,
  estadoDeMesas: c.condicionDeMesas, socios: c.socios, profes: c.profes, deja: c.dejaPorSemana, precio: c.precio.valor, enCuotas: {
    maximo: c.enCuotas.maximo.valor, cuotas: c.enCuotas.cuotas, primera: c.enCuotas.primeraCuota.valor,
  },
});

/** Lo de la pestaña. Con club propio no está. */
export function propioALaVista({ club, deja, saldo }) {
  if (club.tiene) return { hay: false };
  const falta = club.requisitos.filter((r) => !r.cumple);
  return {
    hay: true, puede: club.puedeTener, motivo: club.motivoDeNo, deja,
    requisitos: club.requisitos.map((r) => ({ texto: r.texto, cumple: r.cumple, falta: r.cumple ? '' : FALTA[r.clave](r) })),
    saldo, maximoDePrestamo: club.maximoDePrestamo.valor,
    mesas: club.fundar?.mesas, alumnos: club.fundar?.alumnosQueLoSiguen,
    zonas: club.puedeTener ? club.fundar.zonas.map((z) => ({ clave: z.clave, nombre: z.nombre, costos: Object.fromEntries(Object.entries(z.costoPorMesas).map(([m, c]) => [m, c.valor])) })) : [],
    enVenta: club.puedeTener ? [...club.enVenta].sort((a, b) => a.precio.valor - b.precio.valor).map(enVentaALaVista) : [],
    desde: club.puedeTener ? Math.min(...club.fundar.zonas.map((z) => z.costoPorMesas[club.fundar.mesas.minimo].valor)) : null,
  };
}
