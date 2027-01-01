// Las pantallas que se pueden pedir con el mensaje `ver` (v0.49): cada una lee la partida y devuelve datos listos para dibujar.
// `para` dice en qué etapa tiene sentido; pedir una que no va con la etapa da un error claro.

import { vistaDelMarco } from './vistas/marco.js';
import { vistaDeConsejos } from './vistas/consejos.js';
import { vistaDelPlanDelProfe, vistaDelAvisoDelPlan } from './vistas/planDelProfe.js';
import { vistaDeLaPropuesta } from './vistas/propuestaDeLaSemana.js';
import { vistaDelPuestoDePrincipal } from './vistas/puestoDePrincipal.js';
import { vistaDeConsejosDelPrincipal, consejosDelPrincipalPublicos } from './vistas/consejosDelPrincipal.js';
import { vistaDeInicio } from './vistas/inicio.js';
import { vistaDelPlantel } from './vistas/plantel.js';
import { vistaDeLaFicha } from './vistas/ficha.js';
import { vistaDeTorneos } from './vistas/torneos.js';
import { vistaDePresencia } from './vistas/presencia.js';
import { vistaDeAccionesDeLaSemana } from './vistas/accionesEntrenador.js';
import { vistaDelEntrenamientoDeAlumnos } from './vistas/entrenamientoAlumnos.js';
import { vistaDeTorneosDeAlumnos } from './vistas/torneosDeAlumnos.js';
import { vistaDelPlanTactico } from './vistas/planTactico.js';
import { vistaDeTorneosDeAfuera } from './vistas/torneosDeAfuera.js';
import { vistaDelNivelDeVida } from './vistas/nivelDeVida.js';
import { vistaDelEquipoPropio } from './vistas/equipoPropio.js';
import { vistaDeLosBienes } from './vistas/bienes.js';
import { vistaDelEquipoPersonal } from './vistas/equipoPersonal.js';
import { vistaDeLaEscuelita } from './vistas/escuelita.js';
import { vistaDeAltoRendimiento } from './vistas/altoRendimiento.js';
import { vistaDeBecas } from './vistas/becas.js';
import { vistaDeLaPareja } from './vistas/parejaDeDobles.js';
import { vistaDeLaCronologia } from './vistas/cronologia.js';
import {
  vistaDeInicioJugador, vistaDeFichaJugador, vistaDePlantilla, vistaDeInscripciones, vistaDeRanking, vistaDelEntrenamientoDeLaSemana,
} from './vistas/jugador.js';
import { vistaDelEstudioYElTrabajo } from './vistas/estudioYTrabajo.js';
import { vistaDeEconomia, vistaDeHistorialDeEconomia } from './vistas/economia.js';
import { vistaDeTorneosJugados } from './vistas/torneosJugados.js';
import { vistaDelClub } from './vistas/club.js';
import { vistaDeLosTorneosQueVienen } from './vistas/torneosQueVienen.js';
import { vistaDeRedes } from './vistas/redes.js';
import { vistaDeLaCarreraDeCampeones } from './vistas/carreraDeCampeones.js';
import { vistaDelRankingNacional } from './vistas/rankingNacional.js';
import { vistaDelRankingTmt } from './vistas/rankingTmt.js';
import { vistaDeTorneosPorEquipos } from './vistas/torneosPorEquipos.js';
import { vistaDeLaVidaDePrueba } from './vistas/vidaDePrueba.js';
import { vistaDelMundo } from './vistas/mundo.js';
import { vistaDeLaSeleccionDelJugador } from './vistas/seleccionDelJugador.js';
import { vistaDeLaHistoria } from './vistas/historia.js';
import { vistaDelLegado } from './vistas/legado.js';
import { vistaDeScouting } from './vistas/scouting.js';
import { vistaDeCursos } from './vistas/cursos.js';
import { vistaDeAtributosDelEntrenador } from './vistas/atributosEntrenador.js';
import { vistaDelTecnico } from './vistas/tecnico.js';
import { vistaDeNegocios } from './vistas/negocios.js';
import { vistaDePruebas } from './vistas/pruebas.js';
import { vistaDelPedido } from './vistas/pedidoAlProfe.js';
import { vistaDelHogar } from './vistas/hogar.js';

export const PANTALLAS = {
  // Jugador
  inicioJugador: { para: ['jugador'], datos: (partida, d) => ({ ...vistaDeInicioJugador(partida, d), avisoDelPlan: vistaDelAvisoDelPlan(partida, d) }) },
  fichaJugador: { para: ['jugador'], datos: (partida) => vistaDeFichaJugador(partida) },
  plantilla: { para: ['jugador'], datos: (partida, d) => ({ ...vistaDePlantilla(partida, d), avisoDelPlan: vistaDelAvisoDelPlan(partida, d), ...vistaDelPedido(partida, d) }) },
  inscripciones: { para: ['jugador'], datos: (partida, d) => vistaDeInscripciones(partida, d) },
  ranking: { para: ['jugador'], datos: (partida) => vistaDeRanking(partida) },
  entrenamientoDeLaSemana: { para: ['jugador'], datos: (partida) => vistaDelEntrenamientoDeLaSemana(partida) },
  cronologiaDeLaSemana: { para: ['jugador'], datos: (partida) => vistaDeLaCronologia(partida) },
  planDelProfe: { para: ['jugador'], datos: (partida, d) => vistaDelPlanDelProfe(partida, d) },
  planTactico: { para: ['jugador'], datos: (partida) => vistaDelPlanTactico(partida) },
  torneosQueVienen: { para: ['jugador'], datos: (partida, d) => vistaDeLosTorneosQueVienen(partida, d) },
  torneosDeAfuera: { para: ['jugador'], datos: (partida, d) => vistaDeTorneosDeAfuera(partida, d) },
  parejaDeDobles: { para: ['jugador'], datos: (partida) => vistaDeLaPareja(partida) },
  seleccion: { para: ['jugador'], datos: (partida, d) => vistaDeLaSeleccionDelJugador(partida, d) },
  consejos: { para: ['jugador'], datos: (partida) => vistaDeConsejos(partida) },
  equipoPersonal: { para: ['jugador'], datos: (partida) => vistaDelEquipoPersonal(partida) },
  // Entrenador
  inicio: { para: ['entrenador'], datos: (partida, d) => ({ ...vistaDeInicio(partida, d), consejosDelPrincipal: consejosDelPrincipalPublicos(partida, d) }) },
  consejosDelPrincipal: { para: ['entrenador'], datos: (partida, d) => vistaDeConsejosDelPrincipal(partida, d) },
  puestoDePrincipal: { para: ['entrenador'], datos: (partida) => vistaDelPuestoDePrincipal(partida) },
  propuestaDeLaSemana: { para: ['entrenador'], datos: (partida, d) => vistaDeLaPropuesta(partida, d) },
  plantel: { para: ['entrenador'], datos: (partida, d) => vistaDelPlantel(partida, d) },
  ficha: { para: ['entrenador'], datos: (partida, d, p) => vistaDeLaFicha(partida, p.id, d) },
  torneos: { para: ['entrenador'], datos: (partida, d) => vistaDeTorneos(partida, d) },
  presencia: { para: ['entrenador'], datos: (partida, d) => vistaDePresencia(partida, d) },
  atributosDelEntrenador: { para: ['entrenador'], datos: (partida, decisiones) => vistaDeAtributosDelEntrenador(partida, decisiones) },
  accionesDeLaSemana: { para: ['entrenador'], datos: (partida) => vistaDeAccionesDeLaSemana(partida) },
  torneosDeAlumnos: { para: ['entrenador'], datos: (partida, d, p) => vistaDeTorneosDeAlumnos(partida, p) },
  entrenamientoDeAlumnos: { para: ['entrenador'], datos: (partida) => vistaDelEntrenamientoDeAlumnos(partida) },
  nivelDeVida: { para: ['entrenador'], datos: (partida, d) => vistaDelNivelDeVida(partida, d) },
  escuelita: { para: ['entrenador'], datos: (partida) => vistaDeLaEscuelita(partida) },
  equipoPropio: { para: ['entrenador'], datos: (partida, d) => vistaDelEquipoPropio(partida, d) },
  becas: { para: ['entrenador'], datos: (partida, d, p) => vistaDeBecas(partida, d, p) },
  scouting: { para: ['entrenador'], datos: (partida, d) => vistaDeScouting(partida, d) },
  // SOLO PARA PRUEBAS: la ficha oculta (techo y avance). Se borra esta línea y el archivo y no pasa nada.
  pruebas: { para: ['jugador', 'entrenador'], datos: (partida) => vistaDePruebas(partida) },
  negocios: { para: ['entrenador'], datos: (partida, d) => vistaDeNegocios(partida, d) },
  tecnico: { para: ['entrenador'], datos: (partida, d) => vistaDelTecnico(partida, d) },
  torneosJugados: { para: ['jugador', 'entrenador', 'retirado'], datos: (partida, d, p) => vistaDeTorneosJugados(partida, p) },
  cursos: { para: ['jugador', 'entrenador'], datos: (partida, d) => vistaDeCursos(partida, d) },
  // Las dos etapas
  bienes: { para: ['jugador', 'entrenador'], datos: (partida) => vistaDeLosBienes(partida) },
  estudioYTrabajo: { para: ['jugador', 'entrenador'], datos: (partida) => vistaDelEstudioYElTrabajo(partida) },
  economia: { para: ['jugador', 'entrenador'], datos: (partida, d) => vistaDeEconomia(partida, d) },
  historialEconomia: { para: ['jugador', 'entrenador'], datos: (partida, d, p) => vistaDeHistorialDeEconomia(partida, p) },
  redes: { para: ['jugador', 'entrenador'], datos: (partida, d) => vistaDeRedes(partida, d) },
  historia: { para: ['jugador', 'entrenador', 'retirado'], datos: (partida) => vistaDeLaHistoria(partida) },
  familia: { para: ['jugador', 'entrenador'], datos: (partida, decisiones) => vistaDelHogar(partida, decisiones) },
  legado: { para: ['jugador', 'entrenador', 'retirado'], datos: (partida) => vistaDelLegado(partida) },
  carreraDeCampeones: { para: ['jugador', 'entrenador'], datos: (partida, d, p) => vistaDeLaCarreraDeCampeones(partida, p) },
  rankingNacional: { para: ['jugador', 'entrenador'], datos: (partida, d, p) => vistaDelRankingNacional(partida, p) },
  rankingTmt: { para: ['jugador', 'entrenador'], datos: (partida, d, p) => vistaDelRankingTmt(partida, p) },
  vidaDePrueba: { para: ['jugador', 'entrenador', 'retirado'], datos: (partida) => vistaDeLaVidaDePrueba(partida) },
  torneosPorEquipos: { para: ['jugador', 'entrenador'], datos: (partida, d, p) => vistaDeTorneosPorEquipos(partida, p) },
  mundo: { para: ['jugador', 'entrenador'], datos: (partida, d, p) => vistaDelMundo(partida, p) },
  // Solo el entrenador (con o sin club propio: sin club muestra si puede tener uno y qué se vende)
  club: { para: ['entrenador'], datos: (partida, d) => vistaDelClub(partida, d) },
  altoRendimiento: { para: ['entrenador'], datos: (partida) => vistaDeAltoRendimiento(partida) },
};

/**
 * @returns {{ ok: boolean, motivo?: string, pantalla?: string, datos?: object, marco?: object }}
 */
export function verPantalla(partida, decisiones, ticker, { pantalla, ...parametros }) {
  const def = PANTALLAS[pantalla];
  if (!def) return { ok: false, motivo: `Pantalla desconocida: "${pantalla}". Las que hay: ${Object.keys(PANTALLAS).join(', ')}` };
  if (!def.para.includes(partida.etapa)) return { ok: false, motivo: `La pantalla "${pantalla}" es para ${def.para.join(' y ')}, y ahora estás en la etapa ${partida.etapa}` };
  const datos = def.datos(partida, decisiones, parametros);
  if (datos === null) return { ok: false, motivo: 'No existe eso (por ejemplo, un alumno que ya no es tuyo)' };
  const marco = partida.etapa === 'entrenador' ? vistaDelMarco(partida, decisiones, ticker) : null;
  return { ok: true, pantalla, datos, marco };
}
