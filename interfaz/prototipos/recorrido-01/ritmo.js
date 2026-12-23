// El tiempo del recorrido: esperas que se pueden adelantar con un toque, saltear enteras o acortar siempre.

const RAPIDO = 0.35;

export function crearRitmo() {
  let cortar = null; let salteado = false; let rapido = false;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  return {
    empezar() { salteado = quieto.matches; },
    /** Si ya no hay que animar: todo aparece como termina. */
    get instantaneo() { return salteado; },
    get rapido() { return rapido; },
    set rapido(si) { rapido = si; },
    /** Cuánto dura algo con el ritmo de hoy, en milisegundos. */
    dura: (ms) => (salteado ? 0 : ms * (rapido ? RAPIDO : 1)),
    esperar(ms) {
      const cuanto = this.dura(ms);
      if (!cuanto) return Promise.resolve();
      return new Promise((listo) => { const reloj = setTimeout(listo, cuanto); cortar = () => { clearTimeout(reloj); listo(); }; });
    },
    adelantar() { cortar?.(); },
    saltear() { salteado = true; cortar?.(); },
  };
}
