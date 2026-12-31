// De lo que contesta la API a lo que muestra el celular del entrenador: sus redes, sus marcas, el curso y las capacitaciones. Funciones puras: no
// tocan la pantalla. Lo que comparte con el del jugador está en `datos.js`.

import { clubDeHoy } from '../comun/europa/equipos.js';
import { jugadoALaVista, medallaDe } from '../torneos-01/datos.js';
import { cursosDe, fraseDe, hayModulo, porMirarEnMarcas, publicacionDe, redesYMarcas } from './datos.js';

const TEXTOS = {
  titulos: ['título de alumnos', 'títulos de alumnos'],
  community: 'sin gastar tus acciones',
  fama: 'Sube con tu prestigio. La miran las marcas.',
  famaEnMarcas: 'Sube con tu prestigio.',
  curso: 'te lleva el fin de semana y las acciones que te queden',
};
const FRASES = {
  oro: ['¡Título para {nombre}! Qué orgullo.', 'El trabajo de cada semana se nota. ¡Grande, {nombre}!', '¡Qué torneo de {nombre}! A disfrutarlo.'],
  plata: ['{nombre} se quedó en la final. Vamos por la próxima.'],
  bronce: ['{nombre} llegó a semifinales. Seguimos sumando.'],
  equipo: ['¡Campeones! Felicitaciones a todo el equipo.', '¡Qué equipo! Orgullo de entrenarlos.'],
};
const POR_EQUIPOS = ['liga', 'copa'];

/** Lo que publicó de un torneo de un alumno, o `null` si no fue para contarlo. Lo que ganó un equipo entero sale una sola vez, sin nombrar a nadie. */
function publicacionDeUnAlumno({ alumno, torneo }) {
  const t = jugadoALaVista(torneo); const medalla = medallaDe(t); if (!medalla || t.tipo === 'selectivo') return null;
  const deEquipo = POR_EQUIPOS.includes(t.tipo); if (deEquipo && medalla !== 'oro') return null;
  const nombre = alumno.split(' ')[0];
  const frases = deEquipo ? FRASES.equipo : FRASES[medalla];
  const propia = publicacionDe(torneo);
  return { ...propia, donde: [deEquipo ? null : alumno, t.categoria, t.nombre.includes(t.sede) ? null : t.sede].filter(Boolean).join(' · '), texto: frases[(t.anio * 7 + t.semana + nombre.length) % frases.length].replace('{nombre}', nombre), ...(deEquipo && { clave: `${t.anio}-${t.semana}-${t.tipo}-${t.categoria}` }) };
}
/** `deAlumnos`: `[{ alumno, torneo }]`, con el nombre de cada uno. */
export function publicacionesDeAlumnos(deAlumnos) {
  const vistas = new Set();
  return deAlumnos.map(publicacionDeUnAlumno).filter((p) => p && !(p.clave && (vistas.has(p.clave) || !vistas.add(p.clave))));
}

/** La capacitación que viene, con cuánto tiene hoy en cada tema. */
function capacitacionDe({ proximos, decisionesPuestas }, atributos) {
  const proxima = proximos.find((p) => p.tipo === 'capacitacion'); if (!proxima) return null;
  const suyos = new Map(atributos.grupos.flatMap((g) => g.atributos).map((a) => [a.clave, a]));
  return { ...proxima, anotado: proxima.esEstaSemana && decisionesPuestas.capacitacion, elegido: proxima.temas.find((t) => t.clave === decisionesPuestas.temaDeLaCapacitacion)?.nombre, temas: proxima.temas.map((t) => ({ ...t, valor: suyos.get(t.clave)?.valor, lleno: suyos.get(t.clave)?.valor >= suyos.get(t.clave)?.tope })) };
}
const hayCapacitacion = ({ capacitacion: c }) => Boolean(c?.esEstaSemana && c.puedeAnotarse && !c.anotado);
const cursosDelEntrenador = (cursos, edad, atributos) => ({ ...cursosDe(cursos, edad), capacitacion: capacitacionDe(cursos, atributos) });
const pendientesDe = (redes, c) => ({ marcas: porMirarEnMarcas(redes), cursos: hayModulo(c) || hayCapacitacion(c) ? 1 : 0 });
/** Si el celular tiene algo para mirar: lo pregunta la oficina. */
export const hayAlgoEnElCelularDelEntrenador = ({ redes, cursos }) => Object.values(pendientesDe(redes, cursosDelEntrenador(cursos, undefined, { grupos: [] }))).some(Boolean);

export function celularDelEntrenadorALaVista({ estado, inicio, redes, cursos, atributos, historia, jugados, deAlumnos, titulos, retrato }) {
  const { persona, fechaEscrita } = estado; const [semana, anio] = fechaEscrita.split(' de ');
  const c = cursosDelEntrenador(cursos, persona.edad, atributos);
  return {
    apps: ['redes', 'marcas', 'cursos'], textos: TEXTOS, semana: semana.charAt(0).toUpperCase() + semana.slice(1), mes: anio, retrato, nombre: persona.nombre, club: clubDeHoy(inicio),
    ...redesYMarcas({ redes, nombre: persona.nombre, titulos, publicadas: [...jugados.torneos.map(publicacionDe).filter(Boolean), ...publicacionesDeAlumnos(deAlumnos)], historia, anio: Number(anio) }),
    cursos: c, pendientes: pendientesDe(redes, c),
  };
}
