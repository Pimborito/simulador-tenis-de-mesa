// El tiempo del avance: esperas que se adelantan con un toque, se saltean enteras o se frenan mientras se mira una foto.

export function crearRitmo() {
  let cortar = null; let salteado = false; let pausa = null;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  return {
    empezar() { salteado = false; },
    /** Todo aparece como termina. */
    get salteado() { return salteado; },
    /** Si las cosas se mueven; quien pidió menos movimiento ve la semana igual, pero sin vuelos. */
    get seMueve() { return !salteado && !quieto.matches; },
    async esperar(ms) {
      if (salteado) return;
      await new Promise((listo) => { const reloj = setTimeout(listo, ms); cortar = () => { clearTimeout(reloj); listo(); }; });
      await pausa?.promesa;
    },
    adelantar() { if (!pausa) cortar?.(); },
    saltear() { salteado = true; cortar?.(); },
    pausar() { if (!pausa) { pausa = {}; pausa.promesa = new Promise((soltar) => { pausa.soltar = soltar; }); } },
    seguir() { pausa?.soltar(); pausa = null; },
  };
}
