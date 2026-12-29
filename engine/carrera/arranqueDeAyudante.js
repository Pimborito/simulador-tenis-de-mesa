// Arrancar una vida de ayudante (v0.157.0): se crea al jugador adulto como en los otros arranques y, en vez de jugar, pasa a entrenador con el pasado que eligió
// (DE_AYUDANTE de data/carrera.js). No se le inventa historia: no tiene años, títulos ni medallas de jugador, así que las metas y el legado cuentan solo lo que haga
// de entrenador. Lo usan la partida nueva y el renacer.

import { DE_AYUDANTE, RELACION_PROFE } from '../../data/carrera.js';
import { llevarANivel } from '../jugador.js';
import { ponerReputacion } from '../reputacion.js';
import { limitar } from '../util.js';
import { crearEntrenador, iniciarComoAyudante } from '../entrenador/etapa.js';
import { alumnosDelEntrenador } from '../entrenador/profeDelUsuario.js';
import { arrancarAtributos, elegirTipo } from '../entrenador/atributosDelEntrenador.js';
import { TIPOS_DE_ENTRENADOR } from '../../data/atributosDeEntrenador.js';
import { resumenDeLegado } from './legado.js';

/** Por qué no se puede empezar con ese arranque y ese pasado, o null si se puede. */
export function motivoDeNoPasado(arranque, pasado, tipo) {
  if (arranque !== DE_AYUDANTE.arranque) return null;
  if (tipo && !TIPOS_DE_ENTRENADOR[tipo]) return `Tipo de entrenador desconocido: ${tipo}`;
  return DE_AYUDANTE.pasados[pasado] ? null : `Para empezar de ayudante hay que elegir el pasado: ${Object.keys(DE_AYUDANTE.pasados).join(', ')}`;
}

/** Pasa una vida recién creada a la etapa entrenador, de ayudante en su club. */
export function empezarDeAyudante(partida, pasado, tipo) {
  const datos = DE_AYUDANTE.pasados[pasado];
  const { usuario, mundo, carrera } = partida;

  llevarANivel(usuario, datos.nivel);
  for (const [ambito, valor] of Object.entries(datos.reputacion)) ponerReputacion(usuario, ambito, valor);
  usuario.experienciaEntrenador = datos.practica;
  Object.assign(usuario.formacion, { nivel: DE_AYUDANTE.curso, modulos: {} });
  usuario.retirado = true;

  carrera.cierre = { motivo: DE_AYUDANTE.arranque, anio: mundo.anio, semana: mundo.semana, edad: usuario.edad, clubId: usuario.clubId };
  carrera.hastaDonde = pasado; // los pasados se llaman como los escalones (ver engine/carrera/hastaDonde.js)
  partida.etapa = 'entrenador';
  partida.entrenador = crearEntrenador(partida);
  partida.entrenador.pasado = { clave: pasado, anio: mundo.anio };
  partida.entrenador.atributos = arrancarAtributos(usuario, partida.entrenador); // el pasado pesa en el reparto
  if (tipo) elegirTipo(partida.entrenador, tipo);
  iniciarComoAyudante(partida, usuario.clubId);

  for (const alumno of alumnosDelEntrenador(mundo, partida.entrenador)) {
    alumno.relacionProfe = Math.round(limitar((alumno.relacionProfe ?? RELACION_PROFE.inicial) + datos.relacionAlumnos, 0, 100));
  }
  const { principal } = partida.entrenador;
  if (principal) principal.relacion = limitar(principal.relacion + datos.relacionPrincipal, 0, 100);
  partida.legado = resumenDeLegado(partida);
}
