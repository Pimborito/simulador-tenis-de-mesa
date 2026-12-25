// Los avisos y las decisiones del motor, cada uno como el papel que le toca. Los textos y las opciones llegan escritos de la API.

import { limpio } from '../../cuaderno-01/dibujos.js';
import { escudoDe } from '../escudo.js';

/** Qué papel lleva cada tipo de aviso. Los que no están van en una circular del club. */
const PAPELES = {
  lesion: 'certificado', carreraTerminada: 'certificado',
  ofertaClub: 'carta', ofertaEuropa: 'carta', ofertaEntrenador: 'carta', ofertaSponsor: 'carta', sponsorVencido: 'carta', sponsorIncumplido: 'carta', sponsorRescindido: 'carta',
  eventoDeVida: 'mensaje', momentoViral: 'mensaje', communityManagerSeVa: 'mensaje', parejaDeDobles: 'mensaje', ayudaDeLaFamilia: 'mensaje',
  cursoDisponible: 'folleto', cursoCompleto: 'folleto',
  finDeAnio: 'anuario', metaCumplida: 'sobre',
  deuda: 'banco', sinPlata: 'banco', semanaDeAjuste: 'banco', quiebra: 'banco', retiroForzado: 'banco',
  elegirOcupacion: 'formulario',
};
/** Lo que va impreso arriba de cada papel. */
const MEMBRETES = { certificado: 'Certificado médico', carta: '', mensaje: '', folleto: 'Curso de entrenadores', circular: 'Circular del club', anuario: '', sobre: 'Álbum de figuritas', banco: 'Aviso de la cuenta', formulario: 'Mi próximo paso' };
const A_LAS_MARCAS = { texto: 'Ver mis marcas', a: ['celular', { app: 'marcas' }] };
const A_LAS_REDES = { texto: 'Ver mis redes', a: ['celular', { app: 'redes' }] };
const A_LOS_AHORROS = { texto: 'Ver mis ahorros', a: ['lata', { objeto: 'lata' }] };
/** A dónde se puede ir desde un aviso que no pide elegir nada. */
export const DESTINOS = { deuda: A_LOS_AHORROS, sinPlata: A_LOS_AHORROS, semanaDeAjuste: A_LOS_AHORROS, sponsorVencido: A_LAS_MARCAS, sponsorIncumplido: A_LAS_MARCAS, sponsorRescindido: A_LAS_MARCAS, momentoViral: A_LAS_REDES, communityManagerSeVa: A_LAS_REDES, cursoCompleto: { texto: 'Ver los cursos', a: ['celular', { app: 'cursos' }] }, libroDePases: { texto: 'Ver los clubes', a: ['placard', { objeto: 'camiseta', parte: 'pase' }] }, lesion: { texto: 'Ver el botiquín', a: ['placard', { objeto: 'botiquin' }] } };
const pesos = (n) => `$ ${Math.round(Math.abs(n)).toLocaleString('es-AR')}`;

const opcion = (o, porDefecto) => `<button data-a="contestar:${limpio(o.clave)}" class="${o.clave === porDefecto ? 'tranquila' : ''}">${limpio(o.texto)}${o.costo ? `<small>${o.costo > 0 ? 'Cuesta' : 'Te da'} ${pesos(o.costo)}</small>` : ''}</button>`;

/** Los clubes que ofrecen algo, con su escudo. */
const escudos = ({ tipo, datos }) => (['ofertaClub', 'ofertaEntrenador'].includes(tipo) ? `<div class="aviso-escudos">${datos.ofertas.map((o) => escudoDe(o.clubId, o.club)).join('')}</div>` : '');

const dato = (que, valor) => `<div><dt>${que}</dt><dd>${limpio(valor)}</dd></div>`;
/** El resumen del año que se cerró. */
function resumenDelAnio(anio) {
  if (!anio) return '';
  const titulos = anio.titulos.map((t) => `${t.texto}${t.veces > 1 ? ` ×${t.veces}` : ''}`).join(', ');
  return `<dl>${dato('Club', anio.club?.nombre ?? 'Sin club')}${anio.division ? dato('División', anio.division) : ''}${dato('Partidos ganados', `${anio.ganados} de ${anio.partidos}`)}${dato('Títulos', titulos || 'Ninguno')}</dl>`;
}

/** @param {object} freno @param {{ escudo: string, anio?: object }} op el escudo del club del jugador y, a fin de año, el resumen; `conDestino`: si desde acá se puede ir a otra pantalla */
export function avisoDelMotor(freno, { escudo, anio = null, conDestino = false }) {
  const papel = PAPELES[freno.tipo] ?? 'circular';
  const membrete = MEMBRETES[papel]; const destino = conDestino && freno.opciones.length === 1 && DESTINOS[freno.tipo]; const varias = freno.opciones.length > 1 || destino;
  return `<article class="aviso-del-motor aviso-${papel}" role="dialog" aria-labelledby="titulo-del-aviso">
    ${membrete ? `<header>${papel === 'circular' ? escudo : ''}<span>${membrete}</span></header>` : ''}${escudos(freno)}
    <h2 id="titulo-del-aviso">${limpio(freno.titulo)}</h2><p>${limpio(freno.texto)}</p>${resumenDelAnio(anio)}
    <div class="aviso-opciones ${varias ? 'varias' : ''}">${destino ? `<button data-a="irDesde:${freno.tipo}:${limpio(freno.opciones[0].clave)}">${destino.texto}</button>` : ''}${freno.opciones.map((o) => opcion(o, varias ? freno.porDefecto ?? freno.opciones[0].clave : null)).join('')}</div></article>`;
}
