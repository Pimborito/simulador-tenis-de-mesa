// Los equipos de las ligas de Europa: el nombre es el de verdad; el escudo y la camiseta son inventados, con las piezas de los clubes nuevos (`comun/identidad/`). Acá se sabe también dónde juega hoy el jugador.

/** Donde vive y entrena el que se va a Europa. */
export const CENTRO = 'CTM Mirandela';

// forma, fondo y dibujo del escudo, patrón de la camiseta y los tres colores (los mismos para los dos).
const PROPIAS = {
  'CTM Mirandela': ['hombros', 'base', 'torre', 'uve', ['petroleo', 'turquesa', 'ambar']], 'Sporting CP': ['clasico', 'mitades', 'estrella', 'mitades', ['violeta', 'marino', 'ambar']],
  'GDCS Juncal': ['redondo', 'banda', 'zorro', 'banda', ['naranja', 'marino', 'marfil']], 'CD São Roque': ['octogono', 'jefe', 'sol', 'faja', ['azul', 'rojo', 'ambar']],
  'CD 1.º de Maio': ['hexagono', 'cuartos', 'rayo', 'cuartos', ['rojo', 'grafito', 'marfil']], 'AD Galomar': ['ovalo', 'base', 'ancla', 'aros', ['celeste', 'marino', 'marfil']],
  'CCR Arrabães': ['estandarte', 'jefe', 'montanias', 'costados', ['pino', 'naranja', 'marfil']], 'AR Novelense': ['cuadrado', 'bastones', 'buho', 'bastones', ['grafito', 'violeta', 'ambar']],
  'SPO Rouen': ['clasico', 'banda', 'corona', 'banda', ['bordo', 'grafito', 'ambar']], 'GV Hennebont TT': ['redondo', 'base', 'olas', 'mangas', ['naranja', 'petroleo', 'marfil']],
  'Alliance Nîmes-Montpellier': ['hombros', 'cuartos', 'toro', 'mitades', ['pino', 'bordo', 'ambar']], 'AS Pontoise-Cergy TT': ['hexagono', 'bastones', 'aguila', 'finas', ['violeta', 'turquesa', 'marfil']],
  'Chartres ASTT': ['octogono', 'mitades', 'arbol', 'costados', ['verde', 'marino', 'ambar']], 'Les Loups d’Angers': ['rombo', 'liso', 'rayo', 'rayo', ['marino', 'turquesa', 'lima']],
  'Metz TT': ['estandarte', 'base', 'paletas', 'faja', ['azul', 'naranja', 'marfil']], 'TT Saint-Quentin': ['ovalo', 'jefe', 'estrella', 'uve', ['turquesa', 'bordo', 'marfil']], 'TT Lys-lez-Lannoy': ['cuadrado', 'cuartos', 'corona', 'cuartos', ['rosa', 'marino', 'marfil']],
};
// Los que el motor llama por su ciudad ("Equipo de Oporto"): sale de una combinación de estas tres listas, siempre la misma para la misma ciudad.
const ESCUDOS = [['clasico', 'bastones', 'ancla'], ['redondo', 'mitades', 'sol'], ['hexagono', 'jefe', 'aguila'], ['hombros', 'banda', 'olas'], ['octogono', 'cuartos', 'pelota'], ['estandarte', 'jefe', 'corona'], ['ovalo', 'liso', 'toro'], ['cuadrado', 'base', 'montanias'], ['clasico', 'jefe', 'buho'], ['redondo', 'cuartos', 'arbol'], ['hexagono', 'mitades', 'torre'], ['hombros', 'cuartos', 'estrella'], ['octogono', 'banda', 'zorro']];
const CAMISETAS = ['lisa', 'bastones', 'finas', 'aros', 'banda', 'faja', 'mitades', 'cuartos', 'uve', 'mangas', 'costados'];
const COLORES = [['azul', 'ambar', 'marfil'], ['bordo', 'celeste', 'marfil'], ['verde', 'bordo', 'marfil'], ['marino', 'rojo', 'ambar'], ['turquesa', 'violeta', 'marfil'], ['rojo', 'marino', 'marfil'], ['petroleo', 'naranja', 'marfil'], ['grafito', 'lima', 'marfil'], ['celeste', 'bordo', 'marfil'], ['violeta', 'naranja', 'marfil'], ['pino', 'ambar', 'marfil'], ['rosa', 'petroleo', 'marfil'], ['naranja', 'violeta', 'marfil'], ['marino', 'turquesa', 'ambar'], ['ambar', 'azul', 'bordo'], ['grafito', 'rojo', 'ambar'], ['azul', 'rosa', 'marfil']];

const numeroDe = (nombre) => [...nombre].reduce((n, letra) => (n * 31 + letra.codePointAt(0)) % 1000003, 81);
function identidadDe(nombre) {
  const n = numeroDe(nombre); const [forma, fondo, dibujo, patron, colores] = PROPIAS[nombre] ?? [...ESCUDOS[n % ESCUDOS.length], CAMISETAS[n % CAMISETAS.length], COLORES[(n >> 4) % COLORES.length]];
  return { escudo: { forma, fondo, dibujo, colores }, camiseta: { patron, colores } };
}

/** Un equipo de allá con la misma forma que un club de acá: sirve para `escudoDe`, `ropaDe` y `pintarCamiseta`. El equipo B lleva lo del primero. */
export const equipoDe = (nombre) => ({ id: `europa ${nombre}`, nombre, identidad: identidadDe(nombre.replace(/ B$/, '')) });

/** El club donde juega hoy: el de Europa mientras vive allá. `null` si no tiene. @param {object} inicio la pantalla `inicioJugador` de la API */
export const clubDeHoy = ({ europa, clubId, club, identidadDelClub }) => (europa ? equipoDe(europa.equipo) : clubId ? { id: clubId, nombre: club, identidad: identidadDelClub } : null);
export const VIVE_ALLA = 'Vive en Mirandela';
/** Concentrada con la Selección, su casa de la semana es el centro aunque siga viviendo acá. */
export const concentradoEnElCentro = (sexo) => (sexo === 'f' ? 'Concentrada en Mirandela' : 'Concentrado en Mirandela');

/** La próxima fecha de su equipo: "La semana que viene jugás la semifinal contra Sporting CP" o "En 2 semanas jugás contra Sporting CP, de local". */
export function fechaEscrita({ cuando, fase, rival, deLocal }) {
  const que = fase === 'Fase regular' ? '' : ` la ${fase.toLowerCase()}`; const donde = !rival || deLocal === null ? '' : deLocal ? ', de local' : ', de visitante';
  return `${cuando} jugás${que}${rival ? ` contra ${rival}` : ''}${donde}`;
}
