"""Lo que no puede pasar en ninguna pestaña del perfil, de jugador o de entrenador (ni en `tipo-01/`): textos cortados, cosas encimadas, botones chicos o imágenes que faltan."""

REVISAR = '''() => { const x = [], caja = (e) => e.getBoundingClientRect(), quien = (e) => e.tagName + '.' + (e.className.baseVal ?? e.className) + ' "' + e.textContent.trim().slice(0, 28) + '"';
  const pie = innerHeight - caja(document.querySelector('body > footer')).height;
  for (const e of document.querySelectorAll('.papel, .papel *, .pestanas button, .carnet *, .suya, .suya .cartel, .nivel-general, .duele b, footer *, body > header *')) { const c = caja(e); if (!c.width || e.closest('svg') || e.matches('.boton-prueba, .semana-prueba')) continue;
    if (c.left < -1 || c.right > innerWidth + 1) x.push('se sale a los costados: ' + quien(e));
    if (!e.matches('.papel, .foto, .suya, .barbas i') && !e.querySelector('.circulo') && e.scrollWidth > e.clientWidth + 2 && !['inline', 'inline-block'].includes(getComputedStyle(e).display)) x.push('texto cortado: ' + quien(e));
    const dedo = e.matches('.se-toca') ? caja(e.closest('li')) : c; /* ahí se toca el renglón entero */
    if (e.matches('button') && (dedo.height < 41 || dedo.width < 41)) x.push('boton chico (' + Math.round(c.width) + ' x ' + Math.round(c.height) + '): ' + quien(e)); }
  const pisa = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
  const sueltos = [...document.querySelectorAll('.suya .cartel, .duele b, .nivel-general, .pestanas button, body > header h1, body > header p, body > footer button:not(.boton-prueba, .semana-prueba)')].filter((e) => caja(e).width);
  for (let i = 0; i < sueltos.length; i++) for (let j = i + 1; j < sueltos.length; j++) if (pisa(caja(sueltos[i]), caja(sueltos[j]))) x.push('se pisan: ' + quien(sueltos[i]) + ' y ' + quien(sueltos[j]));
  const medalla = document.querySelector('.carnet .nivel-general'); if (medalla) for (const e of document.querySelectorAll('.datos-de-quien > *, .carnet footer span')) { const r = document.createRange(); r.selectNodeContents(e); if ([...r.getClientRects()].some((c) => { const m = caja(medalla), x0 = m.left + m.width / 2, y0 = m.top + m.height / 2; return Math.hypot(Math.max(c.left - x0, 0, x0 - c.right), Math.max(c.top - y0, 0, y0 - c.bottom)) < m.width / 2; })) x.push('la medalla tapa: ' + quien(e)); }
  const objeto = document.querySelector('.objeto'); const o = objeto && caja(objeto); if (o) { if (pisa(o, caja(document.querySelector('.ficha')))) x.push('el jugador pisa la ficha'); if (!document.querySelector('#de-cerca').scrollTop && (o.top < -1 || o.bottom > pie + 1)) x.push('el jugador se sale de la ventana'); }
  if ([...document.images].some((i) => i.complete && !i.naturalWidth)) x.push('falta una imagen');
  return [...new Set(x)]; }'''
