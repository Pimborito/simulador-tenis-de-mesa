// La casa y el auto de una persona (v0.132.0; los usa engine/economia/bienes.js): los puede comprar de jugador, desde `BIENES.edadMinima`, o de entrenador, y siguen siendo
// suyos cuando pasa de una etapa a la otra. Los precios van en pesos de 2026 y son supuestos.

export const BIENES = { edadMinima: 18 };

export const VIVIENDAS = {
  /** La parte de la vida diaria que es el alquiler: el dueño no la paga. */
  parteDelAlquiler: 0.4,
  valorDeReventa: 0.92,
  // estres: lo que le saca cada semana. lugares: cuántos hijos entran. masLugares: cómo sumar lugares, de a uno y en orden (v0.178.0; gastoSemanal es el total de ese paso, no se suma al anterior). arreglo: lo que cuesta cada arreglo de lo propio.
  alquiler: { nombre: 'Alquilar', precio: 0, gastoSemanal: 0, estres: 0, lugares: 1, masLugares: [{ nombre: 'Alquilar algo más grande', precio: 0, gastoSemanal: 12000 }, { nombre: 'Alquilar algo todavía más grande', precio: 0, gastoSemanal: 36000 }] },
  departamento: { nombre: 'Departamento propio', precio: 45e6, gastoSemanal: 14000, estres: -0.5, lugares: 1, masLugares: [{ nombre: 'Remodelar el departamento', precio: 10e6 }], arreglo: 900000 },
  casa: { nombre: 'Casa propia', precio: 95e6, gastoSemanal: 24000, estres: -1, lugares: 2, masLugares: [{ nombre: 'Remodelar la casa', precio: 15e6 }], arreglo: 2.8e6 },
};

/** La vivienda propia pide un arreglo cada tantas semanas (entre las dos); sin pagarlo no se descansa mejor. */
export const ARREGLOS = { cada: [104, 208] };

/** Lo que suma de estrés cada semana vivir con más hijos que lugares. */
export const FALTA_DE_LUGAR = { estres: 1 };

export const AUTO = {
  nombre: 'Auto', precio: 16e6, gastoSemanal: 14000, valorDeReventa: 0.75,
  viajes: 0.5, // multiplica lo que cuestan los viajes: de jugador, al club y a las clases; de entrenador, a competencias y a ver chicos
  cansancioDelViaje: 0.5, // de jugador, lo que lo cansa ir hasta el club
  estresDeLosTorneos: 0.5, // de entrenador, lo que lo estresan las competencias
};

export const TEXTOS_DE_LOS_BIENES = {
  alquiler: 'El alquiler está incluido en la vida diaria', departamento: 'Dejás de alquilar y llegás más tranquilo a la semana', casa: 'Dejás de alquilar y es donde mejor descansás',
  auto: { jugador: 'Ir a entrenar te sale la mitad y te cansa menos', entrenador: 'Los viajes te salen la mitad y las competencias te cansan menos' },
};

/** De dónde sale lo que se ahorra por semana con cada cosa. */
export const TEXTOS_DEL_AHORRO = {
  vivienda: 'El alquiler que dejás de pagar', viviendoAfuera: 'Viviendo en Europa no pagás alquiler acá',
  auto: 'La mitad de lo que gastás en viajes, según este año', conAuto: 'Lo que te ahorró en viajes la semana pasada', sinViajes: 'Este año no gastaste en viajes', conAutoSinViajes: 'La semana pasada no te ahorró viajes',
};
