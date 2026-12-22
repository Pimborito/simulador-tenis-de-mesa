// Grand Slam Todo Competidor (reglamento de FeTeMBA de junio 2026, que pasó el usuario el 10/12/2026).
// No se separa por categoría: los inscriptos se ordenan por ranking y cada uno arranca en una instancia
// según su división. En cada instancia hay zonas de 4 (en Pre-Qually puede haber de 3): el 1ro sube a
// la instancia siguiente, el 2do y el 3ro juegan la llave de su instancia y el 4to queda eliminado.
// En Elite, los 1ros juegan la llave Elite A (al mejor de 7 desde semifinales) y los 2dos y 3ros la
// llave Elite B. Es un juego: los cortes "aproximados" del reglamento se simplifican (ver abajo).

// Instancias, de la primera a la última. `divisiones`: dónde arranca cada división (el reglamento da
// rangos que se superponen; en el juego cada división tiene una sola instancia de arranque, y los
// cortes se corren para que las zonas queden de 4). `divisionReferencia`: para el desempate del
// ranking, un resultado en esa instancia vale como uno en esa división.
export const INSTANCIAS_GRAN_SLAM = [
  { clave: 'preQually', nombre: 'Pre-Qually', divisiones: ['sexta', 'septima', 'octava'], divisionReferencia: 'sexta' },
  { clave: 'qually', nombre: 'Qually', divisiones: ['cuarta', 'quinta'], divisionReferencia: 'cuarta' },
  { clave: 'challenger', nombre: 'Challenger', divisiones: ['tercera'], divisionReferencia: 'tercera' },
  { clave: 'campeonato', nombre: 'Campeonato', divisiones: ['primera', 'segunda'], divisionReferencia: 'primera' },
  { clave: 'elite', nombre: 'Elite', divisiones: ['honor'], divisionReferencia: 'honor' },
];

export const JUGADORES_POR_ZONA = 4;
// Llave Elite A al mejor de 7 desde semifinales (4 jugadores).
export const ELITE_A_MEJOR_DE_7_DESDE = 4;
// Nivel del campeón de la llave Elite B en la escala de la Carrera de Campeones (sigue a la Elite A).
export const NIVEL_CAMPEON_ELITE_B = 6;
