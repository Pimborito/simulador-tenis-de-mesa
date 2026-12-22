"""Prueba de Punto 01 en Chrome. Con un servidor en la raíz del repo (python3 -m http.server 8766): python3 prueba.py [carpeta para capturas]

En 6 tamaños: sin errores de consola, sin textos cortados ni fuera de la pantalla y las zonas separadas y tocables sobre la mesa.
Una vez: los 9 finales, con la paleta tocando la pelota en cada golpe, la pelota pasando la red y el ganador del guion.
El reloj se mueve a mano (?prueba), así no depende de lo rápida que sea la máquina."""
import sys
from playwright.sync_api import sync_playwright

URL = 'http://localhost:8766/interfaz/prototipos/punto-01/?prueba'
TAMANOS = [(320, 640), (390, 844), (393, 873), (844, 390), (1280, 720), (1920, 1080)]
capturas = sys.argv[1] if len(sys.argv) > 1 else None
fallas = []

RELOJ = '''() => { const p = window.prueba, dibujar = p.escena.dibujar; let r = 0; p.escena.dibujar = () => {};
  p.pasar = (n) => { for (let i = 0; i < n; i++) p.cuadro(r += 16); };
  p.hasta = (vista) => { let n = 0; while (p.juego.vista !== vista && n++ < 3000) p.cuadro(r += 16); return p.juego.vista === vista; };
  p.dibujar = dibujar; }'''

TEXTOS = '''() => [...document.querySelectorAll('#panel *, #letreros *, #marcador, #ajustes summary')].filter((e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed').flatMap((e) => {
  const c = e.getBoundingClientRect(), x = []; const quien = e.tagName + ' ' + e.textContent.trim().slice(0, 30);
  if (c.left < -1 || c.right > innerWidth + 1 || c.top < -1 || c.bottom > innerHeight + 1) x.push('fuera de la pantalla: ' + quien);
  if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline' && !e.closest('#letreros')) x.push('texto cortado: ' + quien);
  return x; })'''

ZONAS = '''() => { const b = [...document.querySelectorAll('#letreros button')].map((e) => e.getBoundingClientRect()), p = document.querySelector('#panel').getBoundingClientRect(), x = [];
  if (b.length !== 3) x.push('zonas: ' + b.length);
  b.forEach((c, i) => { if (i && c.left < b[i - 1].right - 12) x.push('zonas encimadas'); if (c.bottom > p.top) x.push('el panel tapa una zona');
    const e = document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2); if (!e?.closest('#letreros')) x.push('una zona no se puede tocar'); });
  return x; }'''

CONTACTOS = '''() => { const p = window.prueba, j = p.jugada, x = [];
  for (const m of j.momentos) { const { x: a, y } = j.pies(m.quien, m.t), q = p.escena.jugadores[m.quien];
    q.poner(j.accion(m.quien, m.t), q.grupo.position.clone().set(a, y, 0), 0);
    const b = j.pelota(m.t), d = q.centroDeLaPaleta().distanceTo({ x: b.x, y: b.y, z: b.z });
    if (d > 0.11) x.push(`${m.quien} ${m.gesto} a ${d.toFixed(2)} de la pelota`); }
  for (const t of j.tramos) if (t.desde.y * t.hasta.y < 0 && Math.abs(t.desde.y) > .08) { const z = j.pelota(t.inicio + t.dura * t.desde.y / (t.desde.y - t.hasta.y)).z; if (z < 1.41) x.push('atraviesa la red: ' + z.toFixed(2)); }
  return x; }'''

with sync_playwright() as p:
    navegador = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for ancho, alto in TAMANOS:
        g = navegador.new_page(viewport={'width': ancho, 'height': alto})
        aqui = f'{ancho}x{alto}'
        g.on('console', lambda m: fallas.append(f'{aqui} consola: {m.text[:300]}') if m.type == 'error' and 'favicon' not in m.location.get('url', '') else None)
        g.on('pageerror', lambda e: fallas.append(f'{aqui} error: {e}'))
        g.goto(URL)
        g.wait_for_function('Boolean(window.prueba)', timeout=90000)
        g.evaluate(RELOJ)

        def revisar(paso, *mas):
            for codigo in (TEXTOS, *mas):
                fallas.extend(f'{aqui} {paso}: {x}' for x in g.evaluate(codigo))
            if capturas:
                g.evaluate('() => window.prueba.dibujar()')
                g.screenshot(path=f'{capturas}/{aqui}-{paso}.png', timeout=90000)

        g.evaluate('() => window.prueba.pasar(30)')
        revisar('inicio')
        elecciones = [(a, b) for a in ('top', 'plano', 'bloqueo') for b in ('izquierda', 'centro', 'derecha')] if ancho == 1280 else [('plano', 'izquierda')]
        for golpe, zona in elecciones:
            g.click('[data-hace=seguir]')
            if not g.evaluate('() => window.prueba.hasta("decidir")'): fallas.append(f'{aqui} no frenó para decidir')
            g.evaluate('() => window.prueba.pasar(90)')
            if (golpe, zona) == elecciones[0]: revisar('decidir')
            g.click(f'[data-hace=golpe][data-id={golpe}]')
            g.evaluate('() => window.prueba.pasar(1500)')  # pensar 24 segundos no hace avanzar el punto
            if g.evaluate('() => window.prueba.juego.vista') != 'decidir': fallas.append(f'{aqui} no esperó la elección')
            if (golpe, zona) == elecciones[0]: revisar('zonas', ZONAS)
            g.click(f'#letreros [data-id={zona}]')
            fallas.extend(f'{golpe} {zona}: {x}' for x in g.evaluate(CONTACTOS))
            if not g.evaluate('() => window.prueba.hasta("final")'): fallas.append(f'{golpe} {zona}: no terminó')
            print(aqui, golpe, zona, '->', g.inner_text('#panel h1'), '|', g.inner_text('#panel p'), '| dura', round(g.evaluate('() => window.prueba.jugada.dura'), 1))
            if (golpe, zona) == elecciones[0]: revisar('final')
        g.click('[data-hace=repetir]')
        g.evaluate('() => window.prueba.pasar(70)')
        revisar('repeticion')
        if not g.evaluate('() => window.prueba.hasta("final")'): fallas.append(f'{aqui} la repetición no terminó')
        g.click('#ajustes summary'); revisar('ajustes'); g.close()
    navegador.close()

print('\n'.join(fallas))
print(f'{len(fallas)} errores')
sys.exit(bool(fallas))
