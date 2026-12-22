"""Prueba de Torneos 01 en Chrome. Con un servidor en la raíz del repo (python3 -m http.server 8766): python3 prueba.py [carpeta para capturas]

En 7 tamaños, las cuatro secciones con su detalle y los resultados: sin errores de consola, sin textos cortados, fuera de su lugar ni botones chicos.
Una vez: los 6 casos y que lo que se elige quede igual en la API (inscribir, categorías, dobles, plan, pareja, de afuera, planilla completa)."""
import sys
from playwright.sync_api import sync_playwright

URL = 'http://localhost:8766/interfaz/prototipos/torneos-01/'
TAMANOS = [(320, 640), (390, 844), (393, 873), (844, 390), (1280, 720), (1366, 768), (1920, 1080)]
capturas = sys.argv[1] if len(sys.argv) > 1 else None
fallas = []

REVISAR = '''() => { const x = [], p = document.querySelector('#pantalla').getBoundingClientRect();
  for (const e of document.querySelectorAll('#pantalla *, footer *')) { const c = e.getBoundingClientRect(); if (!c.width || e.closest('svg') || e.matches('.cruz input') || e.closest('h1') || e.closest('.barral, .solapas') && !e.matches('.barral, .solapas')) continue;
    const quien = e.tagName + '.' + e.className + ' "' + e.textContent.trim().slice(0, 28) + '"', enPie = e.closest('footer');
    if (c.left < (enPie ? 0 : p.left) - 1 || c.right > (enPie ? innerWidth : p.right) + 1) x.push('se sale a los costados: ' + quien);
    if (!e.matches('.barral, .barral *, .solapas, .afiches, .afiche, .pasaje') && e.scrollWidth > e.clientWidth + 2 && !['inline', 'inline-block'].includes(getComputedStyle(e).display)) x.push('texto cortado: ' + quien);
    if (e.matches('button, select, .cruz') && c.height < 41) x.push('boton chico (' + Math.round(c.height) + '): ' + quien); }
  const f = document.querySelector('footer').getBoundingClientRect(); if (f.top < p.bottom - 1 || f.bottom > innerHeight) x.push('el pie pisa la pantalla o se sale');
  const l = document.querySelector('#laptop').getBoundingClientRect(); if (l.left > 0 || l.right < innerWidth || l.top > 0 || l.bottom < innerHeight) x.push('la foto no cubre la ventana');
  return [...new Set(x)]; }'''

with sync_playwright() as p:
    navegador = p.chromium.launch(executable_path='/usr/bin/google-chrome')

    def abrir(ancho, alto, caso='temporada'):
        g = navegador.new_page(viewport={'width': ancho, 'height': alto})
        g.on('console', lambda m: fallas.append(f'{ancho}x{alto} consola: {m.text[:200]}') if m.type == 'error' else None)
        g.on('pageerror', lambda e: fallas.append(f'{ancho}x{alto} error: {e}'))
        g.goto(f'{URL}?caso={caso}')
        g.wait_for_selector('#cargando', state='hidden', timeout=60000)
        g.wait_for_timeout(600)
        return g

    def tocar(g, que):
        g.click(que, timeout=5000)
        g.wait_for_function('!document.body.classList.contains("ocupado")')

    for ancho, alto in TAMANOS:
        g = abrir(ancho, alto)
        aqui = f'{ancho}x{alto}'

        def mirar(paso):
            g.wait_for_timeout(120)
            fallas.extend(f'{aqui} {paso}: {x}' for x in g.evaluate(REVISAR))
            if capturas: g.screenshot(path=f'{capturas}/{aqui}-{paso}.png')

        mirar('semana')
        tocar(g, '.afiche >> nth=1'); mirar('semana-detalle')
        tocar(g, '.cruz >> nth=1'); tocar(g, '[data-a=anotar]'); g.wait_for_timeout(500); mirar('semana-anotado')
        tocar(g, '[data-a=volver]'); mirar('semana-con-sello')
        tocar(g, '[data-a="pestana:afuera"]'); mirar('afuera')
        tocar(g, '.pasaje >> nth=2'); mirar('afuera-detalle')
        tocar(g, '[data-a="pestana:juego"]'); g.wait_for_timeout(400); mirar('juego')
        tocar(g, '[data-a="pestana:jugados"]'); mirar('jugados')
        tocar(g, '.barral button >> nth=3'); mirar('jugados-detalle')
        tocar(g, '[data-a=jugarSemana]'); g.wait_for_selector('.planilla .gano, .planilla .perdio', timeout=30000); mirar('resultados')
        while g.locator('[data-a=verTodo]').count():
            g.locator('[data-a=verTodo]').click(); g.wait_for_timeout(1900)
        mirar('resultados-fin')
        tocar(g, '[data-a=casos]'); g.wait_for_timeout(100)
        if capturas: g.screenshot(path=f'{capturas}/{aqui}-casos.png')
        g.close()

    def esperar(que, bien):
        print('bien ' if bien else 'MAL  ', que)
        if not bien: fallas.append(que)

    g = abrir(1280, 720, 'dobles')
    tocar(g, '.afiche')
    tocar(g, '.cruz:has-text("Todo Competidor")'); tocar(g, '[data-a=anotar]')
    tocar(g, '.cruz:has([name=dobles])'); tocar(g, '[data-a=anotar]')
    tocar(g, '[data-a="pestana:afuera"]'); tocar(g, '[data-a="pestana:semana"]'); tocar(g, '.afiche')
    esperar('queda anotado, con la categoría y el dobles', g.locator('.sello').count() == 1 and g.locator('[name=categoria]:checked').count() == 1 and g.locator('[name=dobles]').is_checked())
    tocar(g, '[data-a=borrar]'); esperar('se borra', g.locator('.sello').count() == 0)
    tocar(g, '[data-a=anotar]'); esperar('sin categoría no se anota y lo dice', 'categoría' in g.inner_text('#aviso') and g.locator('.sello').count() == 0)
    for i in range(4): tocar(g, f'.cruz >> nth={i}')
    tocar(g, '.cruz >> nth=4'); esperar('no deja pasarse del máximo', g.locator('[name=categoria]:checked').count() == 4)
    tocar(g, '[data-a="pestana:juego"]'); tocar(g, '[data-a="plan:seguro"]'); esperar('elige el plan', g.locator('[data-a="plan:seguro"]').get_attribute('aria-pressed') == 'true')
    tocar(g, '[data-a="plan:seguro"]'); esperar('lo saca', g.locator('.jugada[aria-pressed=true]').count() == 0)
    tocar(g, '[data-a=cortar]'); tocar(g, '.candidatos button >> nth=0'); esperar('invita a alguien y contesta', len(g.inner_text('#aviso')) > 5)
    g.close()

    g = abrir(1280, 720, 'afuera')
    tocar(g, '[data-a="pestana:afuera"]'); tocar(g, '.pasaje:has-text("Buenos Aires")'); tocar(g, '[data-a="afuera:si"]')
    esperar('se anota al de afuera', g.locator('.sello').count() == 1)
    tocar(g, '[data-a=jugarSemana]'); g.wait_for_timeout(800); print('      después de la semana:', g.inner_text('#pagina')[:160].replace('\n', ' | '))
    g.close()

    g = abrir(1280, 720, 'temporada')
    tocar(g, '.afiche.tmt >> nth=0'); tocar(g, '[data-a=anotar]'); tocar(g, '[data-a=volver]'); tocar(g, '.afiche.tmt >> nth=1')
    esperar('avisa que el TMT es uno por fin de semana', 'uno por fin de semana' in g.inner_text('.detalle'))
    tocar(g, '[data-a=volver]'); tocar(g, '.afiche.regional >> nth=1'); tocar(g, '.cruz >> nth=1'); tocar(g, '[data-a=anotar]'); esperar('se anota a la segunda sede del Regional', g.locator('.sello').count() == 1)
    tocar(g, '[data-a=volver]'); tocar(g, '.afiche.equipos'); tocar(g, '[data-a="pedirDobles:si"]'); tocar(g, '[data-a=volver]'); esperar('pide el dobles del equipo', 'pediste' in g.inner_text('.lista').lower())
    tocar(g, '[data-a=jugarSemana]')
    for _ in range(60): # entre un torneo y el otro hay una pausa sin el botón
        g.wait_for_timeout(1500)
        if not g.locator('[data-a=verTodo]').count():
            g.wait_for_timeout(1500)
            if not g.locator('[data-a=verTodo]').count(): break
    esperar('los resultados terminan solos', g.locator('.jugando').count() == 0 and g.locator('.planilla tr').count() > 0)
    tocar(g, '[data-a=volver]')
    antes = g.locator('.hoja').count(); tocar(g, '[data-a=masTorneos]'); esperar('carga más torneos', g.locator('.hoja').count() > antes)
    tocar(g, '[data-a="tipo:abierto"]'); esperar('filtra por tipo', 0 < g.locator('.hoja').count() < antes)
    g.close()

    for caso, texto in (('nueva', 'TMT'), ('sinPlata', 'no te alcanza'), ('libre', 'no hay torneos')):
        g = abrir(390, 844, caso)
        if caso == 'sinPlata': tocar(g, '.afiche >> nth=0')
        esperar(f'caso {caso}', texto.lower() in g.inner_text('#pagina').lower())
        fallas.extend(f'{caso}: {x}' for x in g.evaluate(REVISAR)); g.close()
    g = navegador.new_page(viewport={'width': 1440, 'height': 900})
    g.on('pageerror', lambda e: fallas.append(f'afiches: {e}')); g.on('requestfailed', lambda x: fallas.append(f'afiches: {x.url}'))
    g.goto(f'{URL}prueba/afiches.html'); g.wait_for_selector('.afiche'); g.wait_for_timeout(800)
    fallas.extend(g.evaluate('''() => [...document.querySelectorAll('.afiche')].flatMap((a) => { const p = a.getBoundingClientRect(), x = []; for (const e of a.querySelectorAll('.titular > *, .pie span')) { const c = e.getBoundingClientRect(); if (c.left < p.left + 2 || c.right > p.right - 2 || e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline') x.push('afiche que se corta: ' + e.textContent); } if (a.querySelector('.titular').getBoundingClientRect().bottom > p.top + p.height * .45) x.push('título muy alto: ' + a.innerText.slice(0, 40)); return x; })'''))
    if capturas: g.screenshot(path=f'{capturas}/afiches.png', full_page=True)
    navegador.close()

print('\n'.join(fallas))
print(f'{len(fallas)} errores')
sys.exit(bool(fallas))
