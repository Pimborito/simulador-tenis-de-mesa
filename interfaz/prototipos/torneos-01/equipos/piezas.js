// Las piezas del sitio de equipos: una serie, la tabla de una zona y las llaves. Los textos llegan escritos de la API.

import { escudoDe } from '../../comun/escudo.js';
import { corte, fila, tabla } from '../vistas/planilla.js';
import { limpio } from '../vistas/piezas.js';
import { claveDe, e as sitio, primeroLaSuya } from './modelo.js';

export const escudoDelEquipo = (e) => escudoDe(e.clubId, e.club, e.identidadDelClub);
export const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
/** "Etapa 1, fecha 2 (zonas geográficas)": lo del paréntesis y el nombre de las zonas ya se leen al lado. */
export const nombreDeLaFecha = (texto) => (texto ?? 'Fechas anteriores').replace(/ \(.*\)$/, '').replace(/, zonas .*$/, '');

const POR_DEFINIR = '<svg class="por-definir" viewBox="0 0 200 200" aria-hidden="true"><path d="M15 22L64 20L100 5L136 20L185 22V100Q185 159 100 197Q15 159 15 100Z"/><text x="100" y="140" text-anchor="middle">?</text></svg>';
const lado = (equipo, gano, clase) => `<span class="lado ${clase} ${gano ? 'gano' : ''}">${equipo ? escudoDelEquipo(equipo) : POR_DEFINIR}<b>${equipo ? limpio(equipo.nombre) : 'A definir'}</b></span>`;

const esAlumno = (j) => Boolean(sitio.alumnos?.has(j.id));
const jugadores = (lista) => `<ul>${lista.map((j) => `<li class="${esAlumno(j) ? 'alumno' : ''}">${limpio(j.nombre)}</li>`).join('')}</ul>`;
/** Si jugó él o, mirando el entrenador, cuántos alumnos suyos. */
function deLosSuyos(s) {
  if (!sitio.alumnos) return s.jugasteVos ? 'Jugaste esta serie.' : 'No jugaste esta serie.';
  const cuantos = (s.jugaron ?? []).flat().filter(esAlumno).length;
  if (!cuantos) return 'No jugó ningún alumno tuyo.';
  return cuantos === 1 ? 'Jugó 1 alumno tuyo.' : `Jugaron ${cuantos} alumnos tuyos.`;
}
/** Quiénes jugaron de cada lado. */
const detalle = (s) => `<div class="quienes">${s.jugaron ? s.jugaron.map(jugadores).join('') : ''}${s.wo ? `<p>${limpio(s.wo)}.</p>` : ''}${s.esDelTuyo && s.jugada ? `<p>${deLosSuyos(s)}</p>` : ''}</div>`;

/** Una serie con los escudos y el resultado en el medio; al tocarla, quiénes jugaron. */
export function serie(s, abierta) {
  const clave = claveDe(s); const seAbre = Boolean(s.jugaron || s.wo); const estaAbierta = seAbre && clave === abierta;
  return `<li class="serie ${s.esDelTuyo ? 'tuya' : ''} ${s.ganoElTuyo == null ? '' : s.ganoElTuyo ? 'gano-la' : 'perdio-la'}"><button ${seAbre ? `data-a="equipos:serie:${limpio(clave)}" aria-expanded="${estaAbierta}"` : 'disabled'}>${lado(s.local, s.ganador === 0, 'local')}
    <span class="marcador">${s.jugada ? limpio(s.marcador ?? 'W.O.') : 'vs'}</span>${lado(s.visitante, s.ganador === 1, 'visita')}${s.donde ? `<small>${limpio(s.donde)}</small>` : ''}</button>${estaAbierta ? detalle(s) : ''}</li>`;
}
/** Las series de una fecha, con su cartel. */
export const fecha = ({ texto, cuando, series }, abierta) => `<section class="fecha"><h4>${limpio(nombreDeLaFecha(texto))}${cuando ? `<span>${limpio(cuando.texto)}</span>` : ''}</h4><ol>${primeroLaSuya(series).map((s) => serie(s, abierta)).join('')}</ol></section>`;

const EN_PLURAL = [[/^Pasa /, 'Pasan '], [/^Va /, 'Van '], [/^Reclasifica /, 'Reclasifican '], [/^Queda afuera$/, 'Quedan afuera']];
const enPlural = (texto) => EN_PLURAL.reduce((t, [uno, varios]) => t.replace(uno, varios), texto);
/** La tabla de una zona: debajo de cada grupo de puestos, adónde van. */
export function posiciones({ tabla: filas }) {
  const cuantos = (clave) => filas.filter((f) => f.destino.texto === clave).length;
  return tabla(filas.map((f, i) => {
    const { equipo, destino } = f; const cierra = destino.texto !== filas[i + 1]?.destino.texto;
    return `${fila({ puesto: f.puesto, nombre: equipo.nombre, abajo: `${plural(f.ganados, 'ganada', 'ganadas')} · ${plural(f.perdidos, 'perdida', 'perdidas')}`, escudo: escudoDelEquipo(equipo), puntos: f.puntos, esVos: equipo.esElTuyo })}${cierra ? corte(limpio(cuantos(destino.texto) === 1 ? destino.texto : enPlural(destino.texto)), destino.clave === 'afuera' ? 'baja' : '') : ''}`;
  }));
}

const enLaLlave = (equipo, puntos, gano) => `<span class="${gano ? 'gano' : ''} ${equipo?.esElTuyo ? 'vos' : ''}">${equipo ? escudoDelEquipo(equipo) : POR_DEFINIR}<b>${equipo ? limpio(equipo.nombre) : 'A definir'}</b><i>${puntos ?? ''}</i></span>`;
/** Un cruce de la llave: los dos equipos, uno arriba del otro. */
function cruce(c, abierta) {
  const clave = claveDe(c); const seAbre = Boolean(c.jugaron || c.wo); const estaAbierta = seAbre && clave === abierta; const [a, b] = c.marcador?.split(' - ') ?? [];
  return `<li class="cruce"><button ${seAbre ? `data-a="equipos:serie:${limpio(clave)}" aria-expanded="${estaAbierta}"` : 'disabled'}>${enLaLlave(c.local, a, c.ganador === 0)}${enLaLlave(c.visitante, b, c.ganador === 1)}</button>${estaAbierta ? detalle(c) : ''}</li>`;
}
/** El play-off: una columna por ronda, hasta la final. El tercer puesto va debajo de la final. */
export function llave({ cruces }, abierta) {
  const rondas = [...new Set(cruces.map((c) => c.ronda))]; const columnas = rondas.filter((r) => r !== 'Tercer puesto'); const de = (ronda) => cruces.filter((c) => c.ronda === ronda);
  const lista = (ronda) => `<h4>${limpio(ronda)}${de(ronda)[0].cuando ? `<span>${limpio(de(ronda)[0].cuando.texto)}</span>` : ''}</h4><ol>${de(ronda).map((c) => cruce(c, abierta)).join('')}</ol>`;
  return `<div class="llave" style="--rondas:${columnas.length}">${columnas.map((r, i) => `<section>${lista(r)}${i === columnas.length - 1 && rondas.includes('Tercer puesto') ? lista('Tercer puesto') : ''}</section>`).join('')}</div>`;
}
/** Cómo terminó: los tres primeros. */
export const podio = ({ llave: letra, ...p }) => `<div class="podio"><h4>${letra ? `Podio de la ${limpio(letra)}` : 'Podio'}</h4><ol>${[['campeon', 'Campeón'], ['subcampeon', 'Subcampeón'], ['tercero', 'Tercero']].filter(([k]) => p[k]).map(([k, dice], i) => `<li class="${p[k].esElTuyo ? 'vos' : ''}"><b class="puesto p${i + 1}">${i + 1}</b>${escudoDelEquipo(p[k])}<span>${limpio(p[k].nombre)}<small>${dice}</small></span></li>`).join('')}</ol></div>`;
