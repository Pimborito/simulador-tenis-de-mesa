"""Prueba de Celular 01 en Chrome. Con un servidor en la raíz del repo (python3 -m http.server 8766): python3 prueba.py [carpeta para capturas]

En 8 tamaños, el inicio y cada app: sin errores de consola, sin textos cortados, que se salgan o muy chicos, y sin botones chicos.
Una vez: los 6 casos, y que contratar, despedir, romper un contrato y anotarse a un curso queden en la API."""
import sys
from playwright.sync_api import sync_playwright

URL = 'http://localhost:8766/interfaz/prototipos/celular-01/'
TAMANOS = [(320, 640), (360, 640), (393, 735), (393, 873), (844, 390), (1280, 720), (1366, 768), (1920, 1080)]
capturas = sys.argv[1] if len(sys.argv) > 1 else None
fallas = []

REVISAR = '''() => { const x = [], quien = (e) => e.tagName + '.' + e.className + ' "' + e.textContent.trim().slice(0, 28) + '"'; const vidrio = document.querySelector('.vidrio').getBoundingClientRect();
  const pie = document.querySelector('footer button').getBoundingClientRect(), aparato = document.querySelector('.celular').getBoundingClientRect(); for (const e of document.querySelectorAll('.celular button')) { const c = e.getBoundingClientRect(); if (c.width && c.top < Math.min(pie.bottom, aparato.bottom) && c.bottom > pie.top + 4 && c.left < pie.right && !e.closest('.contenido')) x.push('la puerta tapa un botón: ' + e.textContent.trim().slice(0, 20)); } if (aparato.top < -1) x.push('el celular se sale por arriba');
  for (const e of document.querySelectorAll('.vidrio *')) { const c = e.getBoundingClientRect(), s = getComputedStyle(e); if (!c.width || e.closest('svg, .fondo')) continue; const texto = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (texto && (c.left < vidrio.left - 1 || c.right > vidrio.right + 1)) x.push('se sale: ' + quien(e)); if (texto && parseFloat(s.fontSize) < 12) x.push('letra de ' + s.fontSize + ': ' + quien(e));
    if (texto && !['inline', 'inline-block'].includes(s.display) && !e.matches('.app') && e.scrollWidth > e.clientWidth + 2) x.push('texto cortado: ' + quien(e)); if (e.matches('button') && (c.height < 41 || c.width < 41)) x.push('boton chico: ' + quien(e)); }
  const lista = document.querySelector('.contenido'); if (document.querySelector('.en-inicio') && lista.scrollHeight > lista.clientHeight + 2) x.push('el inicio no entra entero');
  if ([...document.images].some((i) => i.complete && !i.naturalWidth)) x.push('falta una imagen'); return [...new Set(x)]; }'''

with sync_playwright() as p:
    navegador = p.chromium.launch(executable_path='/usr/bin/google-chrome')

    def abrir(ancho, alto, caso):
        g = navegador.new_page(viewport={'width': ancho, 'height': alto})
        g.on('console', lambda m: fallas.append(f'{ancho}x{alto} consola: {m.text[:200]}') if m.type == 'error' else None); g.on('pageerror', lambda e: fallas.append(f'{ancho}x{alto} error: {e}'))
        g.goto(f'{URL}?caso={caso}'); g.wait_for_selector('.boton-prueba', timeout=60000); g.wait_for_timeout(300); return g

    def tocar(g, que):
        g.locator(que).first.dispatch_event('click'); g.wait_for_function('!document.body.classList.contains("ocupado")', timeout=60000)

    def recorrer(g, aqui):
        def mirar(paso):
            g.wait_for_timeout(120); fallas.extend(f'{aqui} {paso}: {x}'.replace('\n', ' ') for x in g.evaluate(REVISAR))
            if capturas: g.screenshot(path=f'{capturas}/{aqui}-{paso}.png')
        mirar('inicio')
        for app in ('redes', 'marcas', 'cursos', 'seleccion'):
            if app == 'redes' and g.locator('.bloqueada').count(): continue
            tocar(g, f'[data-a="abrir:{app}"]'); mirar(app)
            if app == 'marcas' and g.locator('[data-a^="marca:"]').count(): tocar(g, '[data-a^="marca:"]'); mirar('una marca'); tocar(g, '[data-a=atras]')
            tocar(g, '[data-a=atras]')

    for ancho, alto in TAMANOS: g = abrir(ancho, alto, 'fama'); recorrer(g, f'{ancho}x{alto}'); g.close()
    for caso in ('apuro', 'global', 'nueva', 'chico', 'comun', 'curso'): g = abrir(393, 735, caso); recorrer(g, caso); g.close()

    def esperar(que, bien):
        print('bien ' if bien else 'MAL  ', que)
        if not bien: fallas.append(que)

    g = abrir(393, 735, 'fama'); tocar(g, '[data-a="abrir:redes"]'); tocar(g, '[data-a="confirmar:despedir"]'); esperar('despedir pide confirmar', g.locator('[data-a=despedir]').count() == 1)
    tocar(g, '[data-a=despedir]'); esperar('despide', g.locator('[data-a=contratar]').count() == 1); tocar(g, '[data-a=contratar]'); esperar('contrata', g.locator('[data-a="confirmar:despedir"]').count() == 1)
    tocar(g, '[data-a=atras]'); tocar(g, '[data-a="abrir:marcas"]'); tocar(g, '[data-a="marca:c3"]')
    tocar(g, '[data-a="confirmar:romper"]'); tocar(g, '[data-a="romper:c3"]'); esperar('rompe el contrato y vuelve a la lista', g.locator('.chat').count() == 2)
    g.close()
    g = abrir(393, 735, 'fama'); tocar(g, '[data-a="abrir:redes"]'); esperar('muestra cuánto subieron los seguidores y la curva', g.locator('.seguidores .sube').count() == 2 and g.locator('.seguidores svg').count() == 1); g.close()
    g = abrir(393, 735, 'apuro'); esperar('avisa en el inicio que una marca no llega', 'Última semana' in g.inner_text('.vidrio')); tocar(g, '[data-a="abrir:marcas"]'); tocar(g, '[data-a="marca:c1"]'); esperar('la marca avisa y deja publicar', g.locator('.globo.apurado').count() == 1 and g.locator('[data-a=publicar]').count() == 1); g.close()
    g = abrir(393, 735, 'global'); tocar(g, '[data-a="abrir:marcas"]'); esperar('la oferta de la marca global dice cuál dejaría', 'Si aceptás, dejás a Casa de Deportes Ríos' in g.inner_text('.contenido')); g.close()
    g = abrir(393, 735, 'chico'); tocar(g, '[data-a="abrir:redes"]'); esperar('antes de los 13 no abre las redes y dice por qué', g.locator('.en-inicio').count() == 1 and '13' in g.inner_text('#aviso'))
    tocar(g, '[data-a="abrir:marcas"]'); esperar('ni ofrece publicar', g.locator('[data-a=publicar]').count() == 0); g.close()
    g = abrir(393, 735, 'curso'); esperar('avisa que hay curso', g.locator('.cuantos').inner_text() == '1'); tocar(g, '[data-a="abrir:cursos"]'); tocar(g, '[data-a="curso:si"]'); esperar('se anota', g.locator('[data-a="curso:no"]').count() == 1)
    tocar(g, '[data-a=atras]'); esperar('anotado, ya no avisa', g.locator('.cuantos').count() == 0); tocar(g, '[data-a="abrir:cursos"]'); tocar(g, '[data-a="curso:no"]'); esperar('se borra', g.locator('[data-a="curso:si"]').count() == 1); g.close()
    navegador.close()

print('\n'.join(fallas)); print(f'{len(fallas)} errores'); sys.exit(bool(fallas))
