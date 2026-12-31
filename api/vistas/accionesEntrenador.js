// "Acciones de la semana" (v0.68.0): lo que el entrenador pidió en su última semana jugada y qué pasó con cada cosa (hecha,
// sin tiempo, sin plata, alumno muy chico o ya no disponible), con las acciones que tenía y las que gastó. Sale de lo ya
// calculado por `jugarSemanaEntrenador` (`partida.ultimaSemana.acciones`); no cambia nada de la partida.

const TEXTO_DEL_TIPO = {
  charla: 'Charla', psicologo: 'Psicólogo', kinesiologia: 'Kinesiología', video: 'Análisis de video', publicar: 'Publicación en redes',
  scouting: 'Scouting', reclutar: 'Reclutar', reventa: 'Reventa de material', tmt: 'TMT propio', vacaciones: 'Vacaciones', familia: 'En familia', estudio: 'Facultad', trabajo: 'Tu otro trabajo', gira: 'Gira de un alumno', beca: 'Beca en Mirandela',
};
const TEXTO_DEL_ESTADO = {
  hecha: 'Hecha', sinTiempo: 'No alcanzaron las acciones', sinPlata: 'No alcanzó la plata', sinEdad: 'El alumno es muy chico', noDisponible: 'No disponible',
};

const VACIA = { semana: null, tiempo: { libre: 0, usadas: 0, quedan: 0 }, acciones: [], resumen: { pedidas: 0, hechas: 0, noHechas: 0 } };

export function vistaDeAccionesDeLaSemana(partida) {
  const u = partida.ultimaSemana?.acciones;
  if (!u) return VACIA;
  const nombreDe = (id) => (id == null ? null : partida.mundo.jugadores.find((j) => j.id === id)?.nombre ?? null);
  const acciones = u.efectivas.map((e, i) => ({
    id: `${u.anio}-${u.semana}-${i}`, tipo: e.tipo, tipoTexto: TEXTO_DEL_TIPO[e.tipo] ?? e.tipo,
    alumnoId: e.alumnoId, alumno: nombreDe(e.alumnoId),
    estado: e.estado, estadoTexto: TEXTO_DEL_ESTADO[e.estado] ?? e.estado, hecha: e.estado === 'hecha', motivo: e.motivo ?? null,
  }));
  const hechas = acciones.filter((a) => a.hecha).length;
  return {
    semana: { anio: u.anio, semana: u.semana },
    tiempo: { libre: u.tiempo.libre, usadas: u.tiempo.usadas, quedan: Math.max(0, u.tiempo.libre - u.tiempo.usadas) },
    acciones,
    resumen: { pedidas: acciones.length, hechas, noHechas: acciones.length - hechas },
  };
}
