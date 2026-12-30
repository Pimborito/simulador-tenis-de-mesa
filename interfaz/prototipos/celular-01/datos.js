// De lo que contesta la API a lo que muestra el celular. Funciones puras: no tocan la pantalla.

import { clubDeHoy } from '../comun/europa/equipos.js';
import { medallaDe, jugadoALaVista } from '../torneos-01/datos.js';

export const PUBLICACIONES = 10; // cuántas se ven en el perfil
const DIBUJOS = { superSerie: 'tituloDeSuperSerie', grandSlam: 'grandSlam', tmt: 'tituloTmt', interescuelas: 'interescuelas', abierto: 'tituloAbierto', nacional: 'campeonNacional', liga: 'ligaDeEquipos', copa: 'copaDeClubes', ligaEuropa: 'tituloEuropeo', continental: 'medallaInternacional', wtt: 'medallaInternacional' };
const PUESTOS = { plata: 'Finalista', bronce: 'Semifinales' };

export const plural = (n, uno, varios) => `${n.toLocaleString('es-AR')} ${n === 1 ? uno : varios}`;
/** 143211 → "143 mil". */
export function enCorto(n) {
  if (n < 10000) return n.toLocaleString('es-AR');
  return n < 1e6 ? `${Math.round(n / 1000).toLocaleString('es-AR')} mil` : `${(n / 1e6).toLocaleString('es-AR', { maximumFractionDigits: 1 })} M`;
}
const sinTildes = (texto) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** Cómo se llama en las redes: sale del nombre, siempre igual. */
export const usuarioDe = (nombre) => `@${sinTildes(nombre).toLowerCase().replace(/[^a-z]+/g, '.').replace(/^\.|\.$/g, '')}.tdm`;

export const FRASES = {
  equipo: ['¡Campeones! Esto es de todo el equipo.', '¡Qué grupo! Se festeja todos juntos.', 'Lo ganamos entre todos. Orgullo de equipo.'],
  oro: ['¡Título! Gracias a los que bancan siempre.', 'Tanto entrenar tenía que servir. ¡Campeón!', 'Se dio. A disfrutarlo y el lunes, a la mesa.', 'Qué lindo es esto. ¡Vamos!'],
  plata: ['Se escapó la final, pero vamos por más.', 'Duele, pero la próxima es nuestra.'],
  bronce: ['Hasta semifinales. A seguir entrenando.', 'Buen torneo. Hay cosas para mejorar.'],
};
/** La frase sale de la fecha: la misma publicación dice siempre lo mismo. */
export const fraseDe = (cual, { anio, semana }) => FRASES[cual][(anio * 7 + semana) % FRASES[cual].length];
// Los "me gusta" son solo para mostrar: salen de los seguidores de ese momento y de cómo le fue. No cambian nada del juego.
const ME_GUSTA = { parte: [0.03, 0.08], porMedalla: { oro: 1.6, plata: 1, bronce: 0.8, club: 0.7 }, porAnio: 0.65, deLosSuyos: [6, 24] };
/** Un número de 0 a 1 que para la misma publicación es siempre el mismo. */
const suerteDe = ({ anio, semana, titulo }) => { let n = (anio ?? 1) * 53 + semana * 17; for (const letra of titulo) n = (n * 31 + letra.charCodeAt(0)) % 9973; return n / 9973; };
const entre = ([desde, hasta], parte) => desde + (hasta - desde) * parte;
/** Los que tenía cuando lo publicó. De antes de lo que hay anotado se calcula para atrás, con menos cada año. */
function seguidoresEntonces({ anio, semana }, { semanas, seguidores, hoy }) {
  const anotada = semanas.findLast((s) => s.anio < anio || (s.anio === anio && s.semana <= semana)); if (anio === null || anotada) return anotada?.seguidores ?? seguidores;
  const primera = semanas[0] ?? { anio: hoy, seguidores }; return primera.seguidores * ME_GUSTA.porAnio ** Math.max(0, primera.anio - anio);
}
function meGustaDe(p, cuenta) {
  const suerte = suerteDe(p);
  return Math.round(entre(ME_GUSTA.deLosSuyos, suerte) + seguidoresEntonces(p, cuenta) * entre(ME_GUSTA.parte, suerte) * ME_GUSTA.porMedalla[p.medalla ?? 'club']);
}

/** Lo que publicó de un torneo, o `null` si no fue para contarlo. */
export function publicacionDe(jugado) {
  const t = jugadoALaVista(jugado); const medalla = medallaDe(t); if (!medalla || t.tipo === 'selectivo') return null;
  const donde = [t.categoria, t.sede].filter(Boolean).join(' · ');
  const esDelEquipo = ['liga', 'copa'].includes(t.tipo);
  return { anio: t.anio, semana: t.semana, titulo: t.nombre, donde, texto: fraseDe(medalla === 'oro' && esDelEquipo ? 'equipo' : medalla, t), medalla, puesto: medalla === 'oro' ? t.resultado : PUESTOS[medalla], dibujo: medalla === 'oro' ? DIBUJOS[t.tipo] ?? 'tituloAbierto' : `medalla-${medalla}` };
}

/** Las publicaciones del perfil, de la más nueva a la más vieja: lo que valió la pena contar, los clubes a los que llegó y el comienzo. */
export function publicacionesDe({ publicadas, historia, club, cuenta }) {
  const llegadas = historia.anios.filter((a, i, todos) => a.club && a.club.id !== todos[i - 1]?.club?.id).map((a) => ({ anio: a.anio, semana: 0, club: a.club, titulo: a.club.nombre, texto: 'Nuevo club. ¡Vamos con todo!' }));
  if (llegadas[0]) llegadas[0].texto = 'Acá empieza todo.';
  if (!llegadas.length && club) llegadas.push({ anio: null, semana: 0, club, titulo: club.nombre, texto: 'Acá empieza todo.' });
  return [...publicadas, ...llegadas].sort((a, b) => b.anio - a.anio || b.semana - a.semana).slice(0, PUBLICACIONES)
    .map((p) => ({ ...p, meGusta: meGustaDe(p, cuenta) }));
}

/** Que "Sub-19" no quede en dos líneas. */
export const sinPartir = (texto) => texto.replace(/Sub-/g, 'Sub-\u2060');
const EN_LA_LISTA = ['porRanking', 'elegido'];
/** Cuánto falta, dicho para adentro de una frase. */
export const cuandoFalta = (faltan) => (faltan === 0 ? 'esta semana' : faltan === 1 ? 'la semana que viene' : `en ${faltan} semanas`);
const SI_NO_VA = { selectivo: 'Tu lugar lo ocupa otro y no vas a poder ganarte la Selección.', torneo: 'Tu lugar lo ocupa un suplente.' };

/** Lo que se dice arriba de todo: lo de esta semana y, si no hay nada, en qué anda con la Selección. */
function portadaDeLaSeleccion({ selecciones, selectivos, torneos, lugares }) {
  const deLaSemana = (que, t) => ({ clave: que === 'selectivo' ? `selectivo-${t.categoria.clave}` : t.clave, antes: 'Esta semana', adentro: true, puedeAvisar: typeof t.noVa === 'boolean', noVa: t.noVa, siNoVa: SI_NO_VA[que] });
  const viaja = torneos.find((t) => t.faltan === 0 && t.estado === 'va'); if (viaja) return { ...deLaSemana('torneo', viaja), titulo: 'Viajás con la Selección', enCorto: 'Esta semana viajás a jugar.', texto: `${viaja.nombre}. No jugás los torneos de acá.` };
  const llamado = selectivos.find((s) => EN_LA_LISTA.includes(s.estado));
  if (llamado?.faltan === 0) return { ...deLaSemana('selectivo', llamado), titulo: `Jugás el selectivo ${llamado.categoria.nombre}`, texto: `Van ${lugares.convocados} y entran ${lugares.seleccion[llamado.categoria.clave]} a la Selección ${llamado.cuando.anio + 1}.`, enCorto: `Esta semana jugás el selectivo ${llamado.categoria.nombre}.` };
  if (llamado) return { adentro: true, antes: 'Te convocaron', titulo: `Selectivo ${llamado.categoria.nombre}`, texto: `Se juega ${cuandoFalta(llamado.faltan)}. Van ${lugares.convocados} y entran ${lugares.seleccion[llamado.categoria.clave]}.`, enCorto: `Te convocaron al selectivo ${llamado.categoria.nombre}, ${cuandoFalta(llamado.faltan)}.` };
  if (selecciones.length) {
    const proximo = torneos.find((t) => ['va', 'lesionado'].includes(t.estado)); const titular = selecciones.some((s) => s.titular);
    return { adentro: true, titulo: titular ? 'Estás en la Selección' : 'Sos suplente de la Selección', enCorto: `${titular ? 'Sos titular' : 'Sos suplente'}.${proximo ? ` Próximo torneo: ${cuandoFalta(proximo.faltan)}.` : ''}`, texto: proximo ? `Próximo torneo: ${proximo.nombre}, ${cuandoFalta(proximo.faltan)}.` : 'Por ahora no hay torneos a la vista.' };
  }
  const espera = selectivos.find((s) => s.estado === 'reserva'); if (espera) return { titulo: 'Quedaste como reserva', texto: `Selectivo ${espera.categoria.nombre}: si alguno no puede ir, te llaman.` };
  return { titulo: 'Todavía no te llamaron', texto: 'A la Selección se entra por los selectivos. Subí en el Ranking Nacional para que te convoquen.' };
}
/** La concentración de estas semanas, si lo llamaron: va en su propia tarjeta, con su aviso de que no va. */
function concentracionALaVista(c) {
  if (!c) return null;
  const queda = c.quedanSemanas === 1 ? 'Es la última semana.' : `Quedan ${c.quedanSemanas} semanas.`;
  return {
    clave: 'concentracion', antes: 'Concentración', adentro: c.va, puedeAvisar: c.puedeCambiar, noVa: !c.va, siNoVa: 'Volvés a tu club. La semana que hayas armado se pierde.',
    titulo: c.va ? 'Estás en Mirandela' : 'No vas a Mirandela', texto: c.va ? `Para el ${c.torneo}. ${queda}` : `Era para el ${c.torneo}. Seguís en tu club.`,
    enCorto: c.va ? `Concentración para el ${c.torneo}.` : 'No vas a la concentración.',
  };
}
/** Sin el continente que algunos traen entre paréntesis. */
const sinContinente = (t) => ({ ...t, nombre: t.nombre.replace(/ \(.+\)$/, '') });
/** `sexo`: el del jugador, para decirle convocado o convocada. */
export function seleccionALaVista(s, sexo, concentracion) {
  const torneos = s.torneos.map(sinContinente); const { convocados, porRanking } = s.lugares;
  return { ...s, convocado: sexo === 'f' ? 'Convocada' : 'Convocado', torneos, selectivos: s.selectivos.map((x) => ({ ...x, convocados, porRanking })), portada: portadaDeLaSeleccion({ ...s, torneos }), concentracion: concentracionALaVista(concentracion) };
}

/** Los cursos: el próximo fin de semana del nivel que cursa y los tres niveles. */
export function cursosDe({ niveles, proximos, cursando, practica, decisionesPuestas }, edad) {
  const suyos = proximos.filter((p) => p.tipo === 'cursoEntrenadores' && p.nivel === cursando); const hechos = niveles.find((n) => n.nivel === cursando)?.modulosDelNivelQueHizo ?? [];
  const proximo = suyos.find((p) => p.puedeAnotarse) ?? suyos.find((p) => !hechos.includes(p.modulo)) ?? null;
  return { niveles, proximo, practica, edad, anotado: decisionesPuestas.curso };
}

/** Las ofertas sin contestar y los contratos que están por fallar. */
export const porMirarEnMarcas = (redes) => redes.ofertas.length + redes.contratosVigentes.filter((x) => x.cumplimiento.aviso).length;
/** Si hay un módulo para anotarse esta semana. */
export const hayModulo = (c) => Boolean(c.proximo?.esEstaSemana && c.proximo.puedeAnotarse && !c.anotado);
/** Cuándo se ve cada cosa que cambia con la etapa. */
const TEXTOS = {
  titulos: ['título', 'títulos'],
  community: 'sin gastar tus franjas',
  fama: 'Sube ganando. La miran las marcas.',
  famaEnMarcas: 'Sube ganando torneos.',
  curso: 'ocupa el sábado y el domingo a la mañana: no entrenás ni jugás',
};
/** Cuántas cosas hay para mirar en cada app. */
const porContestar = (t) => (t?.clave && !t.noVa && t.puedeAvisar !== false ? 1 : 0);
const pendientesDe = (redes, c, { portada, concentracion }) => ({ redes: 0, seleccion: porContestar(portada) || porContestar(concentracion), marcas: porMirarEnMarcas(redes), cursos: hayModulo(c) ? 1 : 0 });
/** Si el celular tiene algo para mirar: lo pregunta la habitación. */
export const hayAlgoEnElCelular = ({ redes, cursos, seleccion, edad, concentracion }) => Object.values(pendientesDe(redes, cursosDe(cursos, edad), seleccionALaVista(seleccion, undefined, concentracion))).some(Boolean);

/** Lo que arman igual las dos etapas: las redes, las marcas y el nombre con el que se muestra. */
export function redesYMarcas({ redes, nombre, titulos, publicadas, historia, anio }) {
  return {
    redes: { ...redes, usuario: usuarioDe(nombre), titulos, publicaciones: publicacionesDe({ publicadas, historia, club: historia.club, cuenta: { semanas: redes.evolucion.semanas, seguidores: redes.seguidores, hoy: anio } }) },
    marcas: { contratos: redes.contratosVigentes, ofertas: redes.ofertas, fama: redes.fama },
    sinRedes: redes.porLaEdad.motivo && { desde: redes.porLaEdad.desde, motivo: `Vas a poder tener redes a los ${redes.porLaEdad.desde} años.` },
  };
}

export function celularALaVista({ inicio, redes, cursos, seleccion, jugados, historia, titulos, retrato }) {
  const [semana, mes] = inicio.fecha.split(' · '); const c = cursosDe(cursos, inicio.persona.edad); const laSeleccion = seleccionALaVista(seleccion, inicio.persona.sexo, inicio.concentracion);
  return {
    apps: ['redes', 'marcas', 'cursos', 'seleccion'], textos: TEXTOS, semana, mes, retrato, nombre: inicio.persona.completo, club: clubDeHoy(inicio),
    ...redesYMarcas({ redes, nombre: inicio.persona.completo, titulos, publicadas: jugados.torneos.map(publicacionDe).filter(Boolean), historia, anio: Number(mes.split(' ').at(-1)) }),
    cursos: c, seleccion: laSeleccion, pendientes: pendientesDe(redes, c, laSeleccion),
  };
}
