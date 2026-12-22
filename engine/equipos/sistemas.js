// Consultas sobre los sistemas de las series (data/series.js).

import { SISTEMAS } from '../../data/series.js';

export const tieneDobles = (sistema) => SISTEMAS[sistema].partidos.some((p) => p.tipo === 'dobles');
