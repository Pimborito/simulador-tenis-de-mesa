// Los toques de «La caja» y «Socios»: cada uno cambia lo anotado para la semana en el club y lo manda entero. Se hace cuando pasa la semana.

import { decidirEnElClub } from './datos-del-manejo.js';

/** @returns {Record<string, Function>} la acción `club:que:valor` */
export function accionesDelManejo({ estado: s, decir, mandar }) {
  /** Cada uno da qué decisión cambia y a qué, o nada si no se puede (y lo dice). */
  const PEDIDO = {
    sueldo: (v) => ['parteDelSueldo', Number(v)],
    aportar: (v) => ['aportar', Number(v)],
    retirar: (v) => ['retirar', v === 'todo' ? v : Number(v)],
    prestamo: (v) => ['prestamo', Number(v)],
    salir: (v) => ['salir', v === 'no' ? null : v],
    cuota: (v) => ['cuotaFactor', Number(v)],
    publicar: (v) => ['publicar', Number(v)],
    inscripcion(cual) {
      const { liga, copa } = s.datos.socios.inscripciones; const hoy = { liga, copa };
      return ['inscripciones', { ...hoy, [cual]: !hoy[cual] }];
    },
    turno(cual) {
      const [dia, franja] = cual.split('-'); const { elegidos, minimo, maximo } = s.datos.socios.turnos;
      const otros = elegidos.filter((t) => t.dia !== dia || t.franja !== franja);
      const turnos = otros.length < elegidos.length ? otros : [...elegidos, { dia, franja }];
      if (turnos.length < minimo) { decir(`El club abre por lo menos ${minimo} turnos.`, true); return null; }
      if (turnos.length > maximo) { decir(`El club abre como mucho ${maximo} turnos: sacá uno primero.`, true); return null; }
      return ['turnos', turnos];
    },
  };
  return {
    async club(cual) {
      const [que, ...resto] = cual.split(':'); decir(''); s.confirma = null;
      const pedido = PEDIDO[que](resto.join(':'));
      if (!pedido) return;
      const club = decidirEnElClub(s.datos.elClub, ...pedido);
      await mandar('decidir', { decision: { club } }, Object.hasOwn(club, pedido[0]) ? 'Anotado para esta semana.' : 'Quedó como estaba.');
    },
  };
}
