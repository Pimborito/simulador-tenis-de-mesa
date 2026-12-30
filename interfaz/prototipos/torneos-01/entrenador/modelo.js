// Lo que mira el entrenador en la laptop: sus alumnos y los torneos de cada uno. Equipos, rankings y clubes son las mismas secciones del jugador (../modelo.js).

import { escudoDe } from '../../comun/escudo.js';
import { clubDeHoy } from '../../comun/europa/equipos.js';
import { retratoDe, ropaDe } from '../../comun/persona/persona.js';
import { jugadoALaVista } from '../datos.js';
import { s } from '../modelo.js';
import { enviar, ver } from '../servicio.js';

const mayuscula = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1);

export async function leerTodoDelEntrenador() {
  const [inicio, plantel, economia, { datos: torneos }, { estado }] = await Promise.all([ver('inicio'), ver('plantel'), ver('economia'), enviar('ver', { pantalla: 'torneosDeAlumnos' }), enviar('estado')]);
  const club = clubDeHoy(inicio); const ropa = await ropaDe(club);
  const jugadosDe = new Map(torneos.historial.map((a) => [a.id, a.jugados]));
  const alumnos = await Promise.all(plantel.alumnos.map(async ({ id, completo, categoria, nivel, aspecto, sexo, edad, mano }) => ({
    id, nombre: completo, categoria, nivel, jugados: jugadosDe.get(id) ?? 0, cara: await retratoDe({ aspecto, sexo, edad, mano, ropa }, { encuadre: 'cara', enChico: true }),
  })));
  Object.assign(s, {
    alumnos, nombreDelClub: club?.nombre ?? '', exAlumnos: torneos.historial.filter((a) => !a.sigueSiendoAlumno), idsDeAlumnos: new Set(alumnos.map((a) => a.id)),
    saldoTexto: economia.saldo, fecha: mayuscula(estado.fechaEscrita), escudo: club ? escudoDe(club.id, club.nombre, club.identidad) : '',
  });
  s.equipos.alumnos = s.idsDeAlumnos;
}

/** Su afiche de equipo no dice "Tu equipo", y si jugó por tu club lleva tu escudo. */
function deUnAlumno(torneo) {
  const visto = { ...jugadoALaVista(torneo), deAlumno: true };
  return visto.serie?.equipo === s.nombreDelClub ? { ...visto, escudo: s.escudo } : visto;
}

/** Los torneos de un año de uno, el último si no se pide otro. Sin torneos guardados queda `torneos` vacío. */
export async function leerAlumno(id, anio) {
  const { datos: { detalle } } = await enviar('ver', { pantalla: 'torneosDeAlumnos', alumnoId: id, ...(anio && { anio }) });
  const delPlantel = s.alumnos.find((a) => a.id === id); const seFue = s.exAlumnos.find((a) => a.id === id);
  s.alumno = {
    id, nombre: delPlantel?.nombre ?? seFue?.nombre ?? '', cara: delPlantel?.cara ?? null, categoria: delPlantel?.categoria ?? null, nivel: delPlantel?.nivel ?? null, sigueSiendoAlumno: Boolean(delPlantel),
    anios: detalle?.anios ?? [], anio: detalle?.anio ?? null, torneos: (detalle?.torneos ?? []).map(deUnAlumno),
  };
}
