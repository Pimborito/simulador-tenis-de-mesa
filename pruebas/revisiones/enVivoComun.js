// Lo que comparten las revisiones de los partidos en vivo de dobles y de las series de equipos: partidas de muestra, seguir una semana contestando los frenos,
// y guardar a mitad de un partido para comparar. `verificar(cond, texto)` es el de cada revisión.

import { crearPartida } from '../../engine/carrera/partida.js';
import { sumarAlPlantel } from '../../engine/internacional/ligasEuropa.js';
import { crearJuego } from '../../api/juego.js';
import { crearGuardado } from '../../guardado/guardado.js';
import { crearAlmacenEnMemoria } from '../../guardado/almacen.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { EVENTOS_CALENDARIO } from '../../data/calendario.js';

/** Una copia de la partida como si se guardara y se cargara. */
export const copia = (partida) => desempaquetar(JSON.parse(JSON.stringify(empaquetar(partida))));

/** Una partida con un jugador muy bueno, sano y con plata. */
export function figura({ semilla = 3, nivel = 80, edad = 22, semana } = {}) {
  const p = crearPartida({ semilla, arranque: 'deGrande', edad, sexo: 'm', familia: 'pudiente' });
  for (const k of Object.keys(p.usuario.atributos)) { p.usuario.atributos[k] = nivel; p.usuario.techos[k] = 99; }
  p.usuario.elo = 2600;
  p.usuario.tmt = { perfil: null };
  p.economia.saldo = 1e9;
  if (semana) p.mundo.semana = semana;
  return p;
}
export const enElAbierto = (op = {}) => figura({ ...op, semana: EVENTOS_CALENDARIO.find((e) => e.tipo === 'abiertoRepublica').semana });
export const enEuropa = (op = {}) => {
  const p = figura({ nivel: 82, edad: 23, semana: 37, ...op });
  const division = p.mundo.internacional.europa.divisiones.find((d) => d.pais === 'portugal' && d.sexo === 'm');
  sumarAlPlantel(p.mundo, division.equipos[0].id, p.usuario.id);
  p.usuario.residencia = { tipo: 'temporada', divisionId: division.id, equipoId: division.equipos[0].id, desde: { anio: p.mundo.anio, semana: 28 }, hasta: { anio: 2099, semana: 28 }, sueldo: 1500, semanasAfuera: 20 };
  return p;
};

/** Una política fija: contesta siempre algo que depende solo de la decisión. */
export const contestar = (f) => {
  const claves = f.opciones.map((o) => o.clave).filter((c) => c !== 'simular');
  const { situacion } = f.datos.decision;
  return claves[((situacion.marcador?.[0] ?? 0) * 5 + (situacion.marcador?.[1] ?? 0) * 3 + (situacion.golpeNumero ?? 0)) % claves.length];
};
export const esDobles = (f) => f.tipo === 'partidoEnVivo' && f.datos.partido.modalidad !== 'singles';

/** Sigue la semana desde `estado`: juega entero lo que diga `jugar` y simula el resto. `hasta(f)`: corta en ese freno, sin contestarlo. */
export async function seguir(juego, estado, { verificar, jugar = esDobles, hasta = () => false } = {}) {
  const vistos = []; const puntos = []; const terminados = [];
  while (estado.freno) {
    const f = estado.freno;
    const enVivo = f.tipo === 'partidoEnVivo';
    if (enVivo) { vistos.push(f); puntos.push(...f.datos.partido.puntosNuevos.map((x) => ({ ...x, modalidad: f.datos.partido.modalidad }))); }
    if (hasta(f, vistos)) return { vistos, puntos, terminados, estado };
    const r = await juego.enviar({ tipo: 'responder', freno: f.id, clave: !enVivo ? 'porDefecto' : jugar(f) ? contestar(f) : 'simular' });
    if (!r.ok) { verificar(false, `falló al contestar: ${r.motivo}`); break; }
    if (r.partidoTerminado) { terminados.push(r.partidoTerminado); puntos.push(...r.partidoTerminado.puntosNuevos.map((x) => ({ ...x, modalidad: r.partidoTerminado.modalidad }))); }
    estado = r.estado;
  }
  return { vistos, puntos, terminados, estado };
}
/** Un juego con los partidos en vivo prendidos (también los dobles) y, si se pide, anotado a un torneo. */
export async function empezar(partida, { verificar, ajustes = {}, inscripcion = null, guardado = null } = {}) {
  const juego = crearJuego({ partida, guardado, autoguardar: false });
  await juego.enviar({ tipo: 'ajustes', partidosEnVivo: 'todos', doblesEnVivo: true, ...ajustes });
  if (inscripcion) { const r = await juego.enviar({ tipo: 'inscribir', ...inscripcion }); if (!r.ok) verificar(false, `no se pudo anotar: ${r.motivo}`); }
  return juego;
}

/** Guarda en el freno que diga `donde`, carga en otro juego y sigue los dos con las mismas respuestas. `alGuardar` puede tocar lo guardado. */
export async function guardarYRetomar(nombre, partida, { verificar, donde, inscripcion = null, ajustes = {}, semanas = 1, jugar = () => true, alCargar = (x) => x }) {
  const guardado = crearGuardado({ almacen: crearAlmacenEnMemoria() });
  const a = await empezar(partida, { verificar, guardado, inscripcion, ajustes });
  let corte;
  for (let s = 0; s < semanas; s++) { corte = await seguir(a, (await a.enviar({ tipo: 'continuar' })).estado, { verificar, jugar, hasta: donde }); if (corte.estado.freno) break; }
  if (!corte.estado.freno) { verificar(false, `${nombre}: no se llegó al punto donde guardar`); return; }
  const visto = ({ freno }) => JSON.stringify([freno?.datos.decision, freno?.datos.partido.serie]);
  const guardo = await a.enviar({ tipo: 'guardar', ranura: 'manual1' });
  const b = crearJuego({ guardado: alCargar(guardado), autoguardar: false });
  const cargo = await b.enviar({ tipo: 'cargar', ranura: 'manual1' });
  verificar(guardo.ok && cargo.ok && visto(cargo.estado) === visto(corte.estado), `${nombre}: vuelve a la misma decisión${cargo.ok ? '' : ` (${cargo.motivo})`}`);
  if (!cargo.ok) return;
  const [x, y] = [await seguir(a, corte.estado, { verificar, jugar }), await seguir(b, cargo.estado, { verificar, jugar })];
  const huella = (r) => JSON.stringify(r.terminados.map((t) => [t.torneo, t.ronda, t.rival, t.sets, t.ganoElUsuario]));
  verificar(huella(x) === huella(y) && x.terminados.length > 0, `${nombre}: sigue y termina igual que sin guardar (${x.terminados.length} partidos)`);
}
