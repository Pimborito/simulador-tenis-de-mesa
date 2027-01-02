// De lo que contesta la API a lo que muestra la hoja «Ver chicos» de la pizarra. Funciones puras: no tocan la pantalla.

import { escudoDe } from '../comun/escudo.js';
import { plural } from './datos.js';

const ESTILOS = { atacante: 'Atacante', allround: 'All-round', defensor: 'Defensor' };
const MANOS = { m: { diestra: 'diestro', zurda: 'zurdo' }, f: { diestra: 'diestra', zurda: 'zurda' } };
/** Cómo se habla de cada uno. */
const DE_QUIEN = { m: { lo: 'lo', el: 'él' }, f: { lo: 'la', el: 'ella' } };

/** Un chico que se puede ir a ver, con lo que se le puede hacer esta semana y, si no se puede, por qué. */
function chicoALaVista(j, { acciones, esPrincipal, lugaresParaReclutar, decisionesPuestas, observacionesUtiles }, viaje) {
  const informe = j.informe && { ...j.informe, sinMargen: j.informe.observaciones >= observacionesUtiles, veces: plural(j.informe.observaciones, 'vez', 'veces') };
  const sinAcciones = !j.vasAMirarlo && acciones.quedan < acciones.costoDeMirar;
  const completos = !j.vasAReclutarlo && decisionesPuestas.reclutar.length >= lugaresParaReclutar.quedan;
  const noPorque = j.motivoDeNo ?? (completos ? 'Ya invitaste a tantos como lugares te quedan' : null);
  return {
    id: j.id, nombre: j.nombre, completo: [j.nombre, j.apellido].filter(Boolean).join(' '), edad: j.edad, sexo: j.sexo, aspecto: j.aspecto, mano: j.mano,
    ...DE_QUIEN[j.sexo],
    comoJuega: j.estilo ? `${ESTILOS[j.estilo] ?? j.estilo}, ${MANOS[j.sexo][j.mano]}` : null,
    club: { id: j.clubId, identidad: j.identidadDelClub, nombre: j.club }, escudo: j.clubId ? escudoDe(j.clubId, j.club, j.identidadDelClub) : '',
    informe,
    // los que ya no están en la lista de la semana no se pueden ir a ver
    mirar: j.enLaLista ? { hecho: j.vasAMirarlo, disponible: j.vasAMirarlo || j.puedeIrAVer, detalle: sinAcciones ? `No te quedan ${acciones.costoDeMirar} acciones` : j.motivoDeNoIr ?? `${acciones.costoDeMirar} acciones · viaje ${viaje}` } : null,
    invitar: esPrincipal ? { hecho: j.vasAReclutarlo, disponible: j.vasAReclutarlo || !noPorque, detalle: noPorque && !j.vasAReclutarlo ? noPorque : `Hay un ${Math.round(j.chanceDeAceptar * 100)}\u00a0% de que diga que sí` } : null,
  };
}

const centro = ({ informe }) => (informe ? (informe.potencial.desde + informe.potencial.hasta) / 2 : 0);

export function chicosALaVista(scouting) {
  const viaje = scouting.viajeDeScouting.texto.replace('$ ', '$\u00a0');
  const aLaVista = (lista) => lista.map((j) => chicoALaVista(j, scouting, viaje));
  const deLaSemana = aLaVista(scouting.candidatos);
  const vistosAntes = aLaVista(scouting.observadosAntes).sort((a, b) => centro(b) - centro(a));
  return {
    deLaSemana, vistosAntes, porId: Object.fromEntries([...deLaSemana, ...vistosAntes].map((c) => [c.id, c])),
    acciones: scouting.acciones, viaje, esPrincipal: scouting.esPrincipal, lugares: scouting.lugaresParaReclutar, puestas: scouting.decisionesPuestas, edadMaxima: scouting.edadMaxima,
  };
}
