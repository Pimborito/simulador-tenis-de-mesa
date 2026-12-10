// Clubes del mundo del juego.
// Se usan nombres reales (decisión del 10/12/2026). Los marcados provisorio: true son lugares
// a reemplazar por clubes reales cuando se releven (pendiente en el registro del proyecto).
// nivel: calidad general del club (0 a 100): mesas, grupo de entrenamiento, organización.

export const CLUBES = [
  { id: 'tmr', nombre: 'TMR Berazategui', zona: 'berazategui', nivel: 55, mesas: 6, provisorio: false },
  { id: 'prov-caba-1', nombre: 'Club CABA 1 (provisorio)', zona: 'caba', nivel: 75, mesas: 10, provisorio: true },
  { id: 'prov-caba-2', nombre: 'Club CABA 2 (provisorio)', zona: 'caba', nivel: 50, mesas: 5, provisorio: true },
  { id: 'prov-avellaneda', nombre: 'Club Avellaneda (provisorio)', zona: 'avellaneda', nivel: 60, mesas: 6, provisorio: true },
  { id: 'prov-lanus', nombre: 'Club Lanús (provisorio)', zona: 'lanus', nivel: 45, mesas: 4, provisorio: true },
  { id: 'prov-quilmes', nombre: 'Club Quilmes (provisorio)', zona: 'quilmes', nivel: 50, mesas: 5, provisorio: true },
  { id: 'prov-varela', nombre: 'Club Florencio Varela (provisorio)', zona: 'florencioVarela', nivel: 35, mesas: 3, provisorio: true },
  { id: 'prov-laplata', nombre: 'Club La Plata (provisorio)', zona: 'laPlata', nivel: 70, mesas: 8, provisorio: true },
  { id: 'prov-lomas', nombre: 'Club Lomas (provisorio)', zona: 'lomasDeZamora', nivel: 45, mesas: 4, provisorio: true },
  { id: 'prov-matanza', nombre: 'Club La Matanza (provisorio)', zona: 'laMatanza', nivel: 40, mesas: 4, provisorio: true },
  { id: 'prov-moron', nombre: 'Club Morón (provisorio)', zona: 'moron', nivel: 55, mesas: 6, provisorio: true },
  { id: 'prov-sanmartin', nombre: 'Club San Martín (provisorio)', zona: 'sanMartin', nivel: 50, mesas: 5, provisorio: true },
  { id: 'prov-vlopez', nombre: 'Club Vicente López (provisorio)', zona: 'vicenteLopez', nivel: 65, mesas: 8, provisorio: true },
  { id: 'prov-sanisidro', nombre: 'Club San Isidro (provisorio)', zona: 'sanIsidro', nivel: 60, mesas: 6, provisorio: true },
  { id: 'prov-tigre', nombre: 'Club Tigre (provisorio)', zona: 'tigre', nivel: 40, mesas: 4, provisorio: true },
];

// Perfiles de profes: especialidad y carácter. Los profes concretos los genera engine/mundo.js.
export const ESPECIALIDADES_PROFE = {
  tecnica: { nombre: 'Técnica', categoria: 'tecnico' },
  fisico: { nombre: 'Físico', categoria: 'fisico' },
  tactica: { nombre: 'Táctica', atributos: ['lecturaTactica', 'saque', 'recepcion'] },
  cabeza: { nombre: 'Cabeza', categoria: 'mental' },
};

export const CARACTERES_PROFE = {
  exigente: { nombre: 'Exigente', mejora: 1.1, estres: 1.3 },
  contenedor: { nombre: 'Contenedor', mejora: 0.95, estres: 0.7 },
  equilibrado: { nombre: 'Equilibrado', mejora: 1, estres: 1 },
};
