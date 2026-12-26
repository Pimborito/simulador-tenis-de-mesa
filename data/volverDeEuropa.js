// Textos de volver de Europa antes de que termine el contrato (v0.134.0; los usan engine/carrera/volverDeEuropa.js y api/vistas/europa.js). {equipo}, {semanas} ('12 semanas'),
// {sueldos} y {pasaje} (montos ya escritos).

export const VOLVER_DE_EUROPA = {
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
};
