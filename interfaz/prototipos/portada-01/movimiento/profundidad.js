// La escena se inclina apenas: en PC sigue al mouse; en el celular se mueve sola, muy despacio (en movimiento.css).
export function profundidad(escena, senal) {
  if (!matchMedia('(hover: hover)').matches) { escena.classList.add('sola'); return; }
  const inclinar = (x, y) => { escena.style.setProperty('--ix', x.toFixed(3)); escena.style.setProperty('--iy', y.toFixed(3)); };
  addEventListener('pointermove', (e) => inclinar(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1), { signal: senal }); document.documentElement.addEventListener('pointerleave', () => inclinar(0, 0), { signal: senal });
}
