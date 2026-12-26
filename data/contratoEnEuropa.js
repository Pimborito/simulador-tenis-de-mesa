// Textos del contrato de quien vive en Europa: volver antes de que termine (v0.134.0) y renovarlo (v0.135.0). Los usan engine/carrera/contratoEnEuropa.js, api/vistas/europa.js y
// api/frenos.js. {equipo}, {semanas} ('12 semanas'), {sueldo}, {sueldos} y {pasaje} (montos ya escritos).

export const CONTRATO_EN_EUROPA = {
  volver: {
    motivos: {
      noViveAfuera: 'No vivís en Europa',
      torneo: 'Esta semana estás anotado en un torneo de afuera: borrate o volvé la semana que viene',
      sinPlata: 'No te alcanza para el pasaje de vuelta',
    },
    pierde: {
      temporada: 'Dejás {equipo} con {semanas} de contrato por delante ({sueldos} de sueldo). El pasaje de vuelta sale {pasaje}.',
      aFormarse: 'Dejás {equipo} con {semanas} en el centro por delante. El pasaje te lo pagan ellos.',
    },
    pedido: 'Volvés esta semana. Hasta que pase la semana podés cambiar de idea.',
    // Lo que lo ocupa esa semana, para los torneos de afuera ("Esta semana tenés ...").
    ocupado: 'la vuelta a la Argentina',
  },
  renovar: {
    titulo: 'Te ofrecen renovar',
    texto: '{equipo} quiere que sigas: tu contrato termina {cuando}. Si renovás, te quedás allá una temporada más; si no, volvés cuando termine. Podés cambiar de idea hasta ese día.',
    opciones: { si: 'Renovar una temporada más, {sueldo}', no: 'No, vuelvo cuando termine' },
    motivos: { sinOferta: 'Tu equipo no te ofreció renovar', vuelve: 'Pediste volver esta semana: primero arrepentite' },
    pedido: 'Renovás esta semana. Hasta que pase la semana podés cambiar de idea.',
  },
};
