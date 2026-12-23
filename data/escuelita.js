// La escuelita de barrio del entrenador (v0.102.0; la usa engine/entrenador/escuelita.js): clases gratis para chicos en una zona que elige él. La paga siempre de
// su bolsillo. Los precios van en pesos de 2026 y son supuestos. La chance de que aparezca un chico con talento se calibra para que sea un acontecimiento: con la
// escuelita llena todos los días, uno cada 2 años más o menos.

export const ESCUELITA = {
  prestigioMinimo: 12, // el de la Selección Sub 19; la Mayor pide 20
  apertura: 2500000, // mesas usadas, paletas y pelotas
  /** Para abrirla hay que tener guardadas, además, estas semanas de lo que cuesta. */
  semanasParaAbrir: 8,
  /** Cuántos días por semana da clases: cuántos chicos entran y cuánto cuesta (la profe, la merienda, el salón y el material). */
  dias: {
    1: { lugares: 12, costoSemanal: 70000 },
    2: { lugares: 24, costoSemanal: 125000 },
    3: { lugares: 36, costoSemanal: 170000 },
  },
  chicos: {
    alAbrir: 5,
    llegan: 0.03, // la parte de los lugares libres que se llena por semana
    seVan: 0.12, // la parte que se va cada semana sin clases, o de los que sobran si da menos días
    cierraCon: 3, // con menos chicos que esto después de semanas sin clases, cierra
  },
  /** El nombre que se hace en el barrio (0 a 100): cada semana se acerca al que le dan los chicos que tiene (con todos los lugares del máximo, 100). */
  renombre: { acercamiento: 0.012 },
  /** Lo que ese nombre hace por el dueño cerca de la escuelita: a los `escalaKm` kilómetros vale la mitad. */
  cerca: { escalaKm: 12, reclutar: 0.25, socios: 0.5 }, // con 100: lo que suma a la chance de que un chico acepte venir, y a lo atractivo que es su club propio (exponente)
  reputacionLocalPorAnio: 2, // con 100, en la reputación local de su vida (cuenta en el legado y en el heredero)
  talento: {
    chancePorChico: 0.0004, // por semana
    semanasEntreUnoYOtro: 26,
    edades: [8, 11],
    techoMedio: { media: 70, desvio: 5, minimo: 62, maximo: 84 }, // un chico común del mundo: 62 de media
    observaciones: 5, // lo vieron muchas veces: el informe ya viene afinado
    semanasDeEspera: 8, // cuánto se puede tardar en sumarlo
    kmMaximos: 35, // más lejos del club del entrenador no puede ir a entrenar
  },
};

/** El nombre que elige el usuario: letras, números y los signos comunes. */
export const NOMBRE_DE_ESCUELITA = { minimo: 3, maximo: 40, permitido: /^[\p{L}\p{N} .,'’"°ª-]+$/u };
