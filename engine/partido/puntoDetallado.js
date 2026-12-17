// El motor de punto detallado (v0.62, etapa B del punto interactivo): juega los puntos de los partidos del usuario. Mismo punto que el
// motor rápido (`punto.js`: saque → recepción → tercera → peloteo, mismas probabilidades y mismo azar en el mismo orden), pero cada golpe
// bueno deja una pelota con estado (`pelota.js`) que va en el golpe y que recibe el que devuelve. En esta versión las características de
// la pelota no cambian las probabilidades: con la misma semilla da exactamente lo mismo que el motor rápido (lo comprueba
// `pruebas/revisiones/punto-detallado.js`). Desde la v0.62.1 el catálogo se amplía y las características pasan a condicionar los golpes;
// ahí se calibra para que el balance siga siendo el del rápido.
//
// Mismo contrato que `jugarPunto`: recibe `{ secuencia, azar, situacion }` y devuelve `{ ganador, golpes, final }`; cada golpe lleva además
// `pelota` (salvo los errores). Los decisores reciben en la situación `pelotaQueLlega` (la pelota que tienen que devolver).

import { SAQUES, RECEPCIONES, TERCERAS_BOLAS, GOLPES_PELOTEO, EFECTIVIDAD_RECEPCION } from '../../data/golpes.js';
import { habilidadEfectiva } from './habilidad.js';
import { sigmoide, limitar } from '../util.js';
import { registrarObservacion } from './libreta.js';
import { CALIBRACION, probabilidadError, calidadGolpe, costoDeZona, zonaDeSaqueCruzado, promedio, situacionPara } from './punto.js';
import { crearPelota } from './pelota.js';

const C = CALIBRACION;

export function jugarPuntoDetallado({ secuencia, azar, situacion }) {
  const golpes = [];
  const dobles = secuencia.length === 4;
  const [sacador, restador] = secuencia;

  // --- Saque ---
  const eleccionSaque = sacador.decisor.elegirSaque({ ...situacionPara(situacion, sacador, restador), golpesDelPunto: golpes });
  if (dobles) eleccionSaque.zona = zonaDeSaqueCruzado(eleccionSaque.zona, restador.jugador, azar);
  const saque = SAQUES[eleccionSaque.tipo];
  const habSaque = habilidadEfectiva(sacador.jugador, 'saque', null, sacador.ctx, { conMovimiento: false });
  const pErrorSaque = sigmoide(-((habSaque - 50) / 20) + saque.riesgo * 1.5 - 4.4);
  registrarObservacion(sacador.ctx, 'saques', eleccionSaque.tipo, eleccionSaque.zona);
  if (azar.chance(pErrorSaque)) {
    golpes.push({ quien: 0, pegador: 0, fase: 'saque', golpe: eleccionSaque.tipo, zona: eleccionSaque.zona, resultado: 'error' });
    return { ganador: 'restador', golpes, final: 'errorSaque' };
  }
  let calidad = limitar(saque.calidadBase + ((habSaque - 50) / 100) * 0.6 + azar.normal(0, 0.08) - costoDeZona(eleccionSaque.zona), 0.05, 1);
  let pelota = crearPelota(saque, calidad, eleccionSaque.zona);
  golpes.push({ quien: 0, pegador: 0, fase: 'saque', golpe: eleccionSaque.tipo, zona: eleccionSaque.zona, calidad, pelota });

  // --- Recepción ---
  const eleccionRec = restador.decisor.elegirRecepcion({ ...situacionPara(situacion, restador, secuencia[2 % secuencia.length]), saque: eleccionSaque, golpesDelPunto: golpes, pelotaQueLlega: pelota });
  const rec = RECEPCIONES[eleccionRec.tipo];
  const efect = EFECTIVIDAD_RECEPCION[eleccionSaque.tipo][eleccionRec.tipo];
  registrarObservacion(restador.ctx, 'recepciones', eleccionRec.tipo, eleccionRec.zona);
  const habRec = habilidadEfectiva(restador.jugador, rec.atributo, eleccionSaque.zona, restador.ctx, { conMovimiento: false });
  if (azar.chance(probabilidadError(habRec, calidad, rec.riesgo, efect))) {
    golpes.push({ quien: 1, pegador: 1, fase: 'recepcion', golpe: eleccionRec.tipo, resultado: 'error' });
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
    const sit = { ...situacionPara(situacion, actual, rival), dificultad: calidad, zonaQueLlega: zona, golpeNumero: n, pelotaCortada: cortada, golpesDelPunto: golpes, pelotaQueLlega: pelota };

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

    // Atacar una pelota cortada cuesta más (efecto abajo).
    let ajuste = 0;
    if (cortada && golpe.riesgo >= 0.7) ajuste -= 0.06;

    const hab = habilidadEfectiva(actual.jugador, golpe.atributo, zona, actual.ctx);
    if (azar.chance(probabilidadError(hab, calidad, golpe.riesgo, ajuste))) {
      golpes.push({ quien, pegador, fase: n === 3 ? 'tercera' : 'peloteo', golpe: eleccion.tipo, resultado: 'error' });
      return { ganador: quien === 0 ? 'restador' : 'sacador', golpes, final: calidad >= C.umbralGanador ? 'ganador' : 'error' };
    }
    calidad = calidadGolpe(golpe, hab, calidad, azar, ajuste) - costoDeZona(eleccion.zona);
    zona = eleccion.zona;
    cortada = eleccion.tipo === 'corte';
    pelota = crearPelota(golpe, calidad, zona);
    golpes.push({ quien, pegador, fase: n === 3 ? 'tercera' : 'peloteo', golpe: eleccion.tipo, zona, calidad, pelota });
  }
  // Peloteo larguísimo: lo define el lado con más resistencia.
  const resistencia = (lado) => promedio(secuencia.filter((_, i) => i % 2 === lado).map((s) => s.jugador.atributos.resistencia));
  const ganaSacador = resistencia(0) + azar.normal(0, 10) >= resistencia(1);
  return { ganador: ganaSacador ? 'sacador' : 'restador', golpes, final: 'error' };
}
