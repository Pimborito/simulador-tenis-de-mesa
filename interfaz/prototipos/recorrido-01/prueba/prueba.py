"""Prueba de Recorrido 01 en Chrome. Con un servidor en la raíz del repo (python3 -m http.server 8766): python3 prueba.py [carpeta para capturas]

En 7 tamaños y con todos los casos: nada se sale de su hoja, no hay textos cortados ni botones chicos, y los números y barras del final son los del motor.
Una vez: que tocar adelante, que "Ver todo" lleve al final, que "Hasta que pase algo" pare, y que cada aviso se conteste."""
import sys, time
from playwright.sync_api import sync_playwright

URL = 'http://localhost:8766/interfaz/prototipos/recorrido-01/'
TAMANOS = [(320, 640), (390, 844), (393, 760), (844, 390), (1280, 720), (1366, 768), (1920, 1080)]
CASOS = ['comun', 'numero', 'torneo', 'evento', 'lesion', 'ofertaClub', 'finDeAnio']
capturas = sys.argv[1] if len(sys.argv) > 1 else None
fallas = []
REVISAR = '''() => { const x = [], caja = (e) => e.getBoundingClientRect(), quien = (e) => e.tagName + '.' + e.className + ' "' + e.textContent.trim().slice(0, 28) + '"';
  const alto = innerWidth <= innerHeight; const cuaderno = caja(document.querySelector('.cuaderno'));
  if (document.querySelector('#sobre-la-mesa').hidden) for (const h of document.querySelectorAll('.hoja')) { const c = alto ? cuaderno : caja(h), corre = getComputedStyle(h).overflowY === 'auto';
    for (const e of h.querySelectorAll('h2, .dia, .barra, .cuanto, .cierre > *, dd, .foto, .papelito, .correccion')) { const r = caja(e); if (r.width && (r.left < c.left - 6 || r.right > c.right + 6 || (!corre && r.bottom > c.bottom + 3))) x.push('se sale de la hoja: ' + quien(e)); if (e.matches('dd, h2, .cuanto') && e.scrollWidth > e.clientWidth + 2) x.push('texto cortado: ' + quien(e)); } }
  const b = [...document.querySelectorAll('.barras')].at(-1), k = document.querySelector('.cierre'); if (k?.children.length && caja(b).bottom > caja(k).top + 2) x.push('las barras pisan el balance');
  for (const e of document.querySelectorAll('footer:not([hidden]) button, .papel button')) { const r = caja(e); if (getComputedStyle(e).visibility === 'hidden') continue; if (r.height < 41 || r.width < 41) x.push('boton chico: ' + quien(e)); if (r.left < -1 || r.right > innerWidth + 1) x.push('boton afuera: ' + quien(e)); }
  const p = document.querySelector('.papel'); if (p) { const r = caja(p); if (r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight) x.push('el aviso no entra'); if (p.scrollWidth > p.clientWidth + 2) x.push('el aviso se corta'); }
  if ([...document.images].some((i) => i.complete && !i.naturalWidth)) x.push('falta una imagen');
  return [...new Set(x)]; }'''

with sync_playwright() as p:
    navegador = p.chromium.launch(executable_path='/usr/bin/google-chrome')

    def abrir(ancho, alto, caso):
        g = navegador.new_page(viewport={'width': ancho, 'height': alto}); aqui = f'{ancho}x{alto} {caso}'
        g.on('console', lambda m: fallas.append(f'{aqui} consola: {m.text[:200]}') if m.type == 'error' else None); g.on('pageerror', lambda e: fallas.append(f'{aqui} error: {e}'))
        g.goto(f'{URL}?caso={caso}'); g.wait_for_selector('#cargando', state='hidden', timeout=90000); g.wait_for_timeout(200)
        return g

    def mirar(g, aqui):
        g.wait_for_timeout(450); fallas.extend(f'{aqui}: {x}'.replace('\n', ' ') for x in g.evaluate(REVISAR))
        if capturas: g.screenshot(path=f'{capturas}/{aqui}.png')

    quieto = lambda g: g.wait_for_function("!document.querySelector('#quieto').hidden || document.querySelector('.papel')", timeout=90000)

    def contestar_todo(g, aqui):
        n = 0
        while g.locator('.papel').count():
            mirar(g, f'{aqui}-aviso{n}'); antes = g.inner_text('.papel h2'); g.click('.opciones button >> nth=-1'); n += 1
            g.wait_for_function('(t) => document.querySelector(".papel h2")?.innerText !== t', arg=antes, timeout=60000); g.wait_for_timeout(150)
        return n

    def barras(g): return g.evaluate('''() => Object.fromEntries([...document.querySelectorAll('.barra')].map((b) => [b.dataset.clave, [b.querySelector('.numero').textContent, Math.max(...[...b.querySelectorAll('.pista i')].map((i) => i.offsetLeft + i.offsetWidth)) / b.querySelector('.pista').clientWidth]]))''')

    for ancho, alto in TAMANOS:
        for caso in CASOS:
            g = abrir(ancho, alto, caso); aqui = f'{ancho}x{alto}-{caso}'; mirar(g, f'{aqui}-plan')
            g.click('[data-a=avanzar]'); g.wait_for_timeout(120); g.click('[data-a=verTodo]'); quieto(g)
            contestar_todo(g, aqui); quieto(g); mirar(g, f'{aqui}-balance')
            if (ancho, alto) == (1366, 768):  # los números del final contra los que muestra el plan de la semana siguiente, que salen del motor
                final = barras(g); g.click('[data-a=avanzar]'); g.wait_for_selector('.todas .barra', timeout=20000); motor = barras(g)
                for clave, (n, lleno) in final.items():
                    if n != motor[clave][0] or abs(lleno - motor[clave][1]) > .02: fallas.append(f'{aqui} {clave}: {n} {lleno:.2f}, el motor {motor[clave]}')
            g.close()

    def esperar(que, bien):
        print('bien ' if bien else 'MAL  ', que)
        if not bien: fallas.append(que)

    g = abrir(393, 852, 'numero'); t = time.time(); g.click('[data-a=avanzar]'); g.wait_for_selector('.paso-de-numero', timeout=30000); esperar('la barra que se llena cambia de número', True); quieto(g); solo = time.time() - t; esperar(f'una semana común dura menos de 14 segundos ({solo:.1f})', solo < 14); g.close()
    g = abrir(393, 852, 'numero'); t = time.time(); g.click('[data-a=avanzar]')
    while g.locator('#quieto').is_hidden(): g.mouse.click(196, 560); g.wait_for_timeout(60)
    esperar(f'tocar el cuaderno adelanta ({time.time() - t:.1f})', time.time() - t < solo * .8); g.close()
    g = abrir(1280, 720, 'torneo'); g.click('[data-a=avanzar]'); g.wait_for_timeout(100); g.click('[data-a=verTodo]'); quieto(g); contestar_todo(g, 'torneo'); quieto(g); g.click('.papelito >> nth=0'); esperar('la planilla se vuelve a abrir', g.locator('.planilla li').count() > 1); g.click('[data-a=sacar]'); g.close()
    g = abrir(1280, 720, 'comun'); g.click('[data-a=hastaQuePaseAlgo]'); quieto(g); esperar(f'hasta que pase algo: {g.inner_text("#semana h2").lower()}', g.locator('p.papelito, .papel, .tranquilas').count() > 0); g.close()
    g = abrir(1280, 720, 'ofertaClub'); g.click('[data-a=avanzar]'); g.wait_for_timeout(100); g.click('[data-a=verTodo]'); g.wait_for_selector('.carta', timeout=60000); g.click('.opciones button >> nth=0'); g.wait_for_selector('.circular', timeout=20000); g.click('.opciones button'); quieto(g); g.wait_for_timeout(300); g.click('[data-a=avanzar]'); g.wait_for_selector('.todas', timeout=20000); g.wait_for_timeout(100)
    esperar('aceptar la oferta cambia de club', '#2e1657' in g.inner_html('#semana')); g.close()
    navegador.close()

print('\n'.join(fallas)); print(f'{len(fallas)} errores'); sys.exit(bool(fallas))
