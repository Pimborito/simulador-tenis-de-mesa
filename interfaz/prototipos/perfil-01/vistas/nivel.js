// El nivel general: la medalla dorada con el número grande. Va en el carnet y al lado del jugador.

const VUELTA = 2 * Math.PI * 45.5;
const rayos = Array.from({ length: 36 }, (_, i) => `<path d="M60 1.5l2.6 6h-5.2z" transform="rotate(${i * 10} 60 60)"/>`).join('');

/** El aro se llena de 0 a 100. */
export const nivelGeneral = (nivel) => `<div class="nivel-general" role="img" aria-label="Nivel general: ${nivel}"><svg viewBox="0 0 120 120" aria-hidden="true">
  <defs><linearGradient id="oro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0b8"/><stop offset=".35" stop-color="#f4bd45"/><stop offset=".62" stop-color="#b8741c"/><stop offset="1" stop-color="#ffd978"/></linearGradient><radialGradient id="fondo-del-nivel" cx=".4" cy=".3" r=".85"><stop offset="0" stop-color="#a8204f"/><stop offset="1" stop-color="#4c0a20"/></radialGradient></defs>
  <g fill="url(#oro)">${rayos}<circle cx="60" cy="60" r="54"/></g><circle cx="60" cy="60" r="49.5" fill="#3a0818"/>
  <circle class="lleno" cx="60" cy="60" r="45.5" stroke-dasharray="${(VUELTA * Math.min(100, nivel)) / 100} ${VUELTA}" transform="rotate(-90 60 60)"/><circle cx="60" cy="60" r="41" fill="url(#fondo-del-nivel)" stroke="url(#oro)" stroke-width="1.6"/></svg><b>${nivel}</b><span>Nivel general</span></div>`;
