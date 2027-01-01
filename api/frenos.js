// Los frenos con una sola forma (v0.49). El motor devuelve frenos de ~40 tipos con datos distintos; la interfaz recibe
// siempre lo mismo:
//   { id, tipo, titulo, texto, datos, opciones: [{ clave, texto, costo? }], porDefecto }
// - `tipo` es el del motor (para elegir un dibujo o un ícono), `datos` lo que trae el motor ya limpio.
// - `opciones` nunca está vacía: un aviso trae una sola opción, "entendido".
// - `porDefecto` es la clave que vale si la interfaz deja pasar el freno (ver `responderTodos`).
// Cada tipo tiene `describir(partida, freno)` y, si pide decidir algo, `aplicar(partida, freno, clave, sesion)`: devuelve
// `{ ok, motivo? , sigue? }` (con `sigue: true` el freno queda abierto, recalculado, por ejemplo con varias ofertas de marcas).

import { TIPOS_DE_ENTRENADOR, TOPES_POR_TIPO } from '../data/atributosDeEntrenador.js';
import { elegirTipo, tipoNatural, atributoSinTope } from '../engine/entrenador/atributosDelEntrenador.js';
import { ATRIBUTOS_DE_ENTRENADOR, CAPACITACION_CON_TEMA } from '../data/atributosDeEntrenador.js';
import { delClub } from './vistas/clubes.js';
import { porQueTeLlaman } from './vistas/puestoDePrincipal.js';
import { clubDeDestino } from './vistas/grupoDeCompetencia.js';
import { GRUPO_DE_COMPETENCIA } from '../data/grupoDeCompetencia.js';
import { responderEvento } from '../engine/eventos.js';
import {
  aceptarOfertaClub, rechazarOfertasDeClub, aceptarOfertaEntrenador, rechazarOfertasDeEntrenador,
} from '../engine/carrera/partida.js';
import { estudiarYTrabajar } from '../engine/carrera/estudioYTrabajo.js';
import { escribirElCambio, nombreDelTitulo } from './vistas/estudioYTrabajo.js';
import { CARRERAS } from '../data/estudioYTrabajo.js';
import { aceptarPropuesta, rechazarPropuestas } from '../engine/entrenador/etapa.js';
import { aceptarSeleccion, rechazarSeleccion } from '../engine/entrenador/seleccionTecnica.js';
import { aceptarSponsor, rechazarSponsors, comoEntraLaMarca, maximoDeSponsors } from '../engine/redes/redes.js';
import { aceptarAuspicio, rechazarAuspicios, maximoDeAuspicios, comoEntraElAuspicio } from '../engine/redes/club.js';
import { estadoDelRetiro, retirarseDeEntrenador } from '../engine/carrera/retiro.js';
import { describirOferta } from '../engine/redes/sponsors.js';
import { precio } from '../engine/economia/cuenta.js';
import { arreglarCasa, hacerLugar, motivoDeNoArreglar, motivoDeNoHacerLugar } from '../engine/economia/bienes.js';
import { VIVIENDAS } from '../data/bienes.js';
import { tratoDeLaFamilia } from '../engine/economia/familia.js';
import { minuscula, concordancia, llenar } from '../engine/textos.js';
import { pesos, cantidad, puntosEnPantalla } from './formato.js';
import { CATEGORIAS_SELECCION } from '../data/internacional/seleccion.js';
import { TECNICO } from '../data/seleccionTecnica.js';
import { ZONAS_LESION } from '../data/lesiones.js';
import { ofertaDeEuropa, renovacionEscrita } from './vistas/europa.js';
import { renovarEnEuropa } from '../engine/carrera/contratoEnEuropa.js';
import { EQUIPO_PROPIO } from '../data/equipoPropio.js';
import { EQUIPO_PERSONAL } from '../data/equipoPersonal.js';
import { ALTO_RENDIMIENTO } from '../data/altoRendimiento.js';
import { sumarTalento } from '../engine/entrenador/escuelita.js';
import { talentoPublico } from './vistas/escuelita.js';

/** Una opción por tema para una capacitación; `anotarme` a secas es el tema de siempre. */
const opcionesDeTema = () => Object.entries(ATRIBUTOS_DE_ENTRENADOR).map(([clave, a]) => ({ clave: clave === CAPACITACION_CON_TEMA.temaPorDefecto ? 'anotarme' : `anotarme:${clave}`, texto: `Anotarme: ${a.nombre}` }));

const ENTENDIDO = [{ clave: 'entendido', texto: 'Entendido' }];
const aviso = (titulo, texto, datos = {}) => ({ titulo, texto, datos, opciones: ENTENDIDO, porDefecto: 'entendido' });
/** Las medallas de la delegación, lo que pedía la federación (si pedía algo) y cómo quedó la aprobación. */
function textoDelTorneo({ medallas, puntos, esperados, aprobacion }) {
  const ganadas = ['oro', 'plata', 'bronce'].filter((m) => medallas[m]).map((m) => `${medallas[m]} de ${m}`);
  const cuenta = esperados == null ? '' : ` Son ${cantidad(puntos, 'punto', 'puntos')} y la federación esperaba ${puntosEnPantalla(esperados)}.`;
  return `${ganadas.length ? `Medallas: ${ganadas.join(', ')}.` : 'Sin medallas.'}${cuenta} Aprobación: ${aprobacion}.`;
}
/** Varias personas en una frase: "Ana, Juan y Luz". */
const nombrar = (personas) => personas.map((x) => x.nombre).join(', ').replace(/, ([^,]*)$/, ' y $1');
const nombreDelClub = (partida, id) => delClub(partida, id, id).club;
const ok = { ok: true };
const COMO_SE_LLAMA = { departamento: 'el departamento', casa: 'la casa' };
/** Las opciones de cambiar el estudio o el trabajo (cada una trae su `cambio`), escritas. */
const opcionesDeCambio = (partida, opciones) => opciones.map(({ clave, cambio }) => ({ clave, texto: cambio.carrera ? `Estudiar: ${CARRERAS[cambio.carrera].nombre}` : escribirElCambio(partida, cambio) }));
const aplicarElCambio = (partida, f, clave) => { const elegida = f.opciones.find((o) => o.clave === clave); return elegida ? estudiarYTrabajar(partida, elegida.cambio) : ok; };
const COMO_ESTAS = { clave: 'seguir', texto: 'Seguir como estás' };

/** Los tipos de freno que piden una decisión (el resto son avisos que se contestan con "entendido"). */
// Ofertas de marcas (del usuario o del club): solo se ofrece aceptar mientras haya lugar para otro contrato; sin lugar queda solo rechazar,
// y al aceptar la última que entra las que sobran se descartan (si no, el freno ofrecería opciones que dan error).
const lugarParaSponsors = (partida) => maximoDeSponsors(partida) - partida.redes.contratos.length;
const lugarParaAuspicios = (partida) => maximoDeAuspicios(partida) - partida.club.redes.contratos.length;

/** Las ofertas para mostrar, a precios de hoy (como se cobran), con el contrato que habría que dejar por cada una. `comoEntra(oferta)` es el del titular. */
function describirOfertasDeMarcas(partida, listaDeOfertas, { lugar, comoEntra, titulo, texto, textoSinLugar, quien }) {
  const aHoy = (monto) => precio(partida.economia, monto);
  const ofertas = listaDeOfertas.map((o) => {
    const { entra, deja } = comoEntra(o);
    return { ...describirOferta(o), pagoSemanal: aHoy(o.pagoSemanal), entra, deja: deja && { id: deja.id, marca: deja.marca, pagoSemanal: aHoy(deja.pagoSemanal) } };
  });
  const entran = ofertas.filter((o) => o.entra);
  const hacenLugar = entran.filter((o) => o.deja);
  const textoDeLaQueHaceLugar = ({ marca, deja }) => `Ya tenés todos los contratos que podés atender, pero ${marca} te quiere igual: si firmás, dejás ${deja.marca}, que es la que menos te paga, y la multa la pone ${marca}.`;
  return {
    titulo, texto: hacenLugar.length ? textoDeLaQueHaceLugar(hacenLugar[0]) : entran.length ? texto : textoSinLugar, datos: { ofertas, lugar: Math.max(0, lugar), quien },
    opciones: [
      ...entran.map((o) => ({ clave: `aceptar:${o.id}`, texto: `${o.marca}: ${pesos(o.pagoSemanal)} por semana${o.deja ? `, en lugar de ${o.deja.marca} (${pesos(o.deja.pagoSemanal)})` : ''}` })),
      { clave: 'rechazar', texto: hacenLugar.length ? 'Seguir como estoy' : entran.length ? 'Rechazar las que quedan' : 'Entendido' },
    ],
    porDefecto: 'rechazar',
  };
}

function seguirConLasOfertas(redes, comoEntra, descartarLasQueSobran) {
  if (!redes.ofertas.length) return ok;
  if (redes.ofertas.some((o) => comoEntra(o).entra)) return { ok: true, sigue: true };
  descartarLasQueSobran();
  return ok;
}

const TIPOS = {
  // --- Decisiones -------------------------------------------------------------------------------------------------
  arregloDeLaCasa: {
    describir: (partida, f) => {
      const puede = !motivoDeNoArreglar(partida);
      return {
        titulo: 'La casa pide un arreglo', texto: `Arreglar ${COMO_SE_LLAMA[f.vivienda]} cuesta ${pesos(f.costo)}. Hasta que lo pagues no vas a descansar mejor en tu casa.`, datos: f,
        opciones: [...(puede ? [{ clave: 'arreglar', texto: 'Arreglarla', costo: f.costo }] : []), { clave: 'despues', texto: 'Dejarlo para después' }], porDefecto: 'despues',
      };
    },
    aplicar: (partida, f, clave) => (clave === 'arreglar' ? arreglarCasa(partida) : ok),
  },
  lugarEnLaCasa: {
    describir: (partida, f) => {
      const puede = !motivoDeNoHacerLugar(partida);
      const cuanto = f.porSemana ? `${pesos(f.porSemana)} más por semana` : pesos(f.precio);
      return {
        titulo: 'Falta lugar en casa', texto: `Son ${cantidad(f.hijos, 'hijo')} y entra${f.lugares === 1 ? '' : 'n'} ${f.lugares}. Hasta que haya lugar, vivir apretados te suma estrés. ${VIVIENDAS[f.vivienda].masLugar.nombre} cuesta ${cuanto}.`, datos: f,
        opciones: [...(puede ? [{ clave: 'hacerLugar', texto: VIVIENDAS[f.vivienda].masLugar.nombre, costo: Math.round(f.precio) }] : []), { clave: 'despues', texto: 'Todavía no' }], porDefecto: 'despues',
      };
    },
    aplicar: (partida, f, clave) => (clave === 'hacerLugar' ? hacerLugar(partida) : ok),
  },
  eventoDeVida: {
    describir: (partida, f) => ({
      titulo: f.evento.titulo, texto: f.evento.texto, datos: { eventoId: f.evento.id },
      opciones: f.evento.opciones.map((o) => ({ clave: o.id, texto: o.texto, costo: o.costo ?? 0 })),
      porDefecto: (f.evento.opciones.find((o) => o.porDefecto) ?? f.evento.opciones.find((o) => !o.costo) ?? f.evento.opciones[0]).id,
    }),
    aplicar: (partida, f, clave) => responderEvento(partida, clave),
  },
  ofertaClub: {
    describir: (partida, f) => ({
      titulo: 'Te quieren en otro club', texto: 'Llegaron ofertas de pase. Podés aceptar una o quedarte donde estás.',
      datos: { ofertas: f.ofertas.map((o) => ({ ...o, ...delClub(partida, o.clubId, o.clubId), ...clubDeDestino(partida, partida.mundo.clubes.find((c) => c.id === o.clubId), { beca: o.beca }) })) },
      opciones: [...f.ofertas.map((o) => ({ clave: `aceptar:${o.clubId}`, texto: `Ir a ${nombreDelClub(partida, o.clubId)}${o.beca ? ' (con beca)' : ''}` })), { clave: 'rechazar', texto: 'Quedarme donde estoy' }],
      porDefecto: 'rechazar',
    }),
    aplicar: (partida, f, clave) => {
      if (clave === 'rechazar') rechazarOfertasDeClub(partida);
      else aceptarOfertaClub(partida, clave.split(':')[1]);
      return ok;
    },
  },
  ofertaEuropa: {
    describir: (partida, f) => {
      const ofertas = f.ofertas.map((o) => ofertaDeEuropa(partida, o));
      return {
        titulo: 'Ofertas de Europa', texto: 'Te ofrecen irte a vivir allá. Si aceptás, se arma en la semana que sigue.', datos: { ofertas },
        opciones: [
          ...ofertas.map((o) => ({ clave: `aceptar:${o.id}`, texto: `Aceptar: ${o.equipo} (${o.division}). ${o.dura}, ${minuscula(o.sueldo.texto)}` })),
          { clave: 'rechazar', texto: 'No me interesa' },
        ],
        porDefecto: 'rechazar',
      };
    },
    aplicar: (partida, f, clave, sesion) => {
      if (clave !== 'rechazar') sesion.decisiones.inscripciones = { ...sesion.decisiones.inscripciones, europa: { mercado: { acepta: clave.split(':')[1] } } };
      return ok;
    },
  },
  renovarEnEuropa: {
    describir: (partida, { oferta }) => {
      const { titulo, texto, opciones, ...datos } = renovacionEscrita(partida, oferta);
      return { titulo, texto, datos, opciones: [{ clave: 'renovar', texto: opciones.si }, { clave: 'no', texto: opciones.no }], porDefecto: 'no' };
    },
    aplicar: (partida, f, clave, sesion) => (clave === 'renovar' ? renovarEnEuropa(partida, sesion.decisiones, true) : ok),
  },
  elegirOcupacion: {
    describir: (partida, f) => ({
      titulo: '¿A qué te dedicás?',
      texto: `Terminaste la escuela. Lo que elijas lo podés cambiar cuando quieras, y también empezar o retomar una carrera más adelante.${tratoDeLaFamilia(partida.usuario).aporteSinFacultad ? ' Mientras no estudies, tu familia te baja el aporte a la mitad.' : ''}`,
      datos: { opciones: f.opciones.map((o) => o.clave) }, opciones: opcionesDeCambio(partida, f.opciones), porDefecto: f.opciones[0].clave,
    }),
    aplicar: aplicarElCambio,
  },
  salirDeLaDeuda: {
    describir: (partida, f) => ({
      titulo: 'La deuda te está ganando', texto: `Debés ${pesos(-f.saldo)}. Si sigue creciendo vas a tener que dejar de jugar. Podés ponerte a trabajar.`,
      datos: { saldo: f.saldo }, opciones: [...opcionesDeCambio(partida, f.opciones), COMO_ESTAS], porDefecto: 'seguir',
    }),
    aplicar: aplicarElCambio,
  },
  seRecibio: {
    describir: (partida, f) => ({
      titulo: '¡Te recibiste!', texto: `Ya sos ${nombreDelTitulo(partida.usuario, f.carrera)}. ${CARRERAS[f.carrera][partida.etapa === 'entrenador' ? 'deEntrenador' : 'deJugador']}`,
      datos: { carrera: f.carrera }, opciones: [...opcionesDeCambio(partida, f.opciones), COMO_ESTAS], porDefecto: 'seguir',
    }),
    aplicar: aplicarElCambio,
  },
  ofertaEntrenador: {
    describir: (partida, f) => {
      const sinRol = partida.etapa === 'entrenador' && !partida.entrenador.rol;
      const ofertas = f.ofertas.map((o) => ({ ...o, ...delClub(partida, o.clubId, o.clubId), porQue: porQueTeLlaman(partida, o) }));
      return {
        titulo: partida.etapa === 'jugador' ? 'Te ofrecen entrenar' : 'Propuestas para entrenar',
        texto: partida.etapa === 'jugador' ? 'Un club te ofrece dejar de jugar y empezar como entrenador.' : 'Hay clubes que te quieren como entrenador.',
        datos: { ofertas },
        opciones: [...ofertas.map((o) => ({ clave: `aceptar:${o.clubId}`, texto: `${o.rol === 'principal' ? 'Principal' : 'Ayudante'} en ${o.club}` })), ...(sinRol ? [] : [{ clave: 'rechazar', texto: 'Por ahora no' }])],
        porDefecto: sinRol ? `aceptar:${(ofertas.find((o) => o.fija) ?? ofertas[0]).clubId}` : 'rechazar',
      };
    },
    aplicar: (partida, f, clave) => {
      const clubId = clave.split(':')[1];
      if (partida.etapa === 'jugador') { if (clave === 'rechazar') rechazarOfertasDeEntrenador(partida); else aceptarOfertaEntrenador(partida, clubId); } else if (clave === 'rechazar') rechazarPropuestas(partida); else aceptarPropuesta(partida, clubId);
      return ok;
    },
  },
  tipoDeEntrenador: {
    describir: ({ entrenador }) => {
      const natural = tipoNatural(entrenador);
      const nombre = (clave) => TIPOS_DE_ENTRENADOR[clave].nombre[entrenador.sexo === 'f' ? 'f' : 'm'];
      return {
        titulo: '¿Qué tipo de entrenador vas a ser?',
        texto: `Por tu carrera, lo tuyo es ser ${nombre(natural)}. Los tres atributos de tu tipo llegan hasta ${TOPES_POR_TIPO.natural} si es el natural y hasta ${TOPES_POR_TIPO.elegido} si elegís otro; los demás, hasta ${TOPES_POR_TIPO.resto}. Se elige una sola vez.`,
        datos: {
          natural,
          tipos: Object.entries(TIPOS_DE_ENTRENADOR).map(([clave, t]) => ({
            clave, nombre: nombre(clave), texto: t.texto, tope: TOPES_POR_TIPO[clave === natural ? 'natural' : 'elegido'], natural: clave === natural,
            // Sus tres atributos, con lo que tiene hoy (sin el tope de ningún tipo: lo que ya tiene no lo pierde al elegir).
            atributos: Object.entries(ATRIBUTOS_DE_ENTRENADOR).filter(([, a]) => a.grupo === t.grupo)
              .map(([id, a]) => ({ clave: id, nombre: a.nombre, valor: Math.round(atributoSinTope(entrenador, id)) })),
          })),
        },
        opciones: Object.keys(TIPOS_DE_ENTRENADOR).map((clave) => ({ clave: `tipo:${clave}`, texto: `${nombre(clave)}${clave === natural ? ' (lo tuyo)' : ''}` })),
        porDefecto: `tipo:${natural}`,
      };
    },
    aplicar: (partida, f, clave) => { elegirTipo(partida.entrenador, clave.split(':')[1]); return ok; },
  },
  sinClub: {
    describir: (partida) => {
      const ofertas = partida.ofertasPendientes.entrenador.map((o) => ({ ...o, ...delClub(partida, o.clubId, o.clubId), porQue: porQueTeLlaman(partida, o) }));
      return {
        titulo: 'Todavía sin club', texto: 'Para trabajar de entrenador tenés que aceptar una propuesta.', datos: { ofertas },
        opciones: ofertas.length ? ofertas.map((o) => ({ clave: `aceptar:${o.clubId}`, texto: `${o.rol === 'principal' ? 'Principal' : 'Ayudante'} en ${o.club}` })) : ENTENDIDO,
        porDefecto: ofertas.length ? `aceptar:${(ofertas.find((o) => o.fija) ?? ofertas[0]).clubId}` : 'entendido',
      };
    },
    aplicar: (partida, f, clave) => { if (clave.startsWith('aceptar:')) aceptarPropuesta(partida, clave.split(':')[1]); return ok; },
  },
  ofertaSeleccion: {
    describir: (partida, f) => ({
      titulo: 'La federación te llama', texto: `Te ofrecen dirigir una categoría de la Selección (${f.categoria}).`, datos: { categoria: f.categoria },
      opciones: [{ clave: 'aceptar', texto: 'Aceptar el cargo' }, { clave: 'rechazar', texto: 'Dejarlo pasar' }], porDefecto: 'rechazar',
    }),
    aplicar: (partida, f, clave) => { if (clave === 'aceptar') aceptarSeleccion(partida); else rechazarSeleccion(partida); return ok; },
  },
  ofertaSponsor: {
    describir: (partida) => describirOfertasDeMarcas(partida, partida.redes.ofertas, {
      lugar: lugarParaSponsors(partida), comoEntra: (o) => comoEntraLaMarca(partida, o), titulo: 'Ofertas de marcas', quien: 'sponsors',
      texto: 'Hay marcas que quieren auspiciarte. Podés aceptar las que quieras mientras entren.', textoSinLugar: 'Ya tenés todos los contratos que podés atender con tu fama: no podés aceptar más por ahora.',
    }),
    aplicar: (partida, f, clave) => {
      if (clave === 'rechazar') { rechazarSponsors(partida); return ok; }
      const r = aceptarSponsor(partida, clave.split(':')[1]);
      if (!r.ok) return r;
      return seguirConLasOfertas(partida.redes, (o) => comoEntraLaMarca(partida, o), () => rechazarSponsors(partida));
    },
  },
  ofertaAuspicio: {
    describir: (partida) => describirOfertasDeMarcas(partida, partida.club.redes.ofertas, {
      lugar: lugarParaAuspicios(partida), comoEntra: (o) => comoEntraElAuspicio(partida, o), titulo: 'Auspicios para el club', quien: 'auspicios',
      texto: 'Marcas quieren auspiciar a tu club.', textoSinLugar: 'Tu club ya tiene todos los auspicios que puede atender: no podés aceptar más por ahora.',
    }),
    aplicar: (partida, f, clave) => {
      if (clave === 'rechazar') { rechazarAuspicios(partida); return ok; }
      const r = aceptarAuspicio(partida, clave.split(':')[1]);
      if (!r.ok) return r;
      return seguirConLasOfertas(partida.club.redes, (o) => comoEntraElAuspicio(partida, o), () => rechazarAuspicios(partida));
    },
  },
  talentoDeLaEscuelita: {
    describir: (partida) => {
      const chico = talentoPublico(partida);
      if (!chico) return aviso('Tu escuelita', 'Quien había aparecido ya no está.');
      const { lo } = concordancia(chico);
      const promete = `${chico.nombre}, de ${chico.edad} años, aprende más rápido que el resto: le ves un potencial de ${chico.potencial.desde} a ${chico.potencial.hasta}.`;
      const espera = { clave: 'esperar', texto: chico.puedeSumarlo ? 'Pensarlo unos días' : 'Entendido' };
      return {
        titulo: 'Apareció alguien en tu escuelita', datos: { chico },
        texto: chico.puedeSumarlo ? `${promete} Podés sumar${lo} a tus alumnos.` : `${promete} Hoy no ${lo} podés sumar: ${minuscula(chico.motivo)}. Tenés ${cantidad(chico.semanasParaDecidir, 'semana')} para resolverlo.`,
        opciones: [...(chico.puedeSumarlo ? [{ clave: 'sumar', texto: `Sumar${lo} a mis alumnos` }] : []), espera], porDefecto: 'esperar',
      };
    },
    aplicar: (partida, f, clave) => (clave === 'sumar' ? sumarTalento(partida) : ok),
  },
  retiroDisponible: {
    describir: (partida, f) => {
      const estado = estadoDelRetiro(partida);
      const opciones = [];
      if (!f.obligatorio) opciones.push({ clave: 'seguir', texto: 'Seguir un tiempo más' });
      if (!estado.club.length) opciones.push({ clave: 'retirarse', texto: 'Retirarme' });
      else {
        if (estado.club.includes('vender')) opciones.push({ clave: 'vender', texto: 'Retirarme y vender el club' });
        if (estado.club.includes('cerrar')) opciones.push({ clave: 'cerrar', texto: 'Retirarme y cerrar el club' });
        for (const j of estado.formados) opciones.push({ clave: `traspasar:${j.id}`, texto: `Retirarme y dejarle el club a ${j.nombre}` });
      }
      return {
        titulo: f.obligatorio ? 'Llegó la hora de retirarte' : 'Podés retirarte', datos: { obligatorio: f.obligatorio, edad: estado.edad },
        texto: f.obligatorio ? 'A tu edad ya no se puede seguir: hay que cerrar la carrera.' : 'Si te retirás termina esta vida y se cuenta tu legado.',
        opciones, porDefecto: f.obligatorio ? opciones[0].clave : 'seguir',
      };
    },
    aplicar: (partida, f, clave) => {
      if (clave === 'seguir') return ok;
      const [modo, alumnoId] = clave.split(':');
      return retirarseDeEntrenador(partida, modo === 'retirarse' ? {} : { club: modo, alumnoId: alumnoId ?? null });
    },
  },
  cursoDisponible: {
    describir: (partida, f) => ({
      titulo: f.capacitacion ? 'Hay una capacitación' : 'Hay un módulo del curso de entrenador', texto: `${f.evento}. Si te anotás ocupa el fin de semana.`, datos: { evento: f.evento, capacitacion: Boolean(f.capacitacion) },
      opciones: [...(f.capacitacion ? opcionesDeTema() : [{ clave: 'anotarme', texto: 'Anotarme' }]), { clave: 'ahora no', texto: 'Ahora no' }], porDefecto: 'ahora no',
    }),
    aplicar: (partida, f, clave, sesion) => {
      const [anota, tema] = clave.split(':');
      if (anota === 'anotarme') sesion.decisiones[f.capacitacion ? 'capacitacion' : 'curso'] = tema ?? true;
      return ok;
    },
  },
};

/** Los avisos: el texto sale de lo que trae el motor. */
const AVISOS = {
  lesion: (p, f) => aviso('Te lesionaste', `Lesión ${f.lesion.gravedad} en ${ZONAS_LESION[f.lesion.zona].conArticulo}: ${cantidad(f.lesion.semanasRestantes, 'semana')} de recuperación${f.lesion.recaida ? ' (es una recaída)' : ''}.`, { lesion: f.lesion }),
  carreraTerminada: (p, f) => aviso('Se terminó tu carrera de jugador', 'La lesión te obliga a dejar de jugar. Empieza tu etapa de entrenador.', { lesion: f.lesion }),
  libroDePases: (p, f) => aviso('Se abrió el libro de pases', `Hasta la semana ${f.hasta} podés cambiar de club.`, f),
  pedidoDeDobles: (partida, f) => aviso(
    'El dobles de tu equipo',
    f.respuestas.length ? f.respuestas.map((r) => `Contra ${r.rival}: ${minuscula(r.texto)}`).join(' ') : 'Esta semana no jugaste ninguna serie con dobles.',
    { respuestas: f.respuestas },
  ),
  inscripcionesSinJugar: (partida, f) => aviso(f.avisos.length === 1 ? 'No jugaste un torneo' : 'No jugaste algunos torneos', f.avisos.map((a) => a.texto).join(' '), { avisos: f.avisos }),
  equipoSinEl: (partida, f) => aviso('Tu equipo jugó sin vos', f.avisos.map((a) => a.texto).join(' '), { avisos: f.avisos }),
  faltaAlEquipo: (partida, f) => aviso('Faltaste a tu equipo', f.avisos.map((a) => a.texto).join(' '), { avisos: f.avisos }),
  becaDeProyeccion: (partida, f) => aviso('Beca de proyección', f.texto, { que: f.que }),
  torneosDeAfuera: (partida, f) => aviso('No jugaste afuera', f.avisos.map((a) => a.texto).join(' '), { avisos: f.avisos }),
  parejaDeDobles: (partida, f) => aviso(f.avisos.some((a) => a.termino) ? 'Te quedaste sin pareja de dobles' : 'Tu pareja de dobles', f.avisos.map((a) => a.texto).join(' '), { avisos: f.avisos }),
  seleccion: (partida, f) => aviso(f.avisos.length === 1 ? f.avisos[0].titulo : 'Novedades de la Selección', f.avisos.map((a) => a.texto).join(' '), { avisos: f.avisos }),
  grupoDeCompetencia: (partida, f) => aviso(
    f.entra ? 'Entraste al grupo de competencia' : 'Saliste del grupo de competencia',
    llenar(GRUPO_DE_COMPETENCIA.textos[f.entra ? 'entraste' : 'saliste'], { integrantes: GRUPO_DE_COMPETENCIA.integrantes, club: nombreDelClub(partida, f.clubId) }), f,
  ),
  finDeTemporada: () => aviso('Terminó la temporada', 'Empieza una temporada nueva.'),
  finDeAnio: (p, f) => aviso(`Terminó ${f.anio}`, 'Cumpliste años y se cerró el año.', f),
  metaCumplida: (p, f) => aviso('Meta cumplida', f.metas.map((m) => m.titulo).join('. ') + '.', f),
  momentoViral: (p, f) => aviso('¡Se hizo viral!', `Ganaste ${cantidad(f.seguidores, 'seguidor', 'seguidores')}.`, f),
  cursoCompleto: (p, f) => aviso('Completaste un nivel del curso', `Ya tenés el nivel ${f.nivel} del curso de entrenador.`, f),
  sinPlata: (p, f) => aviso('No te alcanzó la plata', `Quedaron sin hacerse ${cantidad(f.bloqueos.length, 'cosa')} por falta de plata.`, f),
  ayudaDeLaFamilia: (p, f) => aviso('Te ayudó la familia', `Tu familia te dio ${pesos(f.monto)}.`, f),
  semanaDeAjuste: () => aviso('Semana de ajuste', 'Con tanta deuda tuviste que hacer changas esta semana.'),
  deuda: (p, f) => aviso('Estás en deuda', `Debés ${pesos(-f.saldo)}; tu margen es ${pesos(f.margen)}.`, f),
  quiebra: () => aviso('Quebraste', 'La deuda te pasó del límite.'),
  retiroForzado: () => aviso('La plata te obliga a dejar', 'Quebraste: se termina esta vida y se cierra el club si tenías uno.'),
  sponsorVencido: (p, f) => aviso('Venció un contrato', `Terminó tu contrato con ${f.marca}${f.renovacion ? ' y se renovó' : ''}.`, f),
  sponsorIncumplido: (p, f) => aviso('Incumpliste un contrato', `${f.marca} te cobró una multa de ${pesos(f.multa)}.`, f),
  sponsorRescindido: (p, f) => aviso('Te rescindieron un contrato', `${f.marca} rompió el contrato por incumplimiento.`, f),
  communityManagerSeVa: () => aviso('Se fue tu community manager', 'La cuenta quedó en rojo y no pudiste pagarle.'),
  clubNoCubre: (p, f) => aviso(
    'Tu club no cubre lo que gasta',
    `Lo que entra no alcanza: faltan ${pesos(f.faltan)} por semana y con lo que hay en la caja aguanta ${cantidad(f.semanasQueAguanta, 'semana')}.${f.profesSinPagar.length ? ` Con lo que entra no se paga el sueldo de ${f.profesSinPagar.join(' ni el de ')}.` : ''}`, f,
  ),
  camisetasVencidas: (p, f) => aviso('Las camisetas están viejas', 'Hay que encargar camisetas nuevas para los chicos: mientras tanto el club atrae menos.', f),
  clubLleno: (p, f) => aviso(
    'Tu club está lleno', `Tenés ${cantidad(f.socios, 'socio')} con ${cantidad(f.mesas, 'mesa')}. Otra mesa cuesta ${pesos(f.costo)} y, cuando se llene, deja unos ${pesos(f.dejaPorSemana)} por semana: se paga en ${cantidad(f.semanas, 'semana')}.`, f,
  ),
  vendedorReclama: (p, f) => aviso(
    'El dueño anterior te reclama las cuotas', `La caja del club no alcanzó y debés ${cantidad(f.atrasadas, 'cuota')} (${pesos(f.faltan)}). Con ${f.limite} atrasadas se queda con el club. Podés poner plata tuya en la caja.`, f,
  ),
  vendedorSeQuedaConElClub: (p, f) => aviso('Perdiste el club', `No pudiste pagar ${cantidad(f.atrasadas, 'cuota')} y el dueño anterior se lo quedó. Ya no le debés nada, pero lo que pagaste se pierde.`, f),
  clubEnApuros: (p, f) => aviso('Tu club está en apuros', `La caja del club está en ${pesos(f.saldo)}.`, f),
  clubEnQuiebra: (p, f) => aviso('Tu club quebró', `La caja llegó a ${pesos(f.saldo)}.`, f),
  clubVendioActivos: (p, f) => aviso('El banco te hizo vender parte del local', `Se vendieron ${f.centro ? 'el centro de alto rendimiento, ' : ''}${cantidad(f.mesas, 'mesa')} y ${cantidad(f.mejoras.length, 'mejora')} por ${pesos(f.recupero)}; la caja quedó en ${pesos(f.saldo)}.`, f),
  seleccionTorneo: (p, f) => aviso(`Torneo de la Selección: ${f.torneo}`, textoDelTorneo(f), { ...f, esperados: f.esperados == null ? null : puntosEnPantalla(f.esperados) }),
  seleccionDespido: (p, f) => aviso('Te echaron de la Selección', `Dejás la categoría ${CATEGORIAS_SELECCION[f.categoria].nombre}.`, f),
  seleccionAviso: (p, f) => aviso('Aviso de la federación', `Tu aprobación en ${CATEGORIAS_SELECCION[f.categoria].nombre} está en ${f.aprobacion}: si baja a ${TECNICO.aprobacion.despideDebajoDe}, te echan.`, f),
  seleccionProxima: (p, f) => aviso(
    'Se acerca algo de la Selección',
    f.convocatoria ? 'Esta semana se cierra la lista del selectivo de tu categoría: es la última para convocar.' : f.selectivo ? 'Esta semana se juega el selectivo de tu categoría.' : 'Esta semana hay torneos de tu categoría.', f,
  ),
  alumnoEstresado: (p, f) => aviso('Un alumno está estresado', 'Convendría una charla o el psicólogo.', f),
  alumnoLesionado: (p, f) => aviso('Un alumno se lesionó', 'Podés derivarlo a kinesiología.', f),
  pedidoDeAlumno: (p, f) => aviso('Pedidos de tus alumnos', 'Tus alumnos te pidieron cambios en el entrenamiento.', f),
  estresAlto: (p, f) => aviso('Estás pasado de vueltas', `Con tanto estrés rendís menos: tenés ${cantidad(f.accionesDeMenos, 'acción', 'acciones')} menos por semana hasta que aflojes.`, f),
  bienesVendidos: (p, f) => aviso('Tuviste que vender para pagar', `La deuda no daba para más: vendiste ${f.vendidos.map((v) => (v.que === 'auto' ? 'el auto' : v.que === 'casa' ? 'la casa' : 'el departamento')).join(' y ')}. La cuenta quedó en ${pesos(f.saldo)}.`, f),
  escuelitaSinClases: (p, f) => aviso('Tu escuelita se quedó sin clases', `La cuenta quedó en rojo y no pudiste pagar la semana de ${f.nombre}. Los chicos van a dejar de ir si no vuelven las clases.`, f),
  escuelitaCierra: (p, f) => aviso('Cerró tu escuelita', `${f.nombre} estuvo muchas semanas sin clases y ya no quedan chicos.`, f),
  centroSinPagar: (p, f) => aviso('Tu centro de alto rendimiento paró', `La caja del club está en rojo y no pudo pagarlo: por ahora sus alumnos entrenan con el resto. Si sigue así ${cantidad(f.semanas, 'semana')} más, cierra. Podés poner plata tuya en la caja.`, f),
  centroCierra: (p, f) => aviso('Cerró tu centro de alto rendimiento', `El club estuvo ${ALTO_RENDIMIENTO.semanasSinPagarParaCerrar} semanas sin poder pagarlo. Se vendieron los equipos por ${pesos(f.recupero)} y los chicos volvieron al grupo de siempre. Lo que ganaron no lo pierden.`, f),
  centroConLugares: (p, f) => aviso('Novedades del centro de alto rendimiento', [
    f.completaron.length && `${nombrar(f.completaron)} ya ${f.completaron.length > 1 ? 'aprovecharon' : 'aprovechó'} todo lo que el centro ${f.completaron.length > 1 ? 'les' : 'le'} puede dar con este entrenador: podés darle el lugar a alguien más.`,
    f.seFueron.length && `${nombrar(f.seFueron)} ya no ${f.seFueron.length > 1 ? 'están en el club y dejaron' : 'está en el club y dejó'} ${cantidad(f.seFueron.length, 'lugar', 'lugares')}.`,
    f.dejaronLaClinica.length && `En la clínica ${f.dejaronLaClinica.length > 1 ? 'dejaron' : 'dejó'} de venir ${nombrar(f.dejaronLaClinica)}: podés anotar a ${f.dejaronLaClinica.length > 1 ? 'otros' : 'alguien más'}.`,
  ].filter(Boolean).join(' '), f),
  volvioDeEuropa: (p, f) => aviso('Volviste a la Argentina', `${f.porSuCuenta ? 'Dejaste tu contrato con' : 'Terminó tu contrato con'} ${f.equipo} (${f.division}). Desde esta semana entrenás otra vez en tu club.`, f),
  equipoPersonalSeVa: (p, f) => aviso('Se fue tu equipo', `La cuenta quedó en rojo y no pudiste pagarle a tu ${EQUIPO_PERSONAL.niveles[f.nivel].nombre.toLowerCase()}. Seguís entrenando con la gente de tu club.`, f),
  equipoSeVa: (p, f) => aviso('Se fue tu equipo', `La cuenta quedó en rojo y no pudiste pagarles: ${f.quienes.map((q) => EQUIPO_PROPIO[q].nombre.toLowerCase()).join(', ')}.`, f),
  becas: (p, f) => aviso('Tus alumnos afuera', f.avisos.map((a) => a.texto).join(' '), { avisos: f.avisos }),
  alumnoSeVa: (p, f) => aviso('Un alumno se va', 'Alguien dejó de entrenar con vos.', f),
};

/** Todos los tipos de freno que existen (los que piden decidir y los avisos), para el catálogo de arte. */
export const TIPOS_DE_FRENO = [...Object.keys(TIPOS), ...Object.keys(AVISOS), 'partidoEnVivo'];

let contador = 0;

/**
 * Convierte un freno del motor en el uniforme.
 * @returns {{ publico: object, motor: object }} lo que ve la interfaz (con `id` nuevo) y el freno original que hace falta para aplicar la respuesta
 */
export function describirFreno(partida, frenoDelMotor) {
  // Las ofertas de marcas del club vienen con el mismo tipo que las del usuario y `titular: 'club'`.
  const freno = frenoDelMotor.titular === 'club' && frenoDelMotor.tipo === 'ofertaSponsor' ? { ...frenoDelMotor, tipo: 'ofertaAuspicio' } : frenoDelMotor;
  const hecho = TIPOS[freno.tipo]
    ? TIPOS[freno.tipo].describir(partida, freno)
    : (AVISOS[freno.tipo] ?? (() => aviso(freno.tipo, 'Novedad.', freno)))(partida, freno);
  contador += 1;
  return { publico: { id: `f${contador}`, tipo: freno.tipo, ...hecho }, motor: freno };
}

/** Si el tipo pide decidir algo (si no, es un aviso). */
export const pideDecidir = (tipo) => Boolean(TIPOS[tipo]);

/**
 * Aplica la respuesta a un freno.
 * @returns {{ ok: boolean, motivo?: string, sigue?: boolean }}
 */
export function aplicarRespuesta(partida, freno, clave, sesion) {
  const tipo = TIPOS[freno.tipo];
  if (!tipo) return clave === 'entendido' ? { ok: true } : { ok: false, motivo: 'Este aviso solo se contesta con "entendido"' };
  try {
    return tipo.aplicar(partida, freno, clave, sesion);
  } catch (error) {
    return { ok: false, motivo: error.message };
  }
}

/** Un freno del motor para el freno de ofertas de auspicio del club (el motor no lo devuelve como freno propio). */
export const FRENOS_QUE_SE_RECALCULAN = new Set(['ofertaSponsor', 'ofertaAuspicio']);
