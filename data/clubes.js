// Clubes del mundo del juego: los 21 clubes reales con 5 equipos o más en la Liga de Equipos del 2° semestre
// de 2026 (decisión del 10/12/2026). Dirección: listado de clubes de FeTeMBA. La zona es la del partido
// (todos los de la Ciudad van a CABA).
// nivel (0 a 100): calidad general del club, sale del ranking de sus 6 mejores jugadores en la Liga.
// mesas: tamaño del club, sale de la cantidad de jugadores que anotó en la Liga (uno cada 6, mínimo 4).

export const CLUBES = [
  { id: 'astros', nombre: 'Astros Tenis de Mesa', zona: 'caba', nivel: 56, mesas: 11, direccion: 'Loyola 828, Villa Crespo' },
  { id: 'alvear', nombre: 'Alvear Club', zona: 'caba', nivel: 78, mesas: 9, direccion: 'José E. Rodó 4190, CABA' },
  { id: 'versailles', nombre: 'Ateneo de Versailles', zona: 'caba', nivel: 70, mesas: 12, direccion: 'Roma 950, Versailles' },
  { id: 'yabrudense', nombre: 'Asociación Yabrudense', zona: 'caba', nivel: 81, mesas: 8, direccion: 'Alberti 1541, CABA' },
  { id: 'tmr', nombre: 'TMR Berazategui', zona: 'berazategui', nivel: 77, mesas: 8, direccion: 'Calle 3 Nº 96, Berazategui' },
  { id: 'banco-nacion', nombre: 'Banco Nación', zona: 'vicenteLopez', nivel: 59, mesas: 8, direccion: 'Zufriategui 1251, Vicente López' },
  { id: 'fenix', nombre: 'Fénix', zona: 'caba', nivel: 69, mesas: 8, direccion: 'Vallejos 4516, Devoto' },
  { id: 'gtm', nombre: 'GTM', zona: 'escobar', nivel: 80, mesas: 9, direccion: 'Tapia de Cruz 1280, Belén de Escobar' },
  { id: 'river', nombre: 'River Plate', zona: 'caba', nivel: 85, mesas: 7, direccion: 'Figueroa Alcorta 7597, CABA' },
  { id: 'spin', nombre: 'Spin TDM', zona: 'caba', nivel: 47, mesas: 8, direccion: 'Antezana 340, Villa Crespo' },
  { id: 'tomodachi', nombre: 'Tomodachi', zona: 'laMatanza', nivel: 43, mesas: 6, direccion: 'Julio A. Roca 824, Ramos Mejía' },
  { id: 'la-legion', nombre: 'La Legión TDM', zona: 'caba', nivel: 41, mesas: 8, direccion: 'Pasco 1358, CABA' },
  { id: 'atlanta', nombre: 'Atlanta', zona: 'caba', nivel: 52, mesas: 6, direccion: 'Humboldt 370, Villa Crespo' },
  { id: 'jorge-newbery', nombre: 'Jorge Newbery TDM', zona: 'avellaneda', nivel: 53, mesas: 6, direccion: 'Bragado 5670, Wilde' },
  { id: 'nikkei', nombre: 'Nikkei TDM', zona: 'vicenteLopez', nivel: 57, mesas: 5, direccion: 'Madero 1669, Vicente López' },
  { id: 'porteno', nombre: 'Porteño de TDM', zona: 'caba', nivel: 49, mesas: 4, direccion: 'Niceto Vega 4762, Palermo' },
  { id: 'san-lorenzo', nombre: 'San Lorenzo', zona: 'caba', nivel: 66, mesas: 5, direccion: 'Av. La Plata 1782, Boedo' },
  { id: 'studio', nombre: 'Studio Ping Pong', zona: 'moron', nivel: 40, mesas: 5, direccion: 'Fasola 701, Haedo' },
  { id: 'bar-nte', nombre: 'Bar Ping Pong NTE', zona: 'caba', nivel: 78, mesas: 5, direccion: 'Teodoro García 2655, Colegiales' },
  { id: 'ferro', nombre: 'Ferro Carril Oeste', zona: 'caba', nivel: 70, mesas: 5, direccion: 'García Lorca 350, CABA' },
  { id: 'aguero', nombre: 'Intendente Agüero', zona: 'moron', nivel: 56, mesas: 4, direccion: 'Ozanam 1875, Morón' },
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
