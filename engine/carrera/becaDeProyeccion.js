// La beca de proyección (v0.159.0; números y textos en data/becaDeProyeccion.js). Vive en `usuario.becaDeProyeccion` (opcional):
// { desde, merito (semanas absolutas), motivo, usados, lejos }. Cada semana jugada se revisa (`revisarLaBeca`) y cada viaje que paga se descuenta.

import { BECA_DE_PROYECCION as B } from '../../data/becaDeProyeccion.js';
import { idsDeLaSeleccion } from '../internacional/seleccion.js';
import { torneosInternacionalesDeLaSemana } from '../internacional/mundoExterior.js';
import { puestoMundial } from '../internacional/rankingMundial.js';
import { semanaAbsoluta } from '../internacional/mundoExterior.js';
import { llenar } from '../textos.js';

const esLejos = (destino) => destino === 'otroContinente' || destino === 'europa';

/** Si la beca le paga hoy un viaje a ese destino (ver destinoDelTorneo). */
export function laBecaCubre(usuario, destino) {
  const beca = usuario.becaDeProyeccion;
  if (!beca || destino === 'local' || destino === 'aCasa') return false;
  return beca.usados < B.viajes && (!esLejos(destino) || beca.lejos < B.fueraDeAmerica);
}

/** Descuenta de la beca un viaje, si lo cubre. */
export function usarLaBeca(usuario, destino) {
  if (!laBecaCubre(usuario, destino)) return false;
  usuario.becaDeProyeccion.usados += 1;
  if (esLejos(destino)) usuario.becaDeProyeccion.lejos += 1;
  return true;
}

/** Lo que hizo esa semana que alcanza para la beca, escrito (null si nada). */
export function meritoDeLaSemana({ mundo, usuario }, r, anio, semana) {
  const { id } = usuario;
  for (const torneo of r.continentales ?? []) {
    const llego = torneo.competencias.some((c) => c.prueba === 'individual' && c.argentinos.some((a) => a.ids.includes(id) && (a.llave ?? 'A') === 'A' && a.nivel <= B.podio));
    if (llego) return llenar(B.meritos.continental, { torneo: torneo.nombre });
  }
  const enCasa = new Set(torneosInternacionalesDeLaSemana(anio, semana).filter((t) => t.pais === 'argentina').map((t) => t.tipo));
  const enLaFinal = (r.internacional ?? []).find((w) => B.torneosJuveniles.includes(w.tipo) && enCasa.has(w.tipo) && w.prueba !== 'mixto'
    && w.argentinos.some((a) => a.id === id && a.ronda !== null && a.ronda <= B.podio));
  if (enLaFinal) return llenar(B.meritos.wtt, { torneo: enLaFinal.nombre });
  for (const [categoria, hasta] of Object.entries(B.ranking)) {
    const puesto = puestoMundial(mundo.internacional.ranking, categoria, id);
    if (puesto !== null && puesto <= hasta) return llenar(B.meritos.ranking, { puesto, categoria: B.categorias[categoria] });
  }
  return null;
}

/**
 * Después de la semana: la gana, la renueva o se le termina. La pide un titular de la Selección (del año o del anterior, que la nueva puede no estar armada).
 * @returns {Array<{ tipo: 'becaDeProyeccion', que: 'ganada'|'renovada'|'perdida', texto: string }>}
 */
export function revisarLaBeca(partida, r, anio, semana) {
  const { mundo, usuario } = partida;
  const ahora = semanaAbsoluta(anio, semana);
  const beca = usuario.becaDeProyeccion;
  const titular = [anio, anio - 1].some((a) => idsDeLaSeleccion(mundo, a).has(usuario.id));
  const puede = titular && usuario.edad <= B.edadMaxima;
  const motivo = meritoDeLaSemana(partida, r, anio, semana);
  const nueva = () => ({ desde: ahora, merito: ahora, motivo, usados: 0, lejos: 0 });
  const aviso = (que) => [{ tipo: 'becaDeProyeccion', que, texto: llenar(B.avisos[que], { motivo: usuario.becaDeProyeccion?.motivo, viajes: B.viajes, lejos: B.fueraDeAmerica }) }];

  if (!beca) {
    if (!motivo || !puede) return [];
    usuario.becaDeProyeccion = nueva();
    return aviso('ganada');
  }
  if (motivo) Object.assign(beca, { merito: ahora, motivo });
  if (ahora - beca.desde < B.semanas) return [];
  if (puede && beca.merito > beca.desde) {
    usuario.becaDeProyeccion = { ...nueva(), motivo: beca.motivo };
    return aviso('renovada');
  }
  delete usuario.becaDeProyeccion;
  return aviso('perdida');
}
