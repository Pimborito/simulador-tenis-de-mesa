// El estudio y el trabajo (v0.117.0): qué hace hoy, cuánto le falta para recibirse, las carreras con lo que da cada título y las combinaciones que puede
// elegir, con el tiempo que le llevan y lo que paga cada una. Solo lee; se cambia con la acción `estudiarYTrabajar`. Las reglas están en
// engine/carrera/estudioYTrabajo.js.

import { CARRERAS, FRANJAS_DE_LA_CARRERA, FRANJAS_FIJAS, RITMOS, TEXTOS_DE_ESTUDIO as T } from '../../data/estudioYTrabajo.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { cambioCompleto, crearVida, efectoDelTitulo, estudia, franjasDeLaCombinacion, loQueHace, motivoDeNoCambiar, ocupacionEscrita, titulosDe } from '../../engine/carrera/estudioYTrabajo.js';
import { ingresoDeLaFranja } from '../../engine/economia/costos.js';
import { precio } from '../../engine/economia/cuenta.js';
import { cantidad } from '../formato.js';
import { pesosEnPantalla } from './comun.js';

const monto = (valor) => ({ valor: Math.round(valor), texto: pesosEnPantalla(valor) });

/** Lo que gana por semana trabajando así, a precios de hoy: por franja si es jugador, un monto fijo si es entrenador. */
function pagaPorSemana({ usuario, etapa, economia }, { estudio, trabajo }) {
  if (trabajo === 'nada') return 0;
  if (etapa === 'entrenador') return precio(economia, efectoDelTitulo(usuario.formacion, 'trabajoDeEntrenador', 0));
  return franjasDeLaCombinacion(estudio, trabajo).trabajo * ingresoDeLaFranja(economia, 'trabajo', usuario.formacion);
}

/** Lo que hace en una combinación, escrito: "Facultad a medio ritmo y medio trabajo ($ 72.000 por semana)". */
export function escribirElCambio(partida, pedido) {
  const { estudio, trabajo } = cambioCompleto(partida.usuario, pedido);
  const paga = pagaPorSemana(partida, { estudio, trabajo });
  const deja = estudio === 'nada' && estudia(partida.usuario) ? ', con la carrera en pausa' : '';
  const hace = [...(estudio === 'nada' ? [] : [RITMOS[estudio].estudio]), ...(trabajo === 'nada' ? [] : [RITMOS[trabajo].trabajo])];
  if (!hace.length) return `Dedicarte de lleno al tenis de mesa${deja}`;
  return `${hace.map((x, i) => (i ? x.toLowerCase() : x)).join(' y ')}${deja}${paga ? ` (${pesosEnPantalla(paga)} por semana)` : ''}`;
}

/** Cómo se llama él o ella con ese título. */
export const nombreDelTitulo = ({ sexo }, carrera) => CARRERAS[carrera].titulo[sexo === 'f' ? 'f' : 'm'];

/** Cuánto falta a un ritmo, escrito. */
function cuantoFalta(franjas, ritmo) {
  const semanas = Math.ceil(franjas / franjasDeLaCombinacion(ritmo, 'nada').facultad);
  return semanas >= SEMANAS_POR_ANIO ? cantidad(Math.round(semanas / SEMANAS_POR_ANIO), 'año') : cantidad(semanas, 'semana');
}

export function vistaDelEstudioYElTrabajo(partida) {
  const { usuario, etapa } = partida;
  const vida = usuario.vida ?? crearVida();
  const deEntrenador = etapa === 'entrenador';
  const titulos = titulosDe(usuario.formacion);
  const carreras = Object.entries(CARRERAS).map(([clave, c]) => {
    const hechas = vida.avances[clave] ?? 0;
    const faltan = FRANJAS_DE_LA_CARRERA - hechas;
    const recibido = titulos.includes(clave);
    return {
      clave, nombre: c.nombre, titulo: nombreDelTitulo(usuario, clave), deJugador: c.deJugador, deEntrenador: c.deEntrenador, recibido,
      avance: recibido ? 100 : Math.floor((hechas / FRANJAS_DE_LA_CARRERA) * 100), faltaACompleto: recibido ? null : cuantoFalta(faltan, 'completo'), faltaAMedio: recibido ? null : cuantoFalta(faltan, 'medio'),
    };
  });
  const combinaciones = Object.keys(FRANJAS_FIJAS).map((clave) => {
    const [estudio, trabajo] = clave.split('+');
    const cambio = { estudio, trabajo, carrera: vida.carrera };
    const motivo = motivoDeNoCambiar(partida, cambio);
    const { facultad, trabajo: deTrabajo } = franjasDeLaCombinacion(estudio, trabajo);
    return {
      clave, estudio, trabajo, texto: escribirElCambio(partida, { estudio, trabajo }), actual: vida.estudio === estudio && vida.trabajo === trabajo,
      ...(deEntrenador ? { acciones: RITMOS[estudio].accionesDeEntrenador + RITMOS[trabajo].accionesDeEntrenador } : { franjas: facultad + deTrabajo }),
      paga: monto(pagaPorSemana(partida, { estudio, trabajo })),
      // Si solo falta decir la carrera, se puede: va en el mismo pedido.
      puede: !motivo || motivo === 'faltaCarrera', pideCarrera: motivo === 'faltaCarrera', motivo: motivo ? T.motivos[motivo] : null,
    };
  });
  return {
    hoy: { hace: loQueHace(usuario), texto: ocupacionEscrita(usuario), estudio: vida.estudio, trabajo: vida.trabajo, carrera: vida.carrera, paga: monto(pagaPorSemana(partida, vida)) },
    enPausa: usuario.residencia && !deEntrenador ? T.enPausa : null,
    titulos: titulos.map((clave) => ({ clave, texto: nombreDelTitulo(usuario, clave) })), carreras, combinaciones,
  };
}
