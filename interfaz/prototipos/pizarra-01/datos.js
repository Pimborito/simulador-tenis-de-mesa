// De lo que contesta la API a lo que muestra la pizarra. Funciones puras: no tocan la pantalla.

import { ESTADOS, escalon } from '../comun/estados.js';

export const mayuscula = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1);
export const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

const ESTILOS = { atacante: 'Atacante', allround: 'All-round', defensor: 'Defensor' };
const MANOS = { m: { diestra: 'diestro', zurda: 'zurdo' }, f: { diestra: 'diestra', zurda: 'zurda' } };
const RELACION = [[75, 'bien'], [40, 'medio'], [0, 'mal']]; // desde qué valor, de qué color
const LO_QUE_MAS_SUBIO = 3; const SE_NOTA = 0.05; // de la semana pasada: cuántos se dicen y desde cuánto

/** Cómo se anota en la pizarra lo que ya se decidió con un alumno. */
const DECIDIDO = { charlas: 'Charla', psicologo: 'Psicólogo', videos: 'Video', kinesiologia: 'Kinesiología' };

/** Lo que se puede hacer con él esta semana. Si no se puede, por qué: la API manda solo que no. */
const hacerALaVista = ({ clave, texto, hecho, disponible, costo }, { quedan }) => ({ clave, texto, hecho, disponible, detalle: disponible ? ['1 acción', costo].filter(Boolean).join(' · ').replace('$ ', '$\u00a0') : quedan ? 'Todavía no tiene la edad' : 'No te quedan acciones' });

const estado = (clave, valor) => { const { nombre, escalones } = ESTADOS.find((e) => e.clave === clave); const [, texto, tono] = escalon(escalones, valor); return { nombre, valor, texto, tono }; };

function grupoALaVista({ nombre, atributos }) {
  const orden = [...atributos].sort((a, b) => b.valor - a.valor);
  return { nombre, promedio: Math.round(atributos.reduce((s, a) => s + a.valor, 0) / atributos.length), atributos: atributos.map((a) => ({ ...a, mejor: a.clave === orden[0].clave, flojo: a.clave === orden.at(-1).clave })) };
}

/** La última semana jugada: `null` si no hay (recién llegó o entrenó afuera). */
function semanaPasada(e) {
  if (!e?.datos) return null;
  return { sesiones: e.sesiones, ejercicios: e.ejercicios.map((x) => x.nombre), subio: e.ganancias.filter((g) => g.valor >= SE_NOTA).slice(0, LO_QUE_MAS_SUBIO).map((g) => g.nombre) };
}

function alumnoALaVista(f, entrenamiento) {
  return {
    id: f.id, nombre: f.nombre, completo: f.completo, edad: f.edad, categoria: f.categoria, nivel: f.nivel, sexo: f.sexo, aspecto: f.aspecto, mano: f.mano, peloAlto: f.aspecto.pelo === 'rodete',
    comoJuega: f.estilo ? `${ESTILOS[f.estilo] ?? f.estilo}, ${MANOS[f.sexo][f.mano]}` : null, semanas: f.semanas, enEuropa: f.viveEnEuropa,
    avisos: f.avisos, decidido: f.haceres.filter((h) => h.hecho).map((h) => DECIDIDO[h.clave]),
    pedido: f.pedido, haceres: f.haceres.map((h) => hacerALaVista(h, f.acciones)), sesion: f.sesion ?? null, plan: f.plan,
    grupos: f.grupos.map(grupoALaVista), pasada: semanaPasada(entrenamiento),
    estados: [{ nombre: 'Con vos', valor: f.relacion, tono: escalon(RELACION, f.relacion)[1] }, estado('animo', f.animo), estado('estres', f.estres)], lesion: f.lesion, volviendo: f.volviendo,
  };
}

/** Primero los que necesitan algo. Un pedido cuenta igual después de aceptarlo: las fotos no cambian de lugar mientras se decide. */
const urgencia = (a) => (a.avisos.some((x) => x.urgente) ? 2 : a.pedido || a.avisos.length ? 1 : 0);
const enOrden = (alumnos) => alumnos.sort((a, b) => urgencia(b) - urgencia(a) || b.nivel - a.nivel || a.completo.localeCompare(b.completo));

export function pizarraALaVista({ plantel, fichas, entrenamientos, estado: { fechaEscrita }, economia, acciones }) {
  const porId = new Map(entrenamientos.alumnos.map((e) => [e.id, e]));
  const alumnos = enOrden(fichas.map((f) => alumnoALaVista(f, porId.get(f.id))));
  return { fecha: mayuscula(fechaEscrita), saldo: economia.saldo, club: { id: plantel.clubId, identidad: plantel.identidadDelClub }, acciones, hayPedidos: plantel.hayPedidos, todosAceptados: plantel.todosAceptados, alumnos, alumno: Object.fromEntries(alumnos.map((a) => [a.id, a])) };
}
