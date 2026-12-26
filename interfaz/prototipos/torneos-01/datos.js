// De lo que contesta la API a lo que muestran las vistas. Funciones puras: no tocan la pantalla.

const CLAVE_DEL_EQUIPO = 'equipo';

/** Los torneos de la semana, primero los anotados y al final los que no puede jugar. */
export function torneosDeLaSemana({ torneos, doblesDeEquipo }) {
  const lista = torneos.map((t) => ({ ...t, cerrado: !t.inscripto && !t.puedeAnotarse }));
  if (doblesDeEquipo.disponible) {
    lista.push({ clave: CLAVE_DEL_EQUIPO, tipo: 'equipo', nombre: 'Series con tu equipo', dia: doblesDeEquipo.series.map((s) => s.nombre).join(' y '), detalle: '', categorias: [], inscripto: false, cerrado: false, equipo: doblesDeEquipo });
  }
  const orden = (t) => (t.inscripto ? 0 : t.cerrado ? 2 : 1);
  return lista.sort((a, b) => orden(a) - orden(b));
}

/** Cuántas categorías se pueden elegir, o 0 si el torneo no pide ninguna. */
export const maximoDeCategorias = (t) => (t.categorias.length ? t.maximo ?? (t.tipo === 'tmt' ? 2 : t.categorias.length) : 0);
/** En el TMT, sin elegir división juega en la suya. */
export const pideCategoria = (t) => t.categorias.length > 0 && t.tipo !== 'tmt';

export const eleccionDe = (t) => ({ categorias: [...(t.eleccion?.categorias ?? t.eleccion?.divisiones ?? [])], dobles: Boolean(t.dobles?.elegido) });

const ESCALONES = { segura: 4, probable: 3, dificil: 2, casiImposible: 1 };
/** La categoría con la que tiene más chances de entrar a un torneo de afuera. */
export const mejorEntrada = ({ categorias }) => [...categorias].sort((a, b) => ESCALONES[b.entrada.clave] - ESCALONES[a.entrada.clave])[0]?.entrada ?? null;
export const escalonDe = (entrada) => ESCALONES[entrada.clave];
/** La chance en dos palabras, como un sello de migraciones. */
export const CHANCES = { segura: 'Casi seguro', probable: 'Probable', dificil: 'Difícil', casiImposible: 'Casi imposible' };

const MEDALLAS = { Campeón: 'oro', Campeona: 'oro', Finalista: 'plata', Semifinal: 'bronce' };
/** Qué medalla dejó un torneo jugado: oro, plata, bronce o `null`. Las series con el equipo no dan. */
export const medallaDe = ({ resultado, serie }) => (serie ? null : MEDALLAS[resultado?.split(' ')[0]] ?? null);

const EN_AMERICA_DEL_SUR = new Set(['Brasil', 'Paraguay', 'Venezuela', 'Chile', 'Uruguay', 'Perú', 'Colombia', 'Ecuador', 'Bolivia']);
const CONTINENTES = { América: 'america', Europa: 'europa', Asia: 'asia', África: 'africa', Oceanía: 'oceania' };
/** El mapa del pasaje. */
export function destinoDe({ lugar }) {
  if (lugar.enArgentina) return 'argentina';
  return EN_AMERICA_DEL_SUR.has(lugar.pais) ? 'america-sur' : CONTINENTES[lugar.continente] ?? 'america';
}

/** Un torneo jugado como se muestra: con el nombre corto. */
export function jugadoALaVista(t) {
  const { serie, sede } = t;
  const nombre = serie ? `${serie.equipo} contra ${serie.rival}` : t.tipo === 'tmt' && sede ? `TMT en ${sede}` : t.titulo;
  return { ...t, nombre };
}
export const idDe = (t) => `${t.anio}-${t.semana}-${t.fecha}-${t.tipo}-${t.nombre}-${t.categoria}`;
export function rivalesDe(p) {
  const rivales = p.rivales ? p.rivales.map((r) => r.nombre || 'Sin datos').join(' y ') : p.rival?.nombre ?? 'Rival';
  return p.companero?.nombre ? `${rivales} (con ${p.companero.nombre})` : rivales;
}
export const enPesos = (valor) => `$ ${Math.round(valor).toLocaleString('es-AR')}`;
export const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
