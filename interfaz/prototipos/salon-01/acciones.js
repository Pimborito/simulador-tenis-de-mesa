// Los toques de las fichas del salón. Lo del local se anota para la semana (viaja entero en `decisiones.club`); lo del centro de alto rendimiento se hace en el momento.

/** @returns {Record<string, Function>} la acción `salon:que:valor` y el `confirmar` que cierra una pregunta */
export function accionesDelSalon({ estado: s, dibujar, decir, mandar, decidirEnElClub }) {
  const puesto = (que, vacio) => s.datos.elClub.decisionesPuestas?.[que] ?? vacio;
  const con = (que, id) => [que, [...puesto(que, []), id]];
  const sin = (que, id) => [que, puesto(que, []).filter((x) => x !== id)];
  const mas = (que, paso) => [que, Math.max(0, puesto(que, 0) + (paso === 'mas' ? 1 : -1))];

  /** Lo del local: cada uno da qué decisión cambia y a qué. */
  const DEL_LOCAL = {
    mejorar: (id) => con('mejorar', id), nomejorar: (id) => sin('mejorar', id),
    renovar: (id) => con('renovarMejoras', id), norenovar: (id) => sin('renovarMejoras', id),
    vender: (id) => con('venderMejoras', id), novender: (id) => sin('venderMejoras', id),
    mesas: (paso) => mas('mesas', paso), torneo: (paso) => mas('mesasDeTorneo', paso), 'vender-mesas': (paso) => mas('venderMesas', paso),
    renovarmesas: (v) => ['renovarMesas', v === 'si'], financiar: (v) => ['financiar', v === 'si'],
  };
  /** Lo del centro: el mensaje, lo que lleva y lo que se dice. */
  const DEL_CENTRO = {
    'abrir-centro': (tipo) => ['abrirAltoRendimiento', { entrenador: tipo }, 'Empezó la obra del centro.'],
    entrenador: (tipo) => ['entrenadorDeAltoRendimiento', { entrenador: tipo }, 'Cambiaste de entrenador.'],
    fijo: (id, entra) => ['alumnoDeAltoRendimiento', { id, entra: entra === 'si' }, entra === 'si' ? 'Entra desde esta semana.' : 'Salió del centro.'],
    clinica: (id, entra) => ['clinicaDeAltoRendimiento', { id, entra: entra === 'si' }, entra === 'si' ? 'Anotado en la clínica.' : 'Lo sacaste de la clínica.'],
    'cerrar-centro': () => ['cerrarAltoRendimiento', {}, 'El centro quedó cerrado.'],
  };

  return {
    confirmar() { s.confirma = null; dibujar(); },
    async salon(cual) {
      const [que, ...resto] = cual.split(':'); decir('');
      if (que === 'preguntar') { s.confirma = resto[0]; dibujar(); document.querySelector('#de-cerca .seguro')?.scrollIntoView({ block: 'nearest' }); return; }
      if (DEL_CENTRO[que]) { await mandar(...DEL_CENTRO[que](...resto)); return; }
      const [clave, valor] = DEL_LOCAL[que](resto.join(':'));
      const club = decidirEnElClub(s.datos.elClub, clave, valor);
      await mandar('decidir', { decision: { club } }, Object.hasOwn(club, clave) ? 'Anotado para esta semana.' : 'Quedó como estaba.');
    },
  };
}
