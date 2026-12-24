// Vida de los clubes del mundo (v0.30): los clubes privados pierden socios y cierran, y nacen academias nuevas. Todo se
// resuelve al cerrar el año (engine/vidaDeClubes.js). Los institucionales (CLUBES_INSTITUCIONALES) nunca cierran, pero también suman mesas. Los
// valores se ajustan acá sin tocar la lógica.

export const VIDA_DE_CLUBES = {
  tope: 30, // clubes activos (sin contar los cerrados); el mundo no abre más y, si el usuario funda, cierra el más débil
  privadosObjetivo: 11, // cuántos clubes privados tiende a haber
  // Probabilidad anual de cerrar de un club privado que no es del usuario ni donde trabaja o juega.
  cierre: {
    base: 0.02,
    chico: { mesasHasta: 3, suma: 0.05 },
    nivelBajo: { debajoDe: 42, suma: 0.04 },
    vacio: { socioPorMesaDebajoDe: 0.5, suma: 0.06 }, // menos de la mitad de los socios que le caben
    maximo: 0.3,
    aniosMinimos: 2, // un club recién nacido no cierra antes
  },
  // Probabilidad anual de que abra una academia: crece cuanto más faltan clubes privados para el objetivo.
  nacimiento: { base: 0.35, porClubDeMenos: 0.2, maximo: 0.7 },
  nuevo: {
    mesas: [2, 3],
    nivel: [24, 40],
    alumnosQueSeLleva: [5, 10], // del club más cercano, de 12 años para arriba
    edadMinimaDeLosQueSeLleva: 12,
    copa: 'ocasional',
  },
  // El tamaño de un club sigue a sus socios: por año sube una mesa si está lleno (6 por mesa) y baja una si le faltan. Los institucionales no bajan de las del catálogo.
  mesas: { sube: { maximo: 12, maximoInstitucional: 14 }, baja: { sociosPorMesaAbajo: 4, minimo: 2 } },
  purgaEnAnios: 5, // un club cerrado se borra del mundo pasados estos años
};
