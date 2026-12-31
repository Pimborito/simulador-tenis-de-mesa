// Los toques de «El equipo» que no quedan anotados para la semana (esos van con los del club, en `acciones-del-manejo.js`): el nivel del profe
// que se va a pedir y su propio equipo, que cambia en el momento.

/** @returns {Record<string, Function>} */
export function accionesDelEquipo({ estado: s, dibujar, decir, mandar }) {
  return {
    nivel(cual) { s.nivelDeProfe = Number(cual); decir(''); dibujar(); },
    equipoPropio(cual) {
      const [puesto, que] = cual.split(':'); const contratar = que === 'si';
      return mandar('equipoPropio', { puesto, contratar }, contratar ? 'Ya trabaja con vos.' : 'Ya no trabaja con vos.');
    },
  };
}
