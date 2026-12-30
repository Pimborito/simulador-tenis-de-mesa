/** Dónde está una imagen de la laptop, la abra quien la abra. */
export const imagen = (nombre) => new URL(`./imagenes/${nombre}.webp`, import.meta.url).href;

const AFICHES = ['tmt-1', 'tmt-2', 'tmt-3', 'super-serie', 'grand-slam', 'grand-prix', 'challenger', 'regional', 'republica', 'interescuelas', 'equipos', 'equipos-liso', 'mundial'];
const DESTINOS = ['america', 'america-sur', 'argentina', 'europa', 'asia', 'africa', 'oceania'];
const JUGADAS = ['equilibrado', 'agresivo', 'seguro', 'atacarReves', 'atacarDerecha', 'profe'];
/** Las copas del álbum: la de la Liga y la de Clubes. */
export const COPAS = Object.fromEntries([['liga', 'ligaDeEquipos'], ['copa', 'copaDeClubes']].map(([clave, nombre]) => [clave, new URL(`../album-01/imagenes/figuritas/${nombre}.webp`, import.meta.url).href]));

/** Todas las que ponen las vistas; las de las hojas de estilo van solas. */
export const TODAS = [...AFICHES.map((a) => `afiche-${a}`), ...DESTINOS.map((d) => `destino-${d}`), ...JUGADAS.map((j) => `jugada-${j}`), ...['oro', 'plata', 'bronce'].map((m) => `medalla-${m}`), ...['semana', 'afuera', 'plan', 'medallas', 'rankings', 'clubes', 'equipos', 'alumnos'].map((i) => `icono-${i}`), 'sitio-equipos'].map(imagen).concat(Object.values(COPAS));
