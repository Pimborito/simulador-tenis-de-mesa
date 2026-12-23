// Con qué se arman el escudo y la camiseta de los clubes que no son del catálogo: los que funda el usuario y los que nacen en la partida (v0.107.0). Los 21 del catálogo tienen
// los suyos, dibujados. Las piezas las aprobó Román el 23/12/2026; cómo se dibuja cada una está en interfaz/prototipos/comun/identidad/, con las mismas claves.

export const FORMAS = {
  clasico: 'Clásico', hombros: 'Con hombros', redondo: 'Redondo', ovalo: 'Óvalo', rombo: 'Rombo', hexagono: 'Hexágono', octogono: 'Octógono', cuadrado: 'Cuadrado', banderin: 'Banderín', estandarte: 'Estandarte',
};
export const FONDOS = { liso: 'Liso', mitades: 'Mitades', jefe: 'Franja arriba', banda: 'Banda', bastones: 'Bastones', cuartos: 'Cuartos', base: 'Base' };
export const DIBUJOS = {
  pelota: 'Pelota', paleta: 'Paleta', paletas: 'Paletas', estrella: 'Estrella', rayo: 'Rayo', corona: 'Corona', sol: 'Sol', montanias: 'Montañas', olas: 'Olas', arbol: 'Árbol', torre: 'Torre', ancla: 'Ancla',
  zorro: 'Zorro', buho: 'Búho', toro: 'Toro', aguila: 'Águila',
};
export const PATRONES = {
  lisa: 'Lisa', bastones: 'Bastones', finas: 'Rayas finas', aros: 'Aros', banda: 'Banda', faja: 'Faja', mitades: 'Mitades', cuartos: 'Cuartos', uve: 'En V', mangas: 'Mangas', costados: 'Costados', rayo: 'Rayo',
};
export const COLORES = {
  bordo: ['Bordó', '#7a1532'], rojo: ['Rojo', '#c81f2e'], naranja: ['Naranja', '#f0701c'], ambar: ['Ámbar', '#f4b52e'], lima: ['Lima', '#b8dc3a'], verde: ['Verde', '#1f7a43'], pino: ['Verde pino', '#12472f'],
  turquesa: ['Turquesa', '#1fae9f'], petroleo: ['Petróleo', '#0f4c57'], celeste: ['Celeste', '#6db3e6'], azul: ['Azul', '#1f49b0'], marino: ['Azul marino', '#17254f'], violeta: ['Violeta', '#5b2d91'],
  rosa: ['Rosa', '#e2598f'], grafito: ['Grafito', '#2b2f38'], marfil: ['Marfil', '#f5ecd7'],
};
export const SOLO_DE_DETALLE = ['marfil']; // solo pueden ir de tercer color
export const DISTANCIA_ENTRE_COLORES = 124; // más cerca que esto, dos colores juntos se confunden
export const INICIALES = { maximo: 3, chanceAlAzar: 0.25, palabrasQueNoCuentan: ['de', 'del', 'la', 'las', 'el', 'los', 'y'] };
