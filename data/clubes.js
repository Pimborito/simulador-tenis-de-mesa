// Clubes del mundo del juego: 21 clubes con nombre inventado (v0.97.0; las identidades las aprobó el usuario, ver
// interfaz/prototipos/identidad-clubes/). El tamaño y el nivel de cada uno se midieron sobre la Liga de Equipos del 2° semestre de 2026.
// El `id` es interno: no se muestra ni cambia, porque lo usan las partidas guardadas. La zona es la del partido (todos los de la Ciudad van a CABA).
// nivel (0 a 100): calidad general del club, sale del ranking de sus 6 mejores jugadores en la Liga.
// mesas: tamaño del club, sale de la cantidad de jugadores que anotó en la Liga (uno cada 6, mínimo 4).
// zonaCopa: zona geográfica de la Copa de Clubes (la real de 2026; los de la Zona Centro, que en el juego no
// existe, y los que no se anotaron en 2026 van a la zona más cercana). copa: 'habitual' si jugó la Copa de
// Clubes 2026, 'ocasional' si no (se anota algunos años; ver INSCRIPCION_COPA).

export const CLUBES = [
  { id: 'astros', nombre: 'Horizonte', zona: 'caba', nivel: 56, mesas: 11, zonaCopa: 'norte', copa: 'habitual' },
  { id: 'alvear', nombre: 'Club Social y Deportivo Pasaje', zona: 'caba', nivel: 78, mesas: 9, zonaCopa: 'oeste', copa: 'habitual' },
  { id: 'versailles', nombre: 'Club Social y Deportivo Senderos', zona: 'caba', nivel: 70, mesas: 12, zonaCopa: 'oeste', copa: 'habitual' },
  { id: 'yabrudense', nombre: 'Puente Tenis de Mesa', zona: 'caba', nivel: 81, mesas: 8, zonaCopa: 'sur', copa: 'habitual' },
  { id: 'tmr', nombre: 'Club Deportivo Berazategui', zona: 'berazategui', nivel: 77, mesas: 8, zonaCopa: 'sur', copa: 'habitual' },
  { id: 'banco-nacion', nombre: 'Cumbre', zona: 'vicenteLopez', nivel: 59, mesas: 8, zonaCopa: 'norte', copa: 'habitual' },
  { id: 'fenix', nombre: 'Impulso', zona: 'caba', nivel: 69, mesas: 8, zonaCopa: 'oeste', copa: 'habitual' },
  { id: 'gtm', nombre: 'Remanso', zona: 'escobar', nivel: 80, mesas: 9, zonaCopa: 'norte', copa: 'habitual' },
  { id: 'river', nombre: 'Atlético Ribera', zona: 'caba', nivel: 85, mesas: 7, zonaCopa: 'norte', copa: 'habitual' },
  { id: 'spin', nombre: 'Espiral Tenis de Mesa', zona: 'caba', nivel: 47, mesas: 8, zonaCopa: 'sur', copa: 'habitual' },
  { id: 'tomodachi', nombre: 'Encuentro', zona: 'laMatanza', nivel: 43, mesas: 6, zonaCopa: 'oeste', copa: 'habitual' },
  { id: 'la-legion', nombre: 'Centella', zona: 'caba', nivel: 41, mesas: 8, zonaCopa: 'sur', copa: 'ocasional' },
  { id: 'atlanta', nombre: 'Club Social Laureles', zona: 'caba', nivel: 52, mesas: 6, zonaCopa: 'oeste', copa: 'habitual' },
  { id: 'jorge-newbery', nombre: 'Social Los Tejados', zona: 'avellaneda', nivel: 53, mesas: 6, zonaCopa: 'sur', copa: 'habitual' },
  { id: 'nikkei', nombre: 'Nexo Tenis de Mesa', zona: 'vicenteLopez', nivel: 57, mesas: 5, zonaCopa: 'norte', copa: 'ocasional' },
  { id: 'porteno', nombre: 'Barrilete', zona: 'caba', nivel: 49, mesas: 4, zonaCopa: 'norte', copa: 'ocasional' },
  { id: 'san-lorenzo', nombre: 'Club Atlético Albor', zona: 'caba', nivel: 66, mesas: 5, zonaCopa: 'sur', copa: 'habitual' },
  { id: 'studio', nombre: 'Corte Oeste', zona: 'moron', nivel: 40, mesas: 5, zonaCopa: 'oeste', copa: 'ocasional' },
  { id: 'bar-nte', nombre: 'Faro Tenis de Mesa', zona: 'caba', nivel: 78, mesas: 5, zonaCopa: 'norte', copa: 'habitual' },
  { id: 'ferro', nombre: 'Unión del Andén', zona: 'caba', nivel: 70, mesas: 5, zonaCopa: 'sur', copa: 'habitual' },
  { id: 'aguero', nombre: 'Trama Tenis de Mesa', zona: 'moron', nivel: 56, mesas: 4, zonaCopa: 'oeste', copa: 'habitual' },
];

// Clubes institucionales (v0.30): el mundo nunca los cierra por su cuenta (con socios, estatuto y comisión directiva, o
// el club de Berazategui). Los demás son privados: pueden perder socios y cerrar, y nacen academias nuevas
// (engine/vidaDeClubes.js). Que sea institucional no es lo mismo que no estar en venta (ver CLUBES_EN_VENTA en data/club.js).
export const CLUBES_INSTITUCIONALES = ['river', 'san-lorenzo', 'ferro', 'banco-nacion', 'atlanta', 'jorge-newbery', 'alvear', 'yabrudense', 'versailles', 'tmr'];

// Nombres de las academias que nacen: tipo + nombre, todos inventados (nunca de un club real).
export const NOMBRES_DE_CLUBES_NUEVOS = {
  tipos: ['Academia', 'Club', 'Escuela', 'Centro', 'Ping Club'],
  nombres: [
    'Tres Ases', 'Efecto Sur', 'Top Spin Oeste', 'Paleta Dorada', 'Revés Cruzado', 'La Red', 'Match Point', 'Cuatro Vientos',
    'Los Pinos', 'Pelota Blanca', 'Smash', 'Loop Norte', 'Saque Corto', 'Zona Libre', 'Al Borde', 'El Contraataque',
    'Mesa Verde', 'Bloqueo', 'Punto de Oro', 'Ritmo Sur', 'La Barrera', 'Nuevo Horizonte', 'Doble Falta', 'Mano Firme',
    'Raqueta Roja', 'Efecto Mariposa', 'Giro Largo', 'El Remate', 'Cancha Chica', 'Pase Directo',
  ],
};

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

// Reparto del mundo inicial (decisión del 10/12/2026): los jugadores ya formados (desde esta edad) van con
// más chance a los clubes de nivel alto cuanto mejores son, sin que sea fijo (un club chico puede tener
// alguna figura). Peso de cada club = mesas × e^(intensidad × (percentil del jugador − 0,5) × (nivel del club
// llevado de 0 a 1 − 0,5)). Los chicos y los que empiezan cada año se reparten solo por el tamaño del club.
export const REPARTO_POR_NIVEL = { edadMinima: 14, intensidad: 6, nivelMinimo: 40, nivelMaximo: 85 };
