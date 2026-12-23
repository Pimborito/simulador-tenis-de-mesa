// El inicio del entrenador (v0.46): la semana, lo que necesita atención, las competencias de los alumnos y lo que se puede
// hacer (con lo que cuesta cada cosa).

import { ROLES, ACCIONES, PRESENCIA } from '../../data/entrenador.js';
import { ENTRENADOR } from '../../data/economia.js';
import { precio } from '../../engine/economia/cuenta.js';
import { competenciasDeLaSemana } from './competencias.js';
import { alumnosDelEntrenador } from '../../engine/entrenador/profeDelUsuario.js';
import { costoDeUnViaje } from '../../engine/entrenador/nivelDeVida.js';
import { estresDelEntrenador } from './nivelDeVida.js';
import { alumnosOrdenados, accionesDeLaSemana, cupo, nombreDelEjercicio, lesionDelAlumno, redondear, pesosEnPantalla } from './comun.js';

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

const accionesTexto = (n) => `${n} ${n === 1 ? 'acción' : 'acciones'}`;

export function vistaDeInicio(partida, decisiones = {}) {
  const { entrenador, mundo, economia } = partida;
  const club = mundo.clubes.find((c) => c.id === entrenador.clubId);
  const precioViaje = costoDeUnViaje(partida);
  const costo = (clave, extra = '') => [accionesTexto(ACCIONES[clave].costo), extra].filter(Boolean).join(' · ');
  return {
    rol: entrenador.rol ? ROLES[entrenador.rol].nombre : 'Sin club', club: club?.nombre ?? '—',
    acciones: accionesDeLaSemana(partida, decisiones),
    alumnos: { tiene: alumnosOrdenados(partida, decisiones).length, cupo: cupo(partida) },
    estres: estresDelEntrenador(partida),
    prestigio: redondear(entrenador.prestigio),
    sueldo: pesosEnPantalla(economia.semana?.ingresos?.sueldo ?? 0),
    avisos: avisosDelInicio(partida, decisiones),
    competencias: competenciasDeLaSemana(partida, decisiones).map((c) => ({ texto: c.texto, dia: c.dia, enVivo: c.importante })),
    // Lo que se puede hacer y lo que cuesta. Lo que ya tiene pantalla lleva a ella; el resto queda en gris hasta que se arme.
    haceres: [
      { texto: 'Plan de sesiones', costo: '', destino: null },
      { texto: 'Charla con un alumno', costo: costo('charla'), destino: { pantalla: 'plantel' } },
      { texto: 'Psicólogo', costo: costo('psicologo', pesosEnPantalla(precio(economia, ENTRENADOR.psicologoDeAlumno))), destino: { pantalla: 'plantel' } },
      { texto: 'Kinesiología', costo: costo('kinesiologia', pesosEnPantalla(precio(economia, ENTRENADOR.kinesiologiaDeAlumno))), destino: { pantalla: 'plantel' } },
      { texto: 'Analizar un video', costo: costo('video'), destino: { pantalla: 'plantel' } },
      { texto: 'Ir a ver a un chico', costo: costo('scouting', `viaje ${pesosEnPantalla(precioViaje)}`), destino: null },
      { texto: 'A dónde vas', costo: `${PRESENCIA.acciones} por competencia · viaje a tu cargo`, destino: { pantalla: 'presencia' } },
      { texto: 'Publicar en redes', costo: costo('publicar'), destino: null },
    ],
  };
}
