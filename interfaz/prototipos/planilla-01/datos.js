// De lo que contesta la API a lo que muestra la planilla. Funciones puras: no tocan la pantalla.

import { pizarraALaVista, mayuscula, plural } from '../pizarra-01/datos.js';
import { CON_RENGLON, enOtraParte, marcasPropias } from './datos-de-acciones.js';

export { plural };
export const enLista = (nombres) => (nombres.length > 1 ? `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)}` : nombres[0]);

/** Las columnas, en orden. La del pedido solo está si alguien pidió algo. */
const COLUMNAS = [
  { clave: 'aceptarPedidos', nombre: 'Pedido' }, { clave: 'charlas', nombre: 'Charla' }, { clave: 'psicologo', nombre: 'Psicólogo' }, { clave: 'videos', nombre: 'Video' }, { clave: 'kinesiologia', nombre: 'Kinesio' },
];
const MARCA_CORTA = { lesion: 'Lesión', estres: 'Estrés', animo: 'Ánimo bajo' };
const REDES_MAXIMO = 4; // cuántas publicaciones por semana acepta el motor

/** Lo que propone el principal (de principal, lo que uno mismo marcaría) y todavía no está anotado: `clave|id`. */
const enLapiz = (cosas) => new Set(cosas.filter((c) => !c.hecho && c.accion.mensaje === 'alternar').map((c) => `${c.accion.clave}|${c.accion.id}`));

function casilleros(a, lapiz, quedan) {
  const suyos = Object.fromEntries(a.haceres.map((h) => [h.clave, { marcado: h.hecho, disponible: h.disponible, porQueNo: h.disponible ? null : quedan ? `${a.nombre} todavía no tiene la edad.` : 'No te quedan acciones.' }]));
  if (a.pedido) suyos.aceptarPedidos = { marcado: a.pedido.aceptado, disponible: true, ejercicio: a.pedido.ejercicio };
  for (const [clave, c] of Object.entries(suyos)) c.lapiz = lapiz.has(`${clave}|${a.id}`);
  return suyos;
}

/** Quiénes de los suyos pueden jugar una competencia, ya dicho. Sin una regla confiable (`quienes` en `null`) no se dice nada. */
function quienesPueden(quienes, alumnos) {
  if (!quienes) return null;
  if (!quienes.length) return 'Ninguno de los tuyos puede jugar';
  if (quienes.length === alumnos.length && alumnos.length > 2) return 'Pueden jugar todos tus alumnos';
  return `${quienes.length > 1 ? 'Pueden' : 'Puede'} jugar: ${enLista(alumnos.filter((a) => quienes.includes(a.id)).map((a) => a.nombre))}`;
}

/** La nota pegada: los consejos del principal o, siendo principal, la propuesta propia. */
function nota(consejos, propuesta) {
  if (consejos.disponible) return { tipo: 'consejos', titulo: `${consejos.principal.nombre.split(' ')[0]} te dice`, cosas: consejos.consejos, enUso: false };
  if (propuesta.disponible) return { tipo: 'propuesta', titulo: 'Lo que harías vos', detalle: propuesta.ojo.texto, cosas: propuesta.cosas, enUso: propuesta.enUso };
  return null;
}

function curso({ delaSemana, decisionesPuestas, proximos }) {
  const clave = delaSemana?.tipo === 'capacitacion' ? 'capacitacion' : 'curso';
  if (delaSemana) return { clave, nombre: delaSemana.texto, costo: delaSemana.costo?.texto, marcado: decisionesPuestas[clave], porQueNo: delaSemana.puedeAnotarse ? null : delaSemana.motivoDeNo };
  const proximo = proximos.find((p) => p.puedeAnotarse);
  return proximo ? { proximo: `${proximo.texto}, ${proximo.enSemanas === 1 ? 'la semana que viene' : `en ${proximo.enSemanas} semanas`}` } : null;
}

export function planillaALaVista({ plantel, fichas, inicio, entrenamientoDeAlumnos, economia, estado, presencia, torneos, consejosDelPrincipal, propuestaDeLaSemana, redes, cursos, nivelDeVida, negocios, familia, scouting }) {
  const { acciones } = inicio;
  const base = pizarraALaVista({ plantel, fichas, entrenamientos: entrenamientoDeAlumnos, estado, economia, acciones });
  const laNota = nota(consejosDelPrincipal, propuestaDeLaSemana);
  const lapiz = laNota?.tipo === 'propuesta' ? enLapiz(laNota.cosas) : new Set();
  const repetido = (nombre) => base.alumnos.filter((a) => a.nombre === nombre).length > 1; // con dos iguales, va la inicial del apellido
  const alumnos = base.alumnos.map((a) => ({
    id: a.id, nombre: repetido(a.nombre) ? `${a.nombre} ${a.completo.split(' ').at(-1)[0]}.` : a.nombre, edad: a.edad, nivel: a.nivel, sexo: a.sexo, aspecto: a.aspecto, mano: a.mano, peloAlto: a.peloAlto,
    marcas: a.avisos.filter((x) => x.tipo !== 'pedido').map((x) => ({ texto: MARCA_CORTA[x.tipo] ?? x.texto, urgente: x.urgente })),
    casilleros: casilleros(a, lapiz, acciones.quedan),
  }));
  const veces = acciones.detalle.find((d) => d.clave === 'publicar')?.acciones ?? 0;
  const { vacaciones } = nivelDeVida;
  const costo = (clave) => fichas[0]?.haceres.find((h) => h.clave === clave)?.costo;
  const datos = {
    fecha: mayuscula(estado.fechaEscrita), saldo: economia.saldo, club: base.club, acciones, alumnos, nota: laNota,
    // Para el balance y los avisos: lo que hay antes de pasar la semana, para compararlo con lo de después.
    escudo: { id: inicio.clubId, nombre: inicio.club, identidad: inicio.identidadDelClub }, estres: inicio.estres.valor,
    fichas: Object.fromEntries(fichas.map((f) => [f.id, { nombre: alumnos.find((a) => a.id === f.id).nombre, sexo: f.sexo, atributos: f.grupos.flatMap((g) => g.atributos), pedido: f.pedido?.ejercicio ?? null }])),
    columnas: COLUMNAS.filter((c) => alumnos.some((a) => a.casilleros[c.clave])), costos: ['psicologo', 'kinesiologia'].filter(costo).map((c) => `${COLUMNAS.find((x) => x.clave === c).nombre} ${costo(c)}`),
    redes: redes.porLaEdad.puede ? { veces, puedeMas: veces < REDES_MAXIMO && acciones.quedan > 0 } : null,
    vacaciones: { marcado: vacaciones.elegidas, costo: vacaciones.costo.texto, porQueNo: vacaciones.puede || vacaciones.elegidas ? null : vacaciones.motivo },
    curso: curso(cursos),
    // Lo que gasta acciones sin casillero propio (la facultad, el otro trabajo, el club, los torneos). Lo que se marca en «En qué se gastan» va aparte, en `propias`.
    ocupado: acciones.detalle.filter((d) => !['charlas', 'psicologo', 'videos', 'kinesiologia', 'publicar', 'vacaciones', 'curso', 'reventa', 'familia', 'organizarTmt'].includes(d.clave)),
    propias: marcasPropias({ acciones, negocios, familia }),
    torneos: presencia.competencias.map((c) => ({ clave: c.clave, nombre: c.texto, cuando: c.cuando, quienes: quienesPueden(c.quienes, alumnos), costo: c.costo.replace('$ ', '$\u00a0'), vas: c.vas, porQueNo: c.motivoDeNo })),
    viajes: presencia.viajes, masAdelante: torneos.masAdelante, semana: presencia.semana,
  };
  const { curso: suCurso, vacaciones: susVacaciones, redes: susRedes, propias, columnas, costos } = datos;
  const otraParte = enOtraParte({ acciones, costos, scouting, competencias: datos.torneos.length, conClub: negocios.conClub, alumnos: columnas.length > 0 });
  return { ...datos, gastos: { acciones, redes: susRedes, curso: suCurso, vacaciones: susVacaciones, propias, otraParte, ocupado: acciones.detalle.filter((d) => !CON_RENGLON.includes(d.clave)) } };
}
