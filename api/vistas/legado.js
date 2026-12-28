// La vista del legado (v0.50.2): cómo va la vida de hoy (títulos, medallas, mejores puestos, clubes, rivales, puntaje), las metas con su
// progreso, los logros que se juntan entre vidas y las vidas anteriores. Si ya es entrenador trae también el estado del retiro. Solo lee.
// Las metas y los logros no se deciden: se cumplen solos (se revisan al cerrar el año y al retirarse) y avisan con los frenos
// `metaCumplida` y `logroNuevo`. Lo que sí se decide (retirarse, renacer) figura en `decisiones` con su `via`.

import { METAS, LOGROS, DIFICULTAD } from '../../data/metas.js';
import { NOMBRES_DIVISION } from '../../data/ranking.js';
import { LLAVES_GRAN_SLAM } from '../../data/grandSlam.js';
import { PASE_A_ENTRENADOR } from '../../data/carrera.js';
import { RETIRO } from '../../data/retiro.js';
import { resumenDeLegado, resumenDeEntrenador, puntajeDeLegado, clubDeSuVida } from '../../engine/carrera/legado.js';
import { lugarEnElAlbum } from '../../engine/carrera/album.js';
import { estadoDelRetiro, patrimonioDelUsuario } from '../../engine/carrera/retiro.js';
import { fotoDeLaVida, fotoDeLasVidas, cumple } from '../../engine/metas.js';
import { pesosEnPantalla } from './comun.js';
import { escuelitaEscrita } from './escuelita.js';

const NOMBRE_DEL_TITULO = {
  ...Object.fromEntries(Object.values(LLAVES_GRAN_SLAM).map((l) => [l.titulo, `Grand Slam, ${l.nombre}`])), superSeries: 'Súper Serie', tmt: 'TMT', interescuelas: 'Interescuelas', ligaEquipos: 'Liga de Equipos',
  copaClubes: 'Copa de Clubes', nacionales: 'Campeonato Argentino', abiertos: 'Torneos abiertos', europa: 'Ligas de Europa',
};
/** Los títulos que ganó, con su nombre y cuántas veces (v0.95.0). */
/** El nombre de un título por su clave. */
export const nombreDelTitulo = (clave) => NOMBRE_DEL_TITULO[clave] ?? clave;
export const titulosEscritos = (titulos) => Object.entries(NOMBRE_DEL_TITULO).filter(([clave]) => titulos[clave] > 0).map(([clave, texto]) => ({ clave, texto, veces: titulos[clave] }));

const TEXTO_DE_CAMPO = {
  'titulos.cualquierGrandSlam': 'Llaves del Grand Slam ganadas',
  'mejores.divisionNro': 'División (0 es Honor)', 'mejores.puestoNacional': 'Mejor puesto nacional', 'mejores.puestoMundial': 'Mejor puesto mundial', 'mejores.nivel': 'Nivel máximo',
  'entrenador.alumnosFormados': 'Alumnos formados', 'entrenador.titulosDeAlumnos': 'Títulos de tus alumnos', 'entrenador.prestigio': 'Prestigio', 'entrenador.nivelDeCurso': 'Nivel de curso',
  eventos: 'Eventos de vida vividos', edad: 'Edad', puntaje: 'Puntaje de legado', vidas: 'Vidas completas', mejorPuntaje: 'Mejor puntaje de una vida', alumnosFormados: 'Alumnos formados (todas las vidas)',
};
const textoDeCampo = (campo) => TEXTO_DE_CAMPO[campo] ?? campo.split('.').map((p) => p.replace(/([A-Z])/g, ' $1').toLowerCase()).join(' · ');
const valorEn = (foto, campo) => campo.split('.').reduce((o, k) => (o == null ? null : o[k]), foto);
const dificultad = (d) => ({ clave: d, puntos: DIFICULTAD[d] });

/** Una meta o un logro con su progreso: cada cláusula con el valor de hoy. */
function conProgreso(item, foto, hechos) {
  const hecho = hechos.get(item.id) ?? null;
  return {
    id: item.id, titulo: item.titulo, dificultad: dificultad(item.dificultad), cumplida: Boolean(hecho), figurita: lugarEnElAlbum(hecho), cuando: hecho ? { anio: hecho.anio, edad: hecho.edad ?? null } : null,
    progreso: item.cuando.map(({ campo, min, max }) => ({ campo, texto: textoDeCampo(campo), actual: valorEn(foto, campo), min: min ?? null, max: max ?? null })),
    alAlcance: !hecho && cumple(foto, item.cuando),
  };
}

function resumenDeUnaVida(v) {
  return {
    nombre: v.nombre, desde: v.desde, hasta: v.hasta, puntaje: v.puntaje, anios: v.anios, titulos: v.titulos, medallas: v.medallasInternacionales, mejores: v.mejores,
    metasCumplidas: (v.metas ?? []).length, alumnosFormados: v.entrenador?.alumnosFormados ?? 0, escuelitas: (v.entrenador?.escuelitas ?? []).map(escuelitaEscrita), retiro: v.retiro ?? null,
    patrimonio: v.retiro?.patrimonio != null ? { valor: v.retiro.patrimonio, texto: pesosEnPantalla(v.retiro.patrimonio) } : null,
  };
}

export function vistaDelLegado(partida) {
  const { usuario } = partida;
  const base = resumenDeLegado(partida);
  const entrenador = resumenDeEntrenador(partida);
  const metasHechas = new Map(partida.metas.cumplidas.map((m) => [m.id, m]));
  const logrosHechos = new Map(partida.logros.map((l) => [l.id, l]));
  const fotoVida = fotoDeLaVida(partida);
  const fotoVidas = fotoDeLasVidas(partida);
  const deDonde = clubDeSuVida(partida, base.desde.clubId);
  const metas = METAS.map((m) => conProgreso(m, fotoVida, metasHechas));
  const logros = LOGROS.map((l) => conProgreso(l, fotoVidas, logrosHechos));
  const enElAlbum = (lugar) => [...metas, ...logros].filter((x) => x.figurita === lugar).map((x) => x.id);
  const retiro = partida.etapa === 'entrenador' ? estadoDelRetiro(partida) : null;
  const decisiones = [];
  if (partida.etapa === 'jugador') decisiones.push({ clave: 'retirarse', texto: 'Retirarme de jugador y pasar a entrenador', via: 'accion', restricciones: `Desde los ${PASE_A_ENTRENADOR.retiroDesdeEdad} años; sin club ofrece las propuestas de ayudante` });
  if (partida.etapa === 'entrenador') {
    decisiones.push({ clave: 'retiroDeEntrenador', texto: 'Retirarme del todo', via: 'freno', restricciones: `Desde los ${RETIRO.edadVoluntaria} años aparece el freno \`retiroDisponible\`; a los ${RETIRO.edadObligatoria} es obligatorio; con club propio hay que vender, cerrar o traspasar a un alumno formado` });
  }
  if (partida.etapa === 'retirado') decisiones.push({ clave: 'renacer', texto: 'Empezar otra vida', via: 'accion', restricciones: 'Persona nueva o heredero con tu apellido; ver la acción `renacer` para sus parámetros' });
  return {
    etapa: partida.etapa,
    vidaActual: {
      nombre: base.nombre, arranque: base.arranque, desde: { anio: base.desde.anio, edad: base.desde.edad, club: deDonde.nombre, clubId: deDonde.id, identidadDelClub: deDonde.identidad }, aniosDeCarrera: base.anios,
      puntaje: puntajeDeLegado({ ...base, entrenador, metas: partida.metas.cumplidas }),
      titulos: base.titulos, listaDeTitulos: titulosEscritos(base.titulos), medallas: base.medallasInternacionales,
      mejores: { ...base.mejores, nombreDeLaDivision: base.mejores.division ? NOMBRES_DIVISION[base.mejores.division] : null },
      partidos: { jugados: base.partidos, ganados: base.ganados }, lesiones: base.lesiones, reputacion: base.reputacion,
      clubes: base.clubes.map((id) => clubDeSuVida(partida, id).nombre), susClubes: base.clubes.map((id) => clubDeSuVida(partida, id)), rivales: base.rivales.map((r) => ({ id: r.id, partidos: r.partidos, ganados: r.ganados })),
      redes: base.redes,
      entrenador: entrenador && { nivelDeCurso: entrenador.nivelDeCurso, prestigio: entrenador.prestigio, alumnosFormados: entrenador.alumnosFormados, titulosDeAlumnos: entrenador.titulosDeAlumnos, clubesPropios: entrenador.clubesPropios, seleccion: entrenador.seleccion, escuelitas: entrenador.escuelitas.map(escuelitaEscrita) },
      edad: usuario.edad,
    },
    metas: { cumplidas: metas.filter((m) => m.cumplida).length, total: metas.length, lista: metas },
    logros: { obtenidos: logros.filter((l) => l.cumplida).length, total: logros.length, lista: logros },
    album: { porAbrir: enElAlbum('sobre'), sueltas: enElAlbum('suelta'), pegadas: enElAlbum('pegada').length, total: metas.length + logros.length },
    vidasAnteriores: partida.vidas.map(resumenDeUnaVida),
    retiro: retiro && { ...retiro, formados: retiro.formados.map((j) => ({ id: j.id, nombre: j.nombre, edad: j.edad })), patrimonio: (() => { const p = patrimonioDelUsuario(partida); return { valor: p.patrimonio, texto: pesosEnPantalla(p.patrimonio) }; })() },
    decisiones,
  };
}
