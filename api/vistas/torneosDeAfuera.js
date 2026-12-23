// Los torneos de afuera del jugador (v0.89.0): los que vienen, con lo que cuestan, si puede entrar y si ya está anotado. Las reglas están en
// engine/carrera/torneosDeAfuera.js.

import { CONTINENTES, SELECCIONES_AMERICA, ARGENTINA } from '../../data/internacional/paises.js';
import { TIPOS_EVENTO } from '../../data/calendario.js';
import { puedeJugarAfuera, proximosTorneosDeAfuera } from '../../engine/carrera/torneosDeAfuera.js';
import { NOMBRE_DE_LISTA } from './categorias.js';
import { fechaDeLaSemana, pesosEnPantalla } from './comun.js';

/** Las otras competencias a las que ya se anotó esta semana: si entra al de afuera, no las juega. */
function loQueSePierde(decisiones) {
  return Object.entries(decisiones.inscripciones ?? {}).filter(([clave, valor]) => valor && clave !== 'internacional' && (TIPOS_EVENTO[clave] || clave === 'tmt')).map(([clave]) => TIPOS_EVENTO[clave]?.nombre ?? 'TMT');
}

/** Un torneo de afuera como se ve en las pantallas (ver torneosDeSuEdad): cuál es, cuándo, dónde y la chance de entrar en cada categoría. */
export const torneoDeAfueraPublico = ({ torneo, anio, faltan, categorias }) => ({
  id: torneo.id, nombre: torneo.nombre, tipo: torneo.tipo, juvenil: torneo.juvenil, rankingMaximo: torneo.rankingMaximo, faltan, estaSemana: faltan === 0, cuando: fechaDeLaSemana({ anio, semana: torneo.semana }),
  lugar: { ciudad: torneo.ciudad, pais: torneo.pais === 'argentina' ? ARGENTINA.nombre : SELECCIONES_AMERICA[torneo.pais]?.nombre ?? null, continente: CONTINENTES[torneo.sede].nombre, enArgentina: torneo.pais === 'argentina' },
  categorias: categorias.map((c) => ({ clave: c.lista, nombre: NOMBRE_DE_LISTA[c.lista], puestoMundial: c.puesto, entrada: c.entrada })),
});

export function vistaDeTorneosDeAfuera(partida, decisiones = {}) {
  const { mundo, economia } = partida;
  const { ok, motivo = null } = puedeJugarAfuera(partida);
  const torneos = proximosTorneosDeAfuera(partida, decisiones).map(({ costo, anotado, motivo: porQueNo, ...torneo }) => ({
    ...torneoDeAfueraPublico(torneo),
    costo: { valor: Math.round(costo.monto), texto: pesosEnPantalla(costo.monto) }, pagaLaFederacion: costo.pagaLaFederacion, alcanza: economia.saldo >= costo.monto,
    anotado, puedeAnotarse: !porQueNo && !anotado, motivo: porQueNo,
  }));
  return { semana: mundo.semana, disponible: ok, motivo, anotado: torneos.find((t) => t.anotado)?.id ?? null, sePierde: loQueSePierde(decisiones), torneos };
}
