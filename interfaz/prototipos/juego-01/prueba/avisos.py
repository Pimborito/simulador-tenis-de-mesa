"""Que se pueda leer y contestar todo evento de vida del jugador, también los que cuestan o dan plata: dibuja cada uno con sus opciones.
Con un servidor en la raíz del repo (python3 -m http.server 8766): python3 avisos.py. Sale con error si alguno no se dibuja o no dice su monto."""
import sys
from playwright.sync_api import sync_playwright

RAIZ = 'http://localhost:8766/'
DIBUJAR = '''async (raiz) => {
  const [{ avisoDelMotor }, { EVENTOS }] = await Promise.all([import(raiz + 'interfaz/prototipos/comun/avisos/avisos.js'), import(raiz + 'data/eventosDeVida.js')]); const mal = []; let conMonto = 0;
  for (const { id, titulo, texto, etapas, opciones } of EVENTOS.lista.filter((e) => (e.etapas ?? ['jugador']).includes('jugador'))) {
    const freno = { id: 'x', tipo: 'eventoDeVida', titulo, texto, datos: {}, opciones: opciones.map((o) => ({ clave: o.id, texto: o.texto, costo: -(o.efectos?.plata ?? 0) })), porDefecto: (opciones.find((o) => o.porDefecto) ?? opciones[0]).id };
    try {
      const papel = document.createElement('div'); papel.innerHTML = avisoDelMotor(freno, { escudo: '' }); const montos = freno.opciones.filter((o) => o.costo).length; conMonto += montos > 0;
      if (papel.querySelectorAll('[data-a^="contestar:"]').length !== opciones.length) mal.push(`${id}: faltan opciones`); if (papel.querySelectorAll('.aviso-opciones small').length !== montos) mal.push(`${id}: falta un monto`);
    } catch (error) { mal.push(`${id}: ${error.message}`); }
  }
  return { eventos: EVENTOS.lista.length, conMonto, mal };
}'''
with sync_playwright() as p:
    g = p.chromium.launch(executable_path='/usr/bin/google-chrome').new_page(); g.goto(f'{RAIZ}interfaz/prototipos/juego-01/LEEME.md'); r = g.evaluate(DIBUJAR, RAIZ)
print(f"{r['eventos']} eventos, {r['conMonto']} del jugador con montos"); print('\n'.join(r['mal'])); print(f"{len(r['mal'])} fallas"); sys.exit(bool(r['mal']))
