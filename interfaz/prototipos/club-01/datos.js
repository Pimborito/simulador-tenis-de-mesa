// De lo que contesta la API a lo que muestra Mi club. Funciones puras: no tocan la pantalla.

import { escudoDe } from '../comun/escudo.js';
import { clubDeHoy } from '../comun/europa/equipos.js';
import { escalon } from '../comun/estados.js';
import { faltaEdad } from '../comun/objetos/piezas.js';

export const RELACIONES = [[75, 'Confía mucho en vos'], [50, 'Se llevan bien'], [25, 'Se están conociendo'], [0, 'Están distantes']];

function profeALaVista({ profe, consejos, sinProfe }) {
  if (!profe) return { sinProfe: sinProfe?.texto ?? 'Tu club no tiene un profe para vos.', consejo: null };
  return { nombre: profe.nombre, caracter: profe.caracter.nombre, especialidad: profe.especialidad.nombre, relacionTexto: escalon(RELACIONES, profe.relacion)[1], consejo: consejos[0] ?? null };
}

/** Un gasto de la última semana, o `null` si no lo tuvo. */
const gastoDeHoy = ({ semana }, clave) => { const gasto = semana?.gastos.find((g) => g.clave === clave); return gasto ? { valor: gasto.valor, texto: gasto.monto } : null; };
/** Lo que pagó de cuota la última semana, o `null` si todavía no jugó ninguna. */
const cuotaDeHoy = (economia) => (economia.semana ? gastoDeHoy(economia, 'cuotaDelClub') ?? { valor: 0, texto: '$ 0' } : null);

/** Las clases particulares: si el profe le da, cuánto sale cada una y cuáles puso esta semana. */
function clasesALaVista({ catalogo, dias }) {
  const clase = catalogo.find((x) => x.tipo === 'clase');
  return { costo: clase?.costo?.texto, puestas: dias.flatMap((d) => d.franjas.filter((f) => f.actividad.tipo === 'clase').map((f) => `${d.nombre} a la ${f.nombre}`.toLowerCase())) };
}

/** El equipo personal, con cuántas semanas le alcanzaría cada uno. */
const equipoALaVista = (equipo, { saldoNumero }) => ({ ...equipo, faltaEdad: faltaEdad(equipo.opciones[0]), opciones: equipo.opciones.map((o) => ({ ...o, semanas: Math.max(0, Math.floor(saldoNumero / o.sueldo.valor)) })) });

const aLaVista = (club) => ({ clubId: club?.id, club: club?.nombre ?? 'Sin club', escudo: club ? escudoDe(club.id, club.nombre, club.identidad) : '' });

/** Todo lo que se ve en Mi club: el jugador de cuerpo entero (`figura`) y lo de cada pestaña. Viviendo en Europa, el club es el equipo de allá y `deAca`, el que lo espera (en su pestaña va con esa remera, `figuraDeAca`). `figuraDelProfe`: el profe, si se lo puede dibujar. */
export function clubALaVista({ ficha, inicio, plantilla, consejos, economia, equipo, mundo, figura, figuraDeAca = figura, figuraDelProfe = null, prenda = null, acciones }) {
  const accion = (id) => acciones.find((a) => a.id === id) ?? null;
  const { europa, clubId } = inicio; const enElMundo = europa ? null : mundo.clubes.activos.find((c) => c.id === clubId); const cuota = cuotaDeHoy(economia);
  return {
    fecha: inicio.fecha, saldo: inicio.saldo, figura,
    club: { ...aLaVista(clubDeHoy(inicio)), prenda, europa, cuota, vivirAlla: gastoDeHoy(economia, 'vidaAfuera'), zona: enElMundo?.zona, nivel: enElMundo?.nivel, socios: enElMundo?.socios, mesas: enElMundo?.mesas, entrenamiento: ficha.entrenamiento, grupo: ficha.grupoDeCompetencia },
    profe: { ...profeALaVista(consejos), figura: figuraDelProfe, pedirClases: accion('pedirClases'), dejarClases: accion('dejarClases'), clases: clasesALaVista(plantilla) },
    equipo: equipoALaVista(equipo, economia),
    pase: { figura: figuraDeAca, pase: accion('pedirPase'), cuota, grupo: ficha.grupoDeCompetencia, profe: consejos.profe ?? {}, deAca: aLaVista(clubId ? { id: clubId, nombre: inicio.club, identidad: inicio.identidadDelClub } : null) },
  };
}
