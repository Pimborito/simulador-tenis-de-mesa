// El inicio del entrenador (v0.46): la semana, lo que necesita atención y lo que se puede hacer.

import { ROLES } from '../../data/entrenador.js';
import { pesos } from '../../engine/economia/cuenta.js';
import { alumnosOrdenados, accionesDeLaSemana, cupo, nombreDelEjercicio, lesionDelAlumno, redondear } from './comun.js';
import { alumnosDelEntrenador } from '../../engine/entrenador/profeDelUsuario.js';

/**
 * Lo que requiere atención, de lo más urgente a lo menos: una lista de { urgente, titulo, detalle, etiqueta, destino }.
 * El destino es la pantalla a la que lleva el enlace; null si todavía no existe.
 */
export function avisosDelInicio(partida, decisiones = {}) {
  const avisos = [];
  const alumnos = new Map(alumnosDelEntrenador(partida.mundo, partida.entrenador).map((a) => [a.id, a]));
  for (const r of alumnosOrdenados(partida, decisiones)) {
    const a = alumnos.get(r.id);
    for (const aviso of r.avisos) {
      if (aviso.tipo === 'lesion') {
        const l = lesionDelAlumno(a);
        avisos.push({ urgente: true, titulo: `${r.nombre} ${r.apellido} se lesionó: ${l.zona.toLowerCase()} ${l.gravedad}`,
          detalle: `Vuelve en unas ${l.semanasRestantes} semanas · kinesiología la acorta`, etiqueta: 'Alumnos', destino: { pantalla: 'ficha', id: r.id } });
      } else if (aviso.tipo === 'estres') {
        avisos.push({ urgente: aviso.urgente, titulo: `${r.nombre} ${r.apellido} ${aviso.urgente ? 'está al límite' : 'está muy estresado'}`,
          detalle: `Estrés ${r.estres} · charla o psicólogo`, etiqueta: 'Alumnos', destino: { pantalla: 'ficha', id: r.id } });
      } else if (aviso.tipo === 'pedido') {
        const rechazos = a.pedidoAlProfe.rechazosSeguidos ?? 0;
        avisos.push({ urgente: false, titulo: `${r.nombre} ${r.apellido} pidió ${nombreDelEjercicio(a.pedidoAlProfe.ejercicio)}`,
          detalle: rechazos ? `Se lo rechazaron ${rechazos === 1 ? 'una vez' : `${rechazos} veces`} · aceptar o no` : 'Aceptar o no', etiqueta: 'Alumnos', destino: { pantalla: 'ficha', id: r.id } });
      }
    }
  }
  for (const oferta of partida.ofertasPendientes.entrenador.filter((o) => o.rol === 'principal')) {
    const club = partida.mundo.clubes.find((c) => c.id === oferta.clubId);
    avisos.push({ urgente: false, titulo: `${club?.nombre ?? 'Un club'} te ofrece ser principal`, detalle: 'Respondé antes de que abra el libro de pases', etiqueta: 'Carrera', destino: null });
  }
  return avisos.sort((a, b) => Number(b.urgente) - Number(a.urgente));
}

export function vistaDeInicio(partida, decisiones = {}) {
  const { entrenador, mundo, economia } = partida;
  const club = mundo.clubes.find((c) => c.id === entrenador.clubId);
  const alumnos = alumnosOrdenados(partida, decisiones);
  const relacionMedia = alumnos.length ? redondear(alumnos.reduce((s, a) => s + a.relacion, 0) / alumnos.length) : 0;
  return {
    rol: entrenador.rol ? ROLES[entrenador.rol].nombre : 'Sin club', club: club?.nombre ?? '—',
    acciones: accionesDeLaSemana(partida, decisiones),
    alumnos: { tiene: alumnos.length, cupo: cupo(partida) },
    prestigio: redondear(entrenador.prestigio),
    sueldo: pesos(economia.semana?.ingresos?.sueldo ?? 0),
    relacionMedia,
    avisos: avisosDelInicio(partida, decisiones),
    // Lo que se puede hacer: lo que ya tiene pantalla lleva a ella; el resto queda en gris hasta que se arme.
    haceres: [
      { texto: 'Charla con un alumno', destino: { pantalla: 'plantel' } },
      { texto: 'Plan de sesiones', destino: null },
      { texto: 'Psicólogo', destino: { pantalla: 'plantel' } },
      { texto: 'Kinesiología', destino: { pantalla: 'plantel' } },
      { texto: 'Analizar un video', destino: { pantalla: 'plantel' } },
      { texto: 'Ir a ver a un chico', destino: null },
      { texto: 'A dónde vas', destino: null },
      { texto: 'Publicar en redes', destino: null },
    ],
  };
}
