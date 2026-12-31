// Los avisos y las decisiones del motor, cada uno como el papel que le toca. Los textos y las opciones llegan escritos de la API.

import { limpio } from '../../cuaderno-01/dibujos.js';
import { escudoDe } from '../escudo.js';
import { equipoDe } from '../europa/equipos.js';
import { pesos } from '../objetos/plata.js';
import { EMBLEMA } from '../seleccion/emblema.js';

/** Qué papel lleva cada tipo de aviso. Los que no están van en una circular del club. */
const PAPELES = {
  lesion: 'certificado', carreraTerminada: 'certificado',
  ofertaClub: 'carta', ofertaEuropa: 'europa', renovarEnEuropa: 'europa', ofertaEntrenador: 'carta', ofertaSponsor: 'carta', sponsorVencido: 'carta', sponsorIncumplido: 'carta', sponsorRescindido: 'carta',
  eventoDeVida: 'mensaje', momentoViral: 'mensaje', communityManagerSeVa: 'mensaje', parejaDeDobles: 'mensaje', equipoPersonalSeVa: 'mensaje', ayudaDeLaFamilia: 'mensaje',
  cursoDisponible: 'folleto', cursoCompleto: 'folleto',
  finDeAnio: 'anuario', metaCumplida: 'sobre',
  deuda: 'banco', sinPlata: 'banco', semanaDeAjuste: 'banco', quiebra: 'banco', bienesVendidos: 'banco', retiroForzado: 'banco',
  elegirOcupacion: 'formulario', seleccion: 'federacion',
};
/** Lo que va impreso arriba de cada papel. */
const MEMBRETES = { certificado: 'Certificado médico', carta: '', europa: '', mensaje: '', folleto: 'Curso de entrenadores', circular: 'Circular del club', anuario: '', sobre: 'Álbum de figuritas', banco: 'Aviso de la cuenta', formulario: 'Mi próximo paso', federacion: 'Selección Argentina' };
const A_LAS_MARCAS = { texto: 'Ver mis marcas', a: ['celular', { app: 'marcas' }] };
const A_LAS_REDES = { texto: 'Ver mis redes', a: ['celular', { app: 'redes' }] };
const A_LOS_AHORROS = { texto: 'Ver mis ahorros', a: ['lata', { objeto: 'lata' }] };
/** A dónde se puede ir desde un aviso que no pide elegir nada. */
export const DESTINOS = { deuda: A_LOS_AHORROS, sinPlata: A_LOS_AHORROS, semanaDeAjuste: A_LOS_AHORROS, bienesVendidos: A_LOS_AHORROS, equipoPersonalSeVa: { texto: 'Ver mi equipo', a: ['club', { objeto: 'equipo' }] }, sponsorVencido: A_LAS_MARCAS, sponsorIncumplido: A_LAS_MARCAS, sponsorRescindido: A_LAS_MARCAS, momentoViral: A_LAS_REDES, communityManagerSeVa: A_LAS_REDES, cursoCompleto: { texto: 'Ver los cursos', a: ['celular', { app: 'cursos' }] }, seleccion: { texto: 'Ver la Selección', a: ['celular', { app: 'seleccion' }] }, libroDePases: { texto: 'Ver los clubes', a: ['club', { objeto: 'pase' }] }, grupoDeCompetencia: { texto: 'Ver mi lugar', a: ['club', { objeto: 'club', parte: 'entreno' }] }, lesion: { texto: 'Ver cómo estoy', a: ['perfil', { objeto: 'estoy', parte: 'lesiones' }] } };

const opcion = (o, porDefecto) => `<button data-a="contestar:${limpio(o.clave)}" class="${o.clave === porDefecto ? 'tranquila' : ''}">${limpio(o.texto)}${o.costo ? `<small>${o.costo > 0 ? 'Cuesta' : 'Te da'} ${pesos(o.costo)}</small>` : ''}</button>`;

/** La carta con lo que ofrecen los clubes, cada uno en su papel; abajo, la forma de quedarse como está, si la hay. */
const papelDeClubes = (titulo, texto, contratos, seQueda = '') => `<article class="aviso-del-motor aviso-carta ${contratos.length > 1 ? 'con-varias' : ''}" role="dialog" aria-labelledby="titulo-del-aviso"><h2 id="titulo-del-aviso">${limpio(titulo)}</h2><p>${limpio(texto)}</p>
    <div class="contratos">${contratos.join('')}</div>${seQueda && `<div class="aviso-opciones varias">${seQueda}</div>`}</article>`;
/** Los clubes que ofrecen algo, con su escudo. */
const escudos = ({ tipo, datos }) => (tipo === 'ofertaEntrenador' ? `<div class="aviso-escudos">${datos.ofertas.map((o) => escudoDe(o.clubId, o.club)).join('')}</div>` : '');

const dato = (que, valor) => `<div><dt>${que}</dt><dd>${limpio(valor)}</dd></div>`;
/** El resumen del año que se cerró. */
function resumenDelAnio(anio) {
  if (!anio) return '';
  const titulos = anio.titulos.map((t) => `${t.texto}${t.veces > 1 ? ` ×${t.veces}` : ''}`).join(', ');
  return `<dl>${dato('Club', anio.club?.nombre ?? 'Sin club')}${anio.division ? dato('División', anio.division) : ''}${dato('Partidos ganados', `${anio.ganados} de ${anio.partidos}`)}${dato('Títulos', titulos || 'Ninguno')}</dl>`;
}

/** Cuando la Selección cuenta más de una cosa junta, cada una va con su título. */
const textoDe = ({ tipo, texto, datos }) => (tipo === 'seleccion' && datos.avisos.length > 1 ? datos.avisos.map((a) => `<h3>${limpio(a.titulo)}</h3><p>${limpio(a.texto)}</p>`).join('') : `<p>${limpio(texto)}</p>`);

const suLugar = ({ clave, faltan }) => (clave !== 'afuera' ? 'Entrarías' : faltan === 1 ? 'Te falta 1 punto' : `Te faltan ${faltan} puntos`);
const ofertaDeClub = ({ clubId, club, identidadDelClub, tamano, cuota, grupoDeCompetencia }) => `<section class="contrato"><header>${escudoDe(clubId, club, identidadDelClub)}<div><h3>${limpio(club)}</h3><p>Club ${limpio(tamano.texto.toLowerCase())}</p></div></header>
    <dl>${dato('Cuota por semana', cuota.valor ? cuota.texto : 'No pagás')}${dato('Sus 8 mejores', suLugar(grupoDeCompetencia))}</dl><button data-a="contestar:aceptar:${limpio(clubId)}">Ir a ${limpio(club)}</button></section>`;
/** La propuesta de un club cuando él está sin trabajo (de ayudante al dejar de jugar; de principal si venía de tener club): por qué lo llama y su botón. */
const ofertaDeTrabajo = ({ clubId, club, identidadDelClub, porQue, rol }) => `<section class="contrato"><header>${escudoDe(clubId, club, identidadDelClub)}<div><h3>${limpio(club)}</h3><p>Puesto de ${rol === 'principal' ? 'entrenador principal' : 'ayudante'}</p></div></header>
    <p>${limpio(porQue)}</p><button data-a="contestar:aceptar:${limpio(clubId)}">Ir a ${limpio(club)}</button></section>`;
/** Las cartas de los clubes al dejar de jugar. Con una hay que ir: no se puede decir que no. */
const propuestasDeTrabajo = ({ titulo, texto, datos: { ofertas } }) => papelDeClubes(titulo, texto, ofertas.map(ofertaDeTrabajo));
/** La carta de otros clubes: lo que ofrece cada uno, con su botón. */
const ofertasDeClub = ({ titulo, texto, datos: { ofertas }, opciones, porDefecto }) => papelDeClubes(titulo, texto, ofertas.map(ofertaDeClub),
  `<button class="tranquila" data-a="contestar:${porDefecto}">${limpio(opciones.find((o) => o.clave === porDefecto).texto)}</button>`);

/** Un contrato de Europa: el equipo, lo que se firma y su botón. */
function contrato({ equipo: nombre, division: enQueLiga, sueldo }, plazo, boton) {
  const { id, identidad } = equipoDe(nombre); const { porSemana, texto } = sueldo; const [, division, pais] = enQueLiga.match(/^(.*?)(?: \((\D+)\))?$/);
  return `<section class="contrato"><header>${escudoDe(id, nombre, identidad)}<div><h3>${limpio(nombre)}</h3><p>${limpio([division, pais].filter(Boolean).join(' · '))}</p></div></header>
    <dl>${plazo}${porSemana ? dato('Cobrás', texto) + dato('En pesos, por semana', porSemana.texto).replace('<dd>', '<dd class="monto">') : ''}</dl>${porSemana ? '' : `<p>${limpio(texto)}.</p>`}${boton}</section>`;
}
const papelDeEuropa = (titulo, texto, contratos, seQueda) => `<article class="aviso-del-motor aviso-europa ${contratos.length > 1 ? 'con-varias' : ''}" role="dialog" aria-labelledby="titulo-del-aviso"><h2 id="titulo-del-aviso">${titulo}</h2><p>${texto}</p>
    <div class="contratos">${contratos.join('')}</div><div class="aviso-opciones varias">${seQueda}</div></article>`;
/** Cada equipo que lo llama, con lo suyo. Hay que contestar en el momento. */
const ofertasDeEuropa = ({ datos: { ofertas }, porDefecto }) => papelDeEuropa('Te llaman de Europa', 'Vivirías y entrenarías en Mirandela, Portugal. Volvés para el Campeonato Argentino y lo de la Selección.',
  ofertas.map((o) => contrato(o, dato('Contrato', o.tipoTexto.replace('Contrato por', 'Por').replace(/^Por la /, 'Por una ')) + dato('Dura', o.dura.replace(':', ',')), `<button data-a="contestar:aceptar:${limpio(o.id)}">Irme con ${limpio(o.equipo)}</button>`)), `<button class="tranquila" data-a="contestar:${porDefecto}">No me voy</button>`);
/** Su equipo de allá quiere que siga. Decir que no lo deja pendiente en el contrato, en Mi club. */
const renovacionDeEuropa = ({ titulo, texto, datos: o }) => papelDeEuropa(limpio(titulo), limpio(texto), [contrato(o, dato('Contrato', 'Una temporada más') + dato('Hasta', o.hasta.texto.split(' · ')[1]), `<button data-a="contestar:renovar">Renovar con ${limpio(o.equipo)}</button>`)], '<button class="tranquila" data-a="contestar:no">Vuelvo cuando termine</button>');

/** El aviso de la semana en que empieza una concentración: no viene como freno, sale de `inicioJugador.concentracion`. */
export const avisoDeConcentracion = ({ torneo, desde, hasta }) => `<article class="aviso-del-motor aviso-federacion" role="dialog" aria-labelledby="titulo-del-aviso">
    <header>${EMBLEMA}<span>${MEMBRETES.federacion}</span></header><h2 id="titulo-del-aviso">Concentración en Mirandela</h2>
    <p>De la semana ${desde.semana} a la ${hasta.semana} entrenás en el centro de Mirandela para el ${limpio(torneo)}. El cuaderno trae la semana de allá y no podés jugar los torneos de acá.</p>
    <p>Si no vas, seguís en tu club.</p>
    <div class="aviso-opciones varias"><button data-a="seguir">Voy</button><button class="tranquila" data-a="noIrAConcentrarse">No voy</button></div></article>`;

/** @param {object} freno @param {{ escudo: string, anio?: object }} op el escudo del club del jugador y, a fin de año, el resumen; `conDestino`: si desde acá se puede ir a otra pantalla */
export function avisoDelMotor(freno, { escudo, anio = null, conDestino = false }) {
  if (freno.tipo === 'ofertaClub') return ofertasDeClub(freno);
  if (freno.tipo === 'sinClub' && freno.datos.ofertas.length) return propuestasDeTrabajo(freno);
  if (freno.tipo === 'ofertaEuropa') return ofertasDeEuropa(freno);
  if (freno.tipo === 'renovarEnEuropa') return renovacionDeEuropa(freno);
  const papel = PAPELES[freno.tipo] ?? 'circular';
  const membrete = MEMBRETES[papel]; const destino = conDestino && freno.opciones.length === 1 && DESTINOS[freno.tipo]; const varias = freno.opciones.length > 1 || destino;
  return `<article class="aviso-del-motor aviso-${papel}" role="dialog" aria-labelledby="titulo-del-aviso">
    ${membrete ? `<header>${{ circular: escudo, federacion: EMBLEMA }[papel] ?? ''}<span>${membrete}</span></header>` : ''}${escudos(freno)}
    <h2 id="titulo-del-aviso">${limpio(freno.titulo)}</h2>${textoDe(freno)}${resumenDelAnio(anio)}
    <div class="aviso-opciones ${varias ? 'varias' : ''}">${destino ? `<button data-a="irDesde:${freno.tipo}:${limpio(freno.opciones[0].clave)}">${destino.texto}</button>` : ''}${freno.opciones.map((o) => opcion(o, varias ? freno.porDefecto ?? freno.opciones[0].clave : null)).join('')}</div></article>`;
}
