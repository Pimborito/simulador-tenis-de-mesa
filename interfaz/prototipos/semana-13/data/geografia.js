// Zonas geográficas con posición aproximada en km respecto del centro de CABA (x: este, y: norte).
// Las distancias son aproximadas por zonas, no por calles reales (aprobado el 10/12/2026).
// transporte: factor de comodidad del viaje (1 = normal, más alto = más lento).

export const ZONAS_GEO = {
  caba: { nombre: 'CABA', x: 0, y: 0, transporte: 0.9 },
  avellaneda: { nombre: 'Avellaneda', x: 5, y: -6, transporte: 1 },
  lanus: { nombre: 'Lanús', x: 2, y: -11, transporte: 1 },
  quilmes: { nombre: 'Quilmes', x: 12, y: -16, transporte: 1 },
  berazategui: { nombre: 'Berazategui', x: 18, y: -21, transporte: 1.1 },
  florencioVarela: { nombre: 'Florencio Varela', x: 12, y: -27, transporte: 1.2 },
  laPlata: { nombre: 'La Plata', x: 35, y: -45, transporte: 1.1 },
  lomasDeZamora: { nombre: 'Lomas de Zamora', x: -2, y: -15, transporte: 1 },
  laMatanza: { nombre: 'La Matanza', x: -14, y: -12, transporte: 1.15 },
  moron: { nombre: 'Morón', x: -18, y: -4, transporte: 1 },
  sanMartin: { nombre: 'San Martín', x: -10, y: 8, transporte: 1 },
  vicenteLopez: { nombre: 'Vicente López', x: -2, y: 12, transporte: 0.95 },
  sanIsidro: { nombre: 'San Isidro', x: -4, y: 20, transporte: 1 },
  tigre: { nombre: 'Tigre', x: -8, y: 30, transporte: 1.1 },
  escobar: { nombre: 'Escobar', x: -25, y: 45, transporte: 1.2 },
};

/** Distancia aproximada en km entre dos zonas. */
export function distanciaKm(zonaA, zonaB) {
  const a = ZONAS_GEO[zonaA];
  const b = ZONAS_GEO[zonaB];
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Viaje en franjas de tiempo y costo relativo (ida y vuelta).
 * Misma zona: no ocupa franja extra. Hasta ~15 km: media franja. Más lejos: una franja o más.
 */
export function costoViaje(zonaA, zonaB) {
  const km = distanciaKm(zonaA, zonaB);
  const factor = (ZONAS_GEO[zonaA].transporte + ZONAS_GEO[zonaB].transporte) / 2;
  const kmEfectivos = km * factor;
  return {
    km: Math.round(km),
    franjas: kmEfectivos < 6 ? 0 : kmEfectivos < 18 ? 0.5 : kmEfectivos < 35 ? 1 : 1.5,
    cansancio: Math.round(kmEfectivos / 4),
    costo: Math.round(kmEfectivos / 5),
  };
}
