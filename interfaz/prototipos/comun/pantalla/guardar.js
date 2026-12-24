/**
 * Guarda la vida sin hacer esperar a la pantalla: si ya se está guardando, lo hace al terminar.
 * @param {{ guardar: (lugar: number) => Promise<void> }} vidas @param {number} vida @param {(texto: string) => void} alFallar
 */
export function crearGuardador(vidas, vida, alFallar) {
  let ultimo = Promise.resolve();
  return {
    pedir() { ultimo = ultimo.then(() => vidas.guardar(vida)).catch((error) => alFallar(`No se pudo guardar: ${error.message}`)); },
    /** Cuando quedó guardado todo lo pedido: hay que esperarlo antes de salir o de jugar la semana. */
    get listo() { return ultimo; },
  };
}
