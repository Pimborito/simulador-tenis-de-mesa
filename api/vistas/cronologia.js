// "Cronología de la semana" (v0.69.0): las 21 franjas de la última semana jugada del jugador, cada una con lo que había puesto (`previsto`), lo
// que se hizo de verdad (`realizado`), por qué cambió si cambió (`motivos`, en el orden en que pasaron) y lo que costó o pagó esa franja. Sale de
// lo ya calculado (`partida.ultimaSemana.cronologia`, ver engine/carrera/cronologia.js); no cambia nada de la partida. Las franjas llevan el mismo
// `id` (año, semana, día y franja) que las sesiones de `entrenamientoDeLaSemana`, para unir las dos pantallas.

import { ACTIVIDADES, HOBBIES } from '../../data/actividades.js';
import { pesosEnPantalla } from './comun.js';

const dinero = (monto) => ({ valor: Math.round(monto), texto: pesosEnPantalla(monto) });

const TEXTO_DEL_MOTIVO = {
  ajuste: (detalle) => (detalle ? detalle[0].toUpperCase() + detalle.slice(1) : 'Ajuste de la plantilla'),
  changa: () => 'Semana de ajuste: dio una mano en el club',
  sinPlata: (detalle) => `No alcanzó la plata${detalle ? ` (${ACTIVIDADES[detalle]?.nombre ?? HOBBIES[detalle]?.nombre ?? detalle})` : ''}`,
  campamento: () => 'Campamento: ocupa la semana',
  curso: () => 'Módulo del curso de entrenadores',
  centroDeEuropa: () => 'En Mirandela los turnos los arma el centro',
  lesion: () => 'Lesionado: la franja pasó a descanso',
  sinProfe: () => 'El profe ya no puede darle la clase',
  edad: () => 'Todavía no tiene la edad mínima',
};

const textoDeLaActividad = (a) => (a.tipo === 'hobby' ? HOBBIES[a.hobby]?.nombre ?? 'Salida' : ACTIVIDADES[a.tipo]?.nombre ?? a.tipo);

const VACIA = { semana: null, franjas: [], totales: { gasto: dinero(0), ingreso: dinero(0), neto: dinero(0) }, aparte: { campamento: dinero(0), curso: dinero(0) }, resumen: { reemplazadas: 0 } };

export function vistaDeLaCronologia(partida) {
  const c = partida.ultimaSemana?.cronologia;
  if (!c) return VACIA;
  const franjas = c.franjas.map((f) => ({
    id: `${c.anio}-${c.semana}-${f.dia}-${f.franja}`, dia: f.dia, franja: f.franja,
    previsto: { ...f.previsto, texto: textoDeLaActividad(f.previsto) },
    realizado: { ...f.realizado, texto: textoDeLaActividad(f.realizado) },
    reemplazada: f.motivos.length > 0,
    motivos: f.motivos.map((m) => ({ clave: m.clave, texto: TEXTO_DEL_MOTIVO[m.clave]?.(m.detalle) ?? m.clave })),
    gasto: dinero(f.gasto), ingreso: dinero(f.ingreso),
  }));
  return {
    semana: { anio: c.anio, semana: c.semana },
    franjas,
    totales: { gasto: dinero(c.totales.gasto), ingreso: dinero(c.totales.ingreso), neto: dinero(c.totales.ingreso - c.totales.gasto) },
    aparte: { campamento: dinero(c.aparte.campamento), curso: dinero(c.aparte.curso) },
    resumen: { reemplazadas: franjas.filter((f) => f.reemplazada).length },
  };
}
