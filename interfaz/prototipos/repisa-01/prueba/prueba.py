"""Prueba de Repisa 01 en Chrome. Con un servidor en la raíz del repo (python3 -m http.server 8766): python3 prueba.py [carpeta para capturas]

En 12 tamaños y con todos los casos: que cada cosa de la repisa entre en la pantalla, mida lo de un dedo y no se pise con otra; que saque su papel, y que el papel se vea entero.
Una vez: que se pueda sumar un lugar, pagar el arreglo y darles la semana, y que cada atajo lleve a su lugar."""
import sys
from playwright.sync_api import sync_playwright

URL = 'http://localhost:8766/interfaz/prototipos/repisa-01/'
TAMANOS = [(320, 640), (360, 740), (393, 735), (393, 873), (412, 915), (768, 1024), (844, 390), (1280, 800), (1366, 650), (1366, 768), (1920, 1080), (2560, 1080)]
CASOS = {'novios': 'jugador', 'camino': 'jugador', 'tres': 'jugador', 'nadie': 'jugador', 'entrenador': 'entrenador', 'entrenadorCamino': 'entrenador'}
capturas = sys.argv[1] if len(sys.argv) > 1 else None
fallas = []

REPISA = '''() => { const x = [], caja = (e) => e.getBoundingClientRect(), quien = (e) => e.getAttribute('aria-label') || e.className;
  const pisa = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
  const cosas = [...document.querySelectorAll('#escena .apoyado')], fijos = [...document.querySelectorAll('body > header h1, body > header p, .menu-boton, .volver')].filter((e) => caja(e).width);
  for (const [i, e] of cosas.entries()) { const c = caja(e);
    if (c.left < -1 || c.top < -1 || c.right > innerWidth + 1 || c.bottom > innerHeight + 1) x.push('se sale de la pantalla: ' + quien(e));
    if (innerHeight > 500 && Math.min(c.width, c.height) < 40) x.push('boton chico (' + Math.round(c.width) + ' x ' + Math.round(c.height) + '): ' + quien(e));
    for (const o of [...cosas.slice(i + 1), ...fijos]) if (pisa(c, caja(o))) x.push('se pisan: ' + quien(e) + ' y ' + quien(o)); }
  if ([...document.images].some((i) => i.complete && !i.naturalWidth)) x.push('falta una imagen');
  return x; }'''

PAPEL = '''() => { const x = [], caja = (e) => e.getBoundingClientRect(), quien = (e) => e.tagName + '.' + (e.className.baseVal ?? e.className) + ' "' + e.textContent.trim().slice(0, 28) + '"';
  const papel = document.querySelector('#de-cerca .papel'), b = caja(papel);
  if (b.left < -1 || b.right > innerWidth + 1) x.push('el papel se sale a los costados');
  if (papel.scrollWidth > papel.clientWidth + 1) x.push('el papel se corre de costado');
  for (const e of papel.querySelectorAll('*')) { const c = caja(e); if (!c.width || e.closest('svg')) continue;
    if (c.left < b.left - 1 || c.right > b.right + 1) x.push('se sale del papel: ' + quien(e));
    if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline') x.push('texto cortado: ' + quien(e));
    if (e.matches('button') && (c.height < 41 || c.width < 41)) x.push('boton chico: ' + quien(e)); }
  return [...new Set(x)]; }'''

with sync_playwright() as p:
    navegador = p.chromium.launch(executable_path='/usr/bin/google-chrome')

    def abrir(ancho, alto, caso):
        g = navegador.new_page(viewport={'width': ancho, 'height': alto}); aqui = f'{caso} {ancho}x{alto}'
        g.on('console', lambda m: fallas.append(f'{aqui} consola: {m.text[:200]}') if m.type == 'error' else None)
        g.on('pageerror', lambda e: fallas.append(f'{aqui} error: {e}'))
        g.goto(f'{URL}?caso={caso}&etapa={CASOS[caso]}'); g.wait_for_selector('#escena .la-repisa', timeout=120000); g.wait_for_timeout(600); g.add_style_tag(content='.botones-prueba { display: none !important; }')
        return g

    def quieta(g): g.wait_for_function('!document.body.classList.contains("ocupado")', timeout=60000); g.wait_for_timeout(700)

    def sacar(g, cosa): g.locator(f'#escena [data-a="{cosa}"]').click(); g.wait_for_selector('#de-cerca .papel'); g.wait_for_timeout(700)

    def guardar(g, volver): g.locator('#de-cerca .volver').click(); g.wait_for_timeout(700)

    for caso in CASOS:
        for ancho, alto in TAMANOS:
            g = abrir(ancho, alto, caso); aqui = f'{caso} {ancho}x{alto}'
            fallas.extend(f'{aqui}: {x}' for x in g.evaluate(REPISA))
            if capturas: g.screenshot(path=f'{capturas}/repisa-{caso}-{ancho}x{alto}.png')
            cosas = g.evaluate("[...document.querySelectorAll('#escena .apoyado')].map((e) => e.dataset.a)")
            if caso != 'nadie' and not cosas: fallas.append(f'{aqui}: no hay nada en la repisa')
            for cosa in cosas:
                sacar(g, cosa); fallas.extend(f'{aqui} {cosa}: {x}' for x in g.evaluate(PAPEL))
                if capturas and (ancho, alto) in ((393, 873), (1366, 768)): g.screenshot(path=f'{capturas}/repisa-{caso}-{ancho}x{alto}-{cosa.replace(":", "-")}.png')
                guardar(g, cosa)
            print('visto', aqui); g.close()

    def probar(caso, cosa, boton, que, bien):
        g = abrir(393, 873, caso); sacar(g, cosa); antes = g.inner_text('#de-cerca'); g.locator(f'#de-cerca [data-a="{boton}"]').click(); quieta(g)
        ok = bien(g, antes); print('bien ' if ok else 'MAL  ', que)
        if not ok: fallas.append(f'{caso}: {que}')
        g.close()

    nota = lambda g: g.locator('.nota-prueba').text_content() or ''
    papel = lambda g: g.inner_text('#de-cerca') if g.locator('#de-cerca .papel').count() else ''
    probar('tres', 'abrir:casa', 'sumar', 'sumar un lugar cambia el papel de la casa', lambda g, antes: papel(g) != antes)
    probar('tres', 'abrir:casa', 'arreglar', 'pagar el arreglo lo saca del papel', lambda g, antes: 'Arreglo pendiente' not in papel(g))
    probar('tres', 'abrir:casa', 'ahorros', 'la casa lleva a Mis ahorros', lambda g, antes: 'lata' in nota(g))
    probar('novios', 'abrir:pareja', 'cuaderno', 'la pareja lleva a mi semana', lambda g, antes: 'cuaderno' in nota(g))
    probar('entrenador', 'abrir:pareja', 'familia:si', 'darles tiempo queda anotado', lambda g, antes: 'Les vas a dar tiempo' in papel(g))
    navegador.close()

print('\n'.join(dict.fromkeys(fallas))); print(f'{len(set(fallas))} fallas'); sys.exit(bool(fallas))
