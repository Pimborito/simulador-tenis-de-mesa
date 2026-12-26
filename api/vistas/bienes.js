// La casa y el auto (v0.132.0): dónde vive, si tiene auto, qué le cambia cada cosa y lo que puede comprar o vender, de jugador o de entrenador. Solo lee; las reglas están en
// engine/economia/bienes.js.

import { AUTO, VIVIENDAS, TEXTOS_DE_LOS_BIENES as T, TEXTOS_DEL_AHORRO as A } from '../../data/bienes.js';
import { precio } from '../../engine/economia/cuenta.js';
import { loQueAhorra, loQueHayQuePoner, motivoDeNoComprar, precioDelBien, tieneAuto, valorDelBien, valorDeSusBienes, viviendaDe } from '../../engine/economia/bienes.js';
import { pesosEnPantalla } from './comun.js';

const monto = (valor) => ({ valor: Math.round(valor), texto: pesosEnPantalla(valor) });

export function vistaDeLosBienes(partida) {
  const { usuario, economia, etapa } = partida;
  const vive = viviendaDe(usuario);
  const deDondeSale = (que, ahorro) => {
    if (que !== 'auto') return usuario.residencia ? A.viviendoAfuera : A.vivienda;
    return tieneAuto(usuario) ? (ahorro ? A.conAuto : A.conAutoSinViajes) : ahorro ? A.auto : A.sinViajes;
  };
  const bien = (que, datos, suyo, efecto) => {
    const motivo = suyo ? null : motivoDeNoComprar(partida, que);
    const ahorro = loQueAhorra(partida, que);
    return {
      clave: que, nombre: datos.nombre, efecto, gastoSemanal: monto(precio(economia, datos.gastoSemanal)), ahorroSemanal: monto(ahorro), ahorroTexto: deDondeSale(que, ahorro), esTuyo: suyo, precio: monto(precioDelBien(economia, que)),
      hayQuePoner: suyo ? null : monto(loQueHayQuePoner(partida, que)), seVendeEn: monto(valorDelBien(economia, que)), puedeComprarlo: !suyo && !motivo, motivo,
    };
  };
  return {
    vivienda: { actual: vive, nombre: VIVIENDAS[vive].nombre, efecto: T[vive], opciones: ['departamento', 'casa'].map((que) => bien(que, VIVIENDAS[que], vive === que, T[que])) },
    auto: bien('auto', AUTO, tieneAuto(usuario), T.auto[etapa]),
    valorDeLoTuyo: monto(valorDeSusBienes(partida)),
  };
}
