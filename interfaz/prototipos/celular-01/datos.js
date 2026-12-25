// De lo que contesta la API a lo que muestra el celular. Funciones puras: no tocan la pantalla.

import { medallaDe, jugadoALaVista } from '../torneos-01/datos.js';

const PUBLICACIONES = 10; // cuántas se ven en el perfil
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

const FRASES = {
  equipo: ['¡Campeones! Esto es de todo el equipo.', '¡Qué grupo! Se festeja todos juntos.', 'Lo ganamos entre todos. Orgullo de equipo.'],
  oro: ['¡Título! Gracias a los que bancan siempre.', 'Tanto entrenar tenía que servir. ¡Campeón!', 'Se dio. A disfrutarlo y el lunes, a la mesa.', 'Qué lindo es esto. ¡Vamos!'],
  plata: ['Se escapó la final, pero vamos por más.', 'Duele, pero la próxima es nuestra.'],
  bronce: ['Hasta semifinales. A seguir entrenando.', 'Buen torneo. Hay cosas para mejorar.'],
};
/** La frase sale de la fecha: la misma publicación dice siempre lo mismo. */
const fraseDe = (cual, { anio, semana }) => FRASES[cual][(anio * 7 + semana) % FRASES[cual].length];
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
function publicacionDe(jugado) {
  const t = jugadoALaVista(jugado); const medalla = medallaDe(t); if (!medalla || t.tipo === 'selectivo') return null;
  const donde = [t.categoria, t.sede].filter(Boolean).join(' · ');
  const esDelEquipo = ['liga', 'copa'].includes(t.tipo);
  return { anio: t.anio, semana: t.semana, titulo: t.nombre, donde, texto: fraseDe(medalla === 'oro' && esDelEquipo ? 'equipo' : medalla, t), medalla, puesto: medalla === 'oro' ? t.resultado : PUESTOS[medalla], dibujo: medalla === 'oro' ? DIBUJOS[t.tipo] ?? 'tituloAbierto' : `medalla-${medalla}` };
}

/** Las publicaciones del perfil, de la más nueva a la más vieja: los torneos que valió la pena contar, los clubes a los que llegó y el comienzo. */
function publicacionesDe({ torneos, historia, club, cuenta }) {
  const llegadas = historia.anios.filter((a, i, todos) => a.club && a.club.id !== todos[i - 1]?.club?.id).map((a) => ({ anio: a.anio, semana: 0, club: a.club, titulo: a.club.nombre, texto: 'Nuevo club. ¡Vamos con todo!' }));
  if (llegadas[0]) llegadas[0].texto = 'Acá empieza todo.';
  if (!llegadas.length && club) llegadas.push({ anio: null, semana: 0, club, titulo: club.nombre, texto: 'Acá empieza todo.' });
  return [...torneos.map(publicacionDe).filter(Boolean), ...llegadas].sort((a, b) => b.anio - a.anio || b.semana - a.semana).slice(0, PUBLICACIONES)
    .map((p) => ({ ...p, meGusta: meGustaDe(p, cuenta) }));
}

/** Los cursos: el próximo fin de semana del nivel que cursa y los tres niveles. */
function cursosDe({ niveles, proximos, cursando, practica, decisionesPuestas }, edad) {
  const suyos = proximos.filter((p) => p.tipo === 'cursoEntrenadores' && p.nivel === cursando); const hechos = niveles.find((n) => n.nivel === cursando)?.modulosDelNivelQueHizo ?? [];
  const proximo = suyos.find((p) => p.puedeAnotarse) ?? suyos.find((p) => !hechos.includes(p.modulo)) ?? null;
  return { niveles, proximo, practica, edad, anotado: decisionesPuestas.curso };
}

/** Cuántas cosas hay para mirar en cada app. */
const pendientesDe = (redes, c) => ({ redes: 0, marcas: redes.ofertas.length + redes.contratosVigentes.filter((x) => x.cumplimiento.aviso).length, cursos: c.proximo?.esEstaSemana && c.proximo.puedeAnotarse && !c.anotado ? 1 : 0 });
/** Si el celular tiene algo para mirar: lo pregunta la habitación. */
export const hayAlgoEnElCelular = ({ redes, cursos, edad }) => Object.values(pendientesDe(redes, cursosDe(cursos, edad))).some(Boolean);

export function celularALaVista({ inicio, redes, cursos, jugados, historia, titulos, retrato }) {
  const [semana, mes] = inicio.fecha.split(' · '); const c = cursosDe(cursos, inicio.persona.edad);
  return {
    semana, mes, sinRedes: redes.porLaEdad.motivo && { desde: redes.porLaEdad.desde, motivo: `Vas a poder tener redes a los ${redes.porLaEdad.desde} años.` }, retrato, nombre: inicio.persona.completo, club: historia.club,
    redes: { ...redes, usuario: usuarioDe(inicio.persona.completo), titulos, publicaciones: publicacionesDe({ torneos: jugados.torneos, historia, club: historia.club, cuenta: { semanas: redes.evolucion.semanas, seguidores: redes.seguidores, hoy: Number(mes.split(' ').at(-1)) } }) },
    marcas: { contratos: redes.contratosVigentes, ofertas: redes.ofertas, fama: redes.fama }, cursos: c,
    pendientes: pendientesDe(redes, c),
  };
}
