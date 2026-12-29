// La beca de proyección (v0.159.0): la que le paga viajes afuera al titular de la Selección que se destaca, para que un chico de una familia con poca
// plata no quede trabado. Con estos números la gana cerca de uno de cada tres titulares de hasta 21 años. Se gana con algo que se ve y que no cuesta plata, dura un año y se renueva si sigue rindiendo. La usa engine/carrera/becaDeProyeccion.js.

export const BECA_DE_PROYECCION = {
  edadMaxima: 21,
  semanas: 52,
  viajes: 4, // afuera, por año de beca
  fueraDeAmerica: 1, // de esos, cuántos pueden ser a otro continente
  /** Hasta dónde hay que llegar (1 campeón, 2 final) en el continental o en el WTT juvenil de la Argentina. */
  podio: 2,
  torneosJuveniles: ['youthContender', 'youthStarContender'],
  /** Hasta qué puesto del ranking mundial de la categoría se considera que está bien arriba. */
  ranking: { sub15: 20, sub17: 20, sub19: 20, mayores: 100 },
  meritos: {
    continental: 'la final de {torneo}',
    wtt: 'la final de {torneo}',
    ranking: 'estar {puesto}º del ranking mundial {categoria}',
  },
  categorias: { sub15: 'Sub-15', sub17: 'Sub-17', sub19: 'Sub-19', mayores: 'de Mayores' },
  avisos: {
    ganada: 'Ganaste la beca de proyección por {motivo}: te paga hasta {viajes} viajes a torneos afuera en el año, {lejos} fuera de América.',
    renovada: 'Te renovaron la beca de proyección por {motivo}.',
    perdida: 'Se terminó tu beca de proyección y no se renovó.',
  },
};
