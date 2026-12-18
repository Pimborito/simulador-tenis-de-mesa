// El motor de punto detallado (v0.62, etapa B del punto interactivo): juega los puntos de los partidos del usuario. Mismo punto que el
// motor rápido (`punto.js`: saque → recepción → tercera → peloteo), pero cada golpe bueno deja una pelota con estado (`pelota.js`) que va
// en el golpe y que recibe el que devuelve, y cada error trae cómo falló (`tipoDeError`, `errores.js`: solo una etiqueta, no cambia el punto). Tiene su catálogo ampliado (v0.62.1: 8 saques y 8 recepciones; v0.62.2: 5 terceras y 11 golpes
// de peloteo; `*_DETALLADOS` de data/golpes.js) y lo bien que le sale a un golpe la pelota que le llega sale de sus características
// (`efectividad.js`) y no de una tabla. El balance se calibra para que sea el del rápido (`pruebas/revisiones/golpes-ampliados.js`): la
// paridad exacta de la v0.62.0 ya no vale. A los decisores les avisa con `detallado: true` en la situación para que elijan del catálogo ampliado.
//
// Mismo contrato que `jugarPunto`: recibe `{ secuencia, azar, situacion }` y devuelve `{ ganador, golpes, final }`; cada golpe lleva además
// `pelota` (salvo los errores). Los decisores reciben en la situación `pelotaQueLlega` (la pelota que tienen que devolver).

import { SAQUES_DETALLADOS as SAQUES, RECEPCIONES_DETALLADAS as RECEPCIONES, TERCERAS_DETALLADAS as TERCERAS_BOLAS, PELOTEO_DETALLADO as GOLPES_PELOTEO, GOLPES_CORTADOS } from '../../data/golpes.js';
import { habilidadEfectiva } from './habilidad.js';
import { sigmoide, limitar } from '../util.js';
import { registrarObservacion } from './libreta.js';
import { CALIBRACION, probabilidadError, calidadGolpe, costoDeZona, zonaDeSaqueCruzado, promedio, situacionPara } from './punto.js';
import { crearPelota } from './pelota.js';
import { efectividadDeRecepcion, efectividadDeGolpe } from './efectividad.js';
import { tipoDeError } from './errores.js';

const C = CALIBRACION;

export function jugarPuntoDetallado({ secuencia, azar, situacion }) {
  const golpes = [];
  const dobles = secuencia.length === 4;
  const [sacador, restador] = secuencia;

  // --- Saque ---
  const eleccionSaque = sacador.decisor.elegirSaque({ ...situacionPara(situacion, sacador, restador), golpesDelPunto: golpes, detallado: true });
  if (dobles) eleccionSaque.zona = zonaDeSaqueCruzado(eleccionSaque.zona, restador.jugador, azar);
  const saque = SAQUES[eleccionSaque.tipo];
  const habSaque = habilidadEfectiva(sacador.jugador, 'saque', null, sacador.ctx, { conMovimiento: false });
  const pErrorSaque = sigmoide(-((habSaque - 50) / 20) + saque.riesgo * 1.5 - 4.4);
  registrarObservacion(sacador.ctx, 'saques', eleccionSaque.tipo, eleccionSaque.zona);
  if (azar.chance(pErrorSaque)) {
    golpes.push({ quien: 0, pegador: 0, fase: 'saque', golpe: eleccionSaque.tipo, zona: eleccionSaque.zona, resultado: 'error', tipoDeError: tipoDeError({ golpe: saque, dificultad: 0, numero: 1, zona: eleccionSaque.zona, marcador: situacion.marcador }) });
    return { ganador: 'restador', golpes, final: 'errorSaque' };
  }
  let calidad = limitar(saque.calidadBase + ((habSaque - 50) / 100) * 0.6 + azar.normal(0, 0.08) - costoDeZona(eleccionSaque.zona), 0.05, 1);
  let pelota = crearPelota(saque, calidad, eleccionSaque.zona);
  golpes.push({ quien: 0, pegador: 0, fase: 'saque', golpe: eleccionSaque.tipo, zona: eleccionSaque.zona, calidad, pelota });

  // --- Recepción ---
  const eleccionRec = restador.decisor.elegirRecepcion({ ...situacionPara(situacion, restador, secuencia[2 % secuencia.length]), saque: eleccionSaque, golpesDelPunto: golpes, pelotaQueLlega: pelota, detallado: true });
  const rec = RECEPCIONES[eleccionRec.tipo];
  const efect = efectividadDeRecepcion(eleccionRec.tipo, pelota);
  registrarObservacion(restador.ctx, 'recepciones', eleccionRec.tipo, eleccionRec.zona);
  const habRec = habilidadEfectiva(restador.jugador, rec.atributo, eleccionSaque.zona, restador.ctx, { conMovimiento: false });
  if (azar.chance(probabilidadError(habRec, calidad, rec.riesgo, efect))) {
    golpes.push({ quien: 1, pegador: 1, fase: 'recepcion', golpe: eleccionRec.tipo, resultado: 'error', tipoDeError: tipoDeError({ golpe: rec, dificultad: calidad, numero: 2, marcador: situacion.marcador }) });
    return { ganador: 'sacador', golpes, final: calidad >= C.umbralGanador ? 'ganador' : 'error' };
  }
  calidad = calidadGolpe(rec, habRec, calidad, azar, efect) - costoDeZona(eleccionRec.zona);
  let zona = eleccionRec.zona;
  let cortada = false;
  pelota = crearPelota(rec, calidad, zona);
  golpes.push({ quien: 1, pegador: 1, fase: 'recepcion', golpe: eleccionRec.tipo, zona, calidad, pelota });

  // --- Tercera bola y peloteo ---
  for (let n = 3; n <= C.maxGolpes; n++) {
    const pegador = (n - 1) % secuencia.length;
    const quien = (n - 1) % 2;
    const actual = secuencia[pegador];
    const rival = secuencia[n % secuencia.length]; // quien tiene que devolver esta pelota
    const sit = { ...situacionPara(situacion, actual, rival), dificultad: calidad, zonaQueLlega: zona, golpeNumero: n, pelotaCortada: cortada, golpesDelPunto: golpes, pelotaQueLlega: pelota, detallado: true };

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

    // Cuánto le conviene a este golpe la pelota que llega (atacar una pelota cortada cuesta más, el remate pide una pelota alta, etc.).
    const ajuste = efectividadDeGolpe(eleccion.tipo, pelota);

    const hab = habilidadEfectiva(actual.jugador, golpe.atributo, zona, actual.ctx);
    if (azar.chance(probabilidadError(hab, calidad, golpe.riesgo, ajuste))) {
      golpes.push({ quien, pegador, fase: n === 3 ? 'tercera' : 'peloteo', golpe: eleccion.tipo, resultado: 'error', tipoDeError: tipoDeError({ golpe, dificultad: calidad, numero: n, marcador: situacion.marcador }) });
      return { ganador: quien === 0 ? 'restador' : 'sacador', golpes, final: calidad >= C.umbralGanador ? 'ganador' : 'error' };
    }
    calidad = calidadGolpe(golpe, hab, calidad, azar, ajuste) - costoDeZona(eleccion.zona);
    zona = eleccion.zona;
    cortada = GOLPES_CORTADOS.includes(eleccion.tipo);
    pelota = crearPelota(golpe, calidad, zona);
    golpes.push({ quien, pegador, fase: n === 3 ? 'tercera' : 'peloteo', golpe: eleccion.tipo, zona, calidad, pelota });
  }
  // Peloteo larguísimo: lo define el lado con más resistencia.
  const resistencia = (lado) => promedio(secuencia.filter((_, i) => i % 2 === lado).map((s) => s.jugador.atributos.resistencia));
  const ganaSacador = resistencia(0) + azar.normal(0, 10) >= resistencia(1);
  return { ganador: ganaSacador ? 'sacador' : 'restador', golpes, final: 'error' };
}
