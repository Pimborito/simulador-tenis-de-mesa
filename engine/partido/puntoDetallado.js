// El motor de punto detallado (v0.62, etapa B del punto interactivo): juega los puntos de los partidos del usuario. Mismo punto que el
// motor rápido (`punto.js`: saque → recepción → tercera → peloteo), pero cada golpe bueno deja una pelota con estado (`pelota.js`) que va
// en el golpe y que recibe el que devuelve, y cada error trae cómo falló (`tipoDeError`, `errores.js`: solo una etiqueta, no cambia el punto). Tiene su catálogo ampliado (v0.62.1: 8 saques y 8 recepciones; v0.62.2: 5 terceras y 11 golpes
// de peloteo; `*_DETALLADOS` de data/golpes.js) y lo bien que le sale a un golpe la pelota que le llega sale de sus características
// (`efectividad.js`) y no de una tabla. El balance se calibra para que sea el del rápido (`pruebas/revisiones/golpes-ampliados.js`): la
// paridad exacta de la v0.62.0 ya no vale. Lo que en la realidad no se puede hacer no se elige (v0.92.0, `posibles.js`). A los decisores les avisa con `detallado: true` en la situación para que elijan del catálogo ampliado.
//
// v0.63 (etapa C): cada jugador lleva su posición en el punto (`posicion.js`: distancia a la mesa, lugar lateral y equilibrio) y cada golpe
// publica la del que pega (`posicion`) y la del rival cuando sale la pelota (`posicionRival`). Desde la v0.63.1 la posición también
// pesa: pegar sin equilibrio, o con una pelota corta estando lejos de la mesa (o una larga y rápida estando pegado), suma o resta al mismo
// `ajuste` que la afinidad con la pelota que llega (`ajusteDePosicion`, centrado: en promedio no mueve el balance). Desde la v0.141.0 también
// pesa lo que corre de costado, y cada uno sale antes para el lado al que le vienen jugando (`saleAntes`). Desde la v0.143.0 la presión se
// junta (`aprieto.js`): el que viene devolviendo pelotas exigidas falla cada vez más y, desde la v0.155.0, la devuelve más floja y sufre el contrapié.
//
// Mismo contrato que `jugarPunto`: recibe `{ secuencia, azar, situacion }` y devuelve `{ ganador, golpes, final }`; cada golpe lleva además
// `pelota` (salvo los errores). Los decisores reciben en la situación `pelotaQueLlega` (la pelota que tienen que devolver).

import { SAQUES_DETALLADOS as SAQUES, RECEPCIONES_DETALLADAS as RECEPCIONES, TERCERAS_DETALLADAS as TERCERAS_BOLAS, PELOTEO_DETALLADO as GOLPES_PELOTEO, GOLPES_CORTADOS } from '../../data/golpes.js';
import { habilidadEfectiva } from './habilidad.js';
import { sigmoide, limitar } from '../util.js';
import { registrarObservacion, registrarLado } from './libreta.js';
import { CALIBRACION, probabilidadError, calidadGolpe, costoDeZona, zonaDeSaqueCruzado, promedio, situacionPara } from './punto.js';
import { crearPelota } from './pelota.js';
import { efectividadDeRecepcion, efectividadDeGolpe } from './efectividad.js';
import { tipoDeError } from './errores.js';
import { anticipacion, saleAntes } from './anticipacion.js';
import { POSICION } from '../../data/posicion.js';
import { ajusteDelAprieto, aprietoAlDevolver, loQueAfloja, loQueCastiga } from './aprieto.js';
import { posicionInicial, alRecibir, recuperar, posicionPublica, ajusteDePosicion } from './posicion.js';

const C = CALIBRACION;

export function jugarPuntoDetallado({ secuencia, azar, situacion }) {
  const golpes = [];
  const dobles = secuencia.length === 4;
  const [sacador, restador] = secuencia;
  const pos = secuencia.map((s) => posicionInicial(s.jugador));
  /** La posición del que pega (`i`) y la del rival (`j`) en este momento, como se publica. */
  const posiciones = (i, j) => ({ posicion: posicionPublica(pos[i]), posicionRival: posicionPublica(pos[j]) });
  /** Cuánto se esperaba `recibe` el último golpe, que pegó `pega`. */
  const seLoEspera = (pega, recibe) => { const { golpe, fase } = golpes.at(-1); return anticipacion(golpe, { fase, golpes, turno: golpes.length - 1, enJuego: secuencia.length, pega, recibe }); };

  // --- Saque ---
  const eleccionSaque = sacador.decisor.elegirSaque({ ...situacionPara(situacion, sacador, restador), golpesDelPunto: golpes, detallado: true, ...posiciones(0, 1) });
  if (dobles) eleccionSaque.zona = zonaDeSaqueCruzado(eleccionSaque.zona, restador.jugador, azar);
  const saque = SAQUES[eleccionSaque.tipo];
  const habSaque = habilidadEfectiva(sacador.jugador, 'saque', null, sacador.ctx, { conMovimiento: false });
  const pErrorSaque = sigmoide(-((habSaque - 50) / 20) + saque.riesgo * 1.5 - 4.4);
  registrarObservacion(sacador.ctx, 'saques', eleccionSaque.tipo, eleccionSaque.zona);
  if (azar.chance(pErrorSaque)) {
    golpes.push({ quien: 0, pegador: 0, fase: 'saque', golpe: eleccionSaque.tipo, zona: eleccionSaque.zona, resultado: 'error', tipoDeError: tipoDeError({ golpe: saque, dificultad: 0, numero: 1, zona: eleccionSaque.zona, marcador: situacion.marcador }), ...posiciones(0, 1) });
    return { ganador: 'restador', golpes, final: 'errorSaque' };
  }
  let calidad = limitar(saque.calidadBase + ((habSaque - 50) / 100) * 0.6 + azar.normal(0, 0.08) - costoDeZona(eleccionSaque.zona), 0.05, 1);
  let pelota = crearPelota(saque, calidad, eleccionSaque.zona);
  golpes.push({ quien: 0, pegador: 0, fase: 'saque', golpe: eleccionSaque.tipo, zona: eleccionSaque.zona, calidad, pelota, ...posiciones(0, 1) });
  pos[0] = recuperar(pos[0], sacador.jugador, saque);

  // --- Recepción ---
  const iRestador = 1, iSiguiente = 2 % secuencia.length;
  pos[iRestador] = alRecibir(pos[iRestador], restador.jugador, pelota, calidad);
  const eleccionRec = restador.decisor.elegirRecepcion({ ...situacionPara(situacion, restador, secuencia[2 % secuencia.length]), saque: eleccionSaque, golpesDelPunto: golpes, pelotaQueLlega: pelota, detallado: true, ...posiciones(iRestador, iSiguiente) });
  const rec = RECEPCIONES[eleccionRec.tipo];
  const efect = efectividadDeRecepcion(eleccionRec.tipo, pelota) + ajusteDePosicion(pos[iRestador], pelota) + seLoEspera(sacador, restador);
  registrarObservacion(restador.ctx, 'recepciones', eleccionRec.tipo, eleccionRec.zona);
  const habRec = habilidadEfectiva(restador.jugador, rec.atributo, eleccionSaque.zona, restador.ctx, { conMovimiento: false });
  const presion = ajusteDelAprieto({ jugador: restador.jugador, pos: pos[iRestador], pelota, calidad, golpe: rec, habilidad: habRec });
  if (azar.chance(probabilidadError(habRec, calidad, rec.riesgo, efect + presion))) {
    golpes.push({ quien: 1, pegador: 1, fase: 'recepcion', golpe: eleccionRec.tipo, resultado: 'error', tipoDeError: tipoDeError({ golpe: rec, dificultad: calidad, numero: 2, marcador: situacion.marcador }), ...posiciones(iRestador, iSiguiente) });
    return { ganador: 'sacador', golpes, final: calidad >= C.umbralGanador ? 'ganador' : 'error' };
  }
  let aprieto = aprietoAlDevolver(pos[iRestador], pelota, calidad, rec);
  calidad = calidadGolpe(rec, habRec, calidad, azar, efect + loQueCastiga(calidad, habRec) + loQueAfloja(restador.jugador, rec, aprieto)) - costoDeZona(eleccionRec.zona);
  let zona = eleccionRec.zona;
  let cortada = false;
  pelota = crearPelota(rec, calidad, zona);
  golpes.push({ quien: 1, pegador: 1, fase: 'recepcion', golpe: eleccionRec.tipo, zona, calidad, pelota, ...posiciones(iRestador, iSiguiente) });
  pos[iRestador] = { ...recuperar(pos[iRestador], restador.jugador, rec, saleAntes(secuencia[iSiguiente], restador)), aprieto };

  // --- Tercera bola y peloteo ---
  for (let n = 3; n <= C.maxGolpes; n++) {
    const pegador = (n - 1) % secuencia.length;
    const quien = (n - 1) % 2;
    const actual = secuencia[pegador];
    const iRival = n % secuencia.length;
    const rival = secuencia[iRival]; // quien tiene que devolver esta pelota
    registrarLado(secuencia[(n - 2) % secuencia.length].ctx, pos[pegador].ultimoLado, POSICION.lateralDeZona[zona], POSICION.saleAntes.memoria);
    pos[pegador] = alRecibir(pos[pegador], actual.jugador, pelota, calidad);
    const sit = { ...situacionPara(situacion, actual, rival), dificultad: calidad, zonaQueLlega: zona, golpeNumero: n, pelotaCortada: cortada, golpesDelPunto: golpes, pelotaQueLlega: pelota, detallado: true, ...posiciones(pegador, iRival) };

    let eleccion;
    let golpe;
    if (n === 3) {
      eleccion = actual.decisor.elegirTercera(sit);
      golpe = TERCERAS_BOLAS[eleccion.tipo];
      registrarObservacion(actual.ctx, 'terceras', eleccion.tipo, eleccion.zona);
    } else {
      eleccion = actual.decisor.elegirPeloteo(sit);
      golpe = GOLPES_PELOTEO[eleccion.tipo];
      registrarObservacion(actual.ctx, 'peloteos', eleccion.tipo, eleccion.zona);
    }

    // Cuánto le conviene a este golpe la pelota que llega (atacar una pelota cortada cuesta más, etc.), cómo llegó parado y si se la esperaba.
    const ajuste = efectividadDeGolpe(eleccion.tipo, pelota) + ajusteDePosicion(pos[pegador], pelota) + seLoEspera(secuencia[(pegador - 1 + secuencia.length) % secuencia.length], actual);

    const hab = habilidadEfectiva(actual.jugador, golpe.atributo, zona, actual.ctx);
    const presion = ajusteDelAprieto({ jugador: actual.jugador, pos: pos[pegador], pelota, calidad, golpe, habilidad: hab });
    if (azar.chance(probabilidadError(hab, calidad, golpe.riesgo, ajuste + presion))) {
      golpes.push({ quien, pegador, fase: n === 3 ? 'tercera' : 'peloteo', golpe: eleccion.tipo, resultado: 'error', tipoDeError: tipoDeError({ golpe, dificultad: calidad, numero: n, marcador: situacion.marcador }), ...posiciones(pegador, iRival) });
      return { ganador: quien === 0 ? 'restador' : 'sacador', golpes, final: calidad >= C.umbralGanador ? 'ganador' : 'error' };
    }
    aprieto = aprietoAlDevolver(pos[pegador], pelota, calidad, golpe);
    calidad = calidadGolpe(golpe, hab, calidad, azar, ajuste + loQueCastiga(calidad, hab) + loQueAfloja(actual.jugador, golpe, aprieto)) - costoDeZona(eleccion.zona);
    zona = eleccion.zona;
    cortada = GOLPES_CORTADOS.includes(eleccion.tipo);
    pelota = crearPelota(golpe, calidad, zona);
    golpes.push({ quien, pegador, fase: n === 3 ? 'tercera' : 'peloteo', golpe: eleccion.tipo, zona, calidad, pelota, ...posiciones(pegador, iRival) });
    pos[pegador] = { ...recuperar(pos[pegador], actual.jugador, golpe, saleAntes(rival, actual)), aprieto };
  }
  // Peloteo larguísimo: lo define el lado con más resistencia.
  const resistencia = (lado) => promedio(secuencia.filter((_, i) => i % 2 === lado).map((s) => s.jugador.atributos.resistencia));
  const ganaSacador = resistencia(0) + azar.normal(0, 10) >= resistencia(1);
  return { ganador: ganaSacador ? 'sacador' : 'restador', golpes, final: 'error' };
}
