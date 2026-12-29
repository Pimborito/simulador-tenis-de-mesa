// El estudio y el trabajo (v0.117.0): qué hace hoy, cuánto le falta para recibirse, las carreras con lo que da cada título y las combinaciones que puede
// elegir, con el tiempo que le llevan, lo que paga cada una y lo que pondría la familia. Solo lee; se cambia con la acción `estudiarYTrabajar`. Las reglas están en
// engine/carrera/estudioYTrabajo.js.

import { CARRERAS, FRANJAS_DE_LA_CARRERA, FRANJAS_FIJAS, RITMOS, TEXTOS_DE_ESTUDIO as T } from '../../data/estudioYTrabajo.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { accionesDeEstudioYTrabajo, cambioCompleto, crearVida, efectoDelTitulo, estudia, franjasDeLaCombinacion, franjasQueOcupa, loQueHace, motivoDeNoCambiar, ocupacionEscrita, titulosDe, vidaConElCambio } from '../../engine/carrera/estudioYTrabajo.js';
import { ingresoDeLaFranja } from '../../engine/economia/costos.js';
import { precio } from '../../engine/economia/cuenta.js';
import { aporteSemanal, parteDelAportePorEstudio } from '../../engine/economia/familia.js';
import { llenar } from '../../engine/textos.js';
import { cantidad } from '../formato.js';
import { pesosEnPantalla } from './comun.js';

const monto = (valor) => ({ valor: Math.round(valor), texto: pesosEnPantalla(valor) });

/** Lo que gana por semana trabajando así, a precios de hoy: por franja si es jugador, un monto fijo si es entrenador. */
function pagaPorSemana({ usuario, etapa, economia }, { estudio, trabajo }) {
  if (trabajo === 'nada') return 0;
  if (etapa === 'entrenador') return precio(economia, efectoDelTitulo(usuario.formacion, 'trabajoDeEntrenador', 0));
  return franjasDeLaCombinacion(estudio, trabajo).trabajo * ingresoDeLaFranja(economia, 'trabajo', usuario.formacion);
}

/**
 * Hasta cuánto le pondría la familia por semana con ese cambio (si le sobra plata, cubre solo lo que gasta) y si se lo `baja` o se lo `devuelve` contra lo de hoy (`cambia`,
 * null si queda igual). null si la familia ya no lo mantiene o es entrenador, que no depende de lo que estudie.
 */
function aporteCon({ usuario, etapa, economia }, cambio) {
  const hoy = parteDelAportePorEstudio(usuario);
  const parte = parteDelAportePorEstudio({ ...usuario, vida: vidaConElCambio(usuario, cambio) });
  const hasta = aporteSemanal(economia, usuario.edad, null, parte);
  if (etapa === 'entrenador' || !hasta) return null;
  const cambia = parte < hoy ? 'baja' : parte > hoy ? 'devuelve' : null;
  return { ...monto(hasta), cambia, aviso: cambia ? llenar(T.aporte[cambia], { monto: pesosEnPantalla(hasta), hoy: pesosEnPantalla(aporteSemanal(economia, usuario.edad, null, hoy)) }) : null };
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
      ...(deEntrenador ? { acciones: Object.values(accionesDeEstudioYTrabajo(usuario, partida.entrenador.rol, { estudio, trabajo })).reduce((a, b) => a + b, 0) } : { franjas: facultad + deTrabajo, ocupa: franjasQueOcupa(estudio, trabajo) }),
      paga: monto(pagaPorSemana(partida, { estudio, trabajo })), aporte: aporteCon(partida, cambio),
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
