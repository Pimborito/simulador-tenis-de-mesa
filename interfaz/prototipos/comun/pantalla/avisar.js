/** Muestra un aviso corto en el `#aviso` de la pantalla. */
export function avisar(texto, { bien = false, segundos = 4 } = {}) {
  const a = document.querySelector('#aviso'); a.textContent = texto; a.className = bien ? '' : 'error'; clearTimeout(a.reloj); a.reloj = setTimeout(() => { a.textContent = ''; }, segundos * 1000);
}
