// De lo que contesta la API a lo que muestran las vistas. Funciones puras: no tocan la pantalla.

const CLAVE_DEL_EQUIPO = 'equipo';

/** Lo que juega con la Selección esta semana: no se anota ni se paga, y se ve en el celular. `null` si no hay nada. */
function conLaSeleccion({ torneos, selectivos }, sexo) {
  const viaje = torneos.find((t) => t.faltan === 0 && t.estado === 'va'); const selectivo = selectivos.find((s) => s.faltan === 0 && ['porRanking', 'elegido'].includes(s.estado)); const suyo = viaje ?? selectivo;
  if (!suyo || suyo.noVa) return null;
  return { clave: 'seleccion', tipo: viaje ? 'continental' : 'selectivo', nombre: viaje?.nombre ?? `Selectivo ${selectivo.categoria.nombre}`, dia: 'Esta semana', categorias: [], inscripto: true, cerrado: false, seleccion: true, viaja: Boolean(viaje), sello: viaje ? 'Viajás' : sexo === 'f' ? 'Convocada' : 'Convocado' };
}

/** Lo que se paga por ir a un torneo de afuera, en pocas palabras. */
export const viajeDe = (t) => (t.pagaLaFederacion ? 'Pago' : t.pagaLaBeca ? 'Con la beca' : t.costo.valor ? t.costo.texto : 'Sin viaje');

/** Dónde se juega uno de afuera: la ciudad o, si no se sabe, el continente. */
export const lugarDeAfuera = ({ lugar }) => lugar.ciudad ?? lugar.continente;

/** Los de afuera de esta semana: los que ya eligió y, si no lo lleva la Selección, los que puede jugar. */
function losDeAfuera(torneos, conSeleccion) {
  return torneos.filter((t) => t.estaSemana && (t.anotado || (t.puedeAnotarse && !conSeleccion)))
    .map((t) => ({ clave: `afuera:${t.id}`, tipo: 'wtt', nombre: t.nombre, dia: 'Esta semana', categorias: [], inscripto: t.anotado, cerrado: false, costo: t.costo, afuera: t }));
}

/** Los torneos de la semana, primero los anotados y al final los que no puede jugar. Si viaja con la Selección, su equipo juega sin él; `equipoConLesion` dice si va lesionado. */
export function torneosDeLaSemana({ torneos, doblesDeEquipo, equipoConLesion: lesion, afuera, europa, escudo }, seleccion, sexo) {
  const suya = conLaSeleccion(seleccion, sexo); const deAca = europa ? torneos.filter((t) => t.puedeAnotarse || t.inscripto) : torneos; // viviendo allá, los de acá no se juegan
  const lista = deAca.map((t) => ({ ...t, cerrado: !t.inscripto && !t.puedeAnotarse, advertencia: t.advertencia ?? (suya ? `Esta semana ${suya.viaja ? 'viajás con la Selección' : 'jugás el selectivo de la Selección'}: este no lo vas a jugar.` : t.advertencia) }));
  if (suya) lista.unshift(suya);
  const fecha = europa?.proximaFecha; const equipo = { series: doblesDeEquipo.series, pedido: doblesDeEquipo.pedido, lesion }; const delEquipo = { clave: CLAVE_DEL_EQUIPO, tipo: 'equipo', detalle: '', categorias: [], inscripto: false, cerrado: false, equipo, escudo };
  if (fecha?.enSemanas === 0 && !suya) lista.push({ ...delEquipo, nombre: europa.equipo, dia: 'Esta semana', europa, fecha });
  else if ((equipo.series.length || lesion) && !suya?.viaja) {
    const juegan = lesion?.competencias ?? equipo.series.map((s) => s.nombre); lista.push({ ...delEquipo, nombre: 'Series con tu equipo', dia: juegan.join(' y '), juegan });
  }
  lista.push(...losDeAfuera(afuera.torneos, Boolean(suya)));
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
/** Qué medalla dejó un torneo jugado: oro, plata, bronce o `null`. No dan las series con el equipo ni la llave B, que no es el título. */
export const medallaDe = ({ resultado, serie }) => (serie || resultado?.endsWith('de la llave B') ? null : MEDALLAS[resultado?.split(' ')[0]] ?? null);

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
/** Los torneos con la Selección ya dicen cómo se jugó en la categoría: "Dobles Sub-19 Damas". */
export const MODALIDAD_EN_LA_CATEGORIA = /^(Individual|Dobles mixto|Dobles|Equipos) /;
/** Cómo se jugó: individual, dobles, mixto o equipos. `null` si ya lo dice la categoría, si es una serie del equipo o si no se sabe. */
export const modalidadDe = ({ categoria, serie, modalidadTexto }) => (serie || MODALIDAD_EN_LA_CATEGORIA.test(categoria) ? null : modalidadTexto ?? null);
export const idDe = (t) => `${t.anio}-${t.semana}-${t.fecha}-${t.tipo}-${t.nombre}-${t.categoria}-${t.modalidad}`;
/** La categoría con cómo se jugó, para no confundir dos del mismo torneo: "Equipos Sub-15 Caballeros". Si no dice nada, fue individual. */
export const categoriaALaVista = (t) => [['individual', null].includes(t.modalidad) || ['liga', 'copa'].includes(t.tipo) ? null : modalidadDe(t), t.categoria].filter(Boolean).join(' ');
/** De qué instancia es un partido: "Zona 7", "Octavos de final", "play-off · dobles". */
export const instanciaDe = ({ ronda, modalidad }) => [ronda, modalidad === 'individual' ? null : modalidad].filter(Boolean).join(' · ');
/** En un torneo por equipos, con quiénes estuvo: "Con Ana, Luz y Sol". */
export const companerosDe = ({ companeros }) => (companeros.length ? `Con ${new Intl.ListFormat('es').format(companeros.map((c) => c.nombre))}` : '');
/** El plan táctico con que jugó todos sus partidos, o `null` si cambió o si de alguno no quedó. Los que no se jugaron no cuentan. */
export function planDeTodos(partidos) { const planes = new Set(partidos.filter((p) => !p.wo).map((p) => p.plan?.nombre ?? null)); return planes.size === 1 ? [...planes][0] : null; }
export function rivalesDe(p) {
  const rivales = p.rivales ? p.rivales.map((r) => r.nombre || 'Sin datos').join(' y ') : p.rival?.nombre ?? 'Rival';
  return p.companero?.nombre ? `${rivales} (con ${p.companero.nombre})` : rivales;
}
export const enPesos = (valor) => `$ ${Math.round(valor).toLocaleString('es-AR')}`;
export const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
