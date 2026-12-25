"""Prueba de Album 01 en Chrome. Con un servidor en la raíz del repo (python3 -m http.server 8766): python3 prueba.py [carpeta para capturas]

En 8 tamaños, las 14 páginas, el sobre, una figurita pegada, un hueco y un rival de cerca: sin errores de consola, sin textos cortados, encimados ni muy chicos, sin botones chicos y sin imágenes que falten.
Una vez: los 5 casos, y que romper el sobre, pegar de a una y todas, avanzar la semana y pasar las hojas (puntas, solapas, teclado y dedo) hagan lo que tienen que hacer."""
import sys
from playwright.sync_api import sync_playwright

URL = 'http://localhost:8766/interfaz/prototipos/album-01/'
TAMANOS = [(320, 640), (390, 844), (393, 735), (393, 873), (844, 390), (1280, 720), (1366, 768), (1920, 1080)]
PAGINAS = 14
capturas = sys.argv[1] if len(sys.argv) > 1 else None
fallas = []

REVISAR = '''() => { const x = [], caja = (e) => e.getBoundingClientRect(), mirando = document.body.classList.contains('mirando');
  const quien = (e) => e.tagName + '.' + e.className + ' "' + e.textContent.trim().slice(0, 28) + '"';
  const visible = (e) => { const c = caja(e); return c.width && c.height && getComputedStyle(e).visibility !== 'hidden'; };
  const adonde = mirando ? '#de-cerca' : '#escena';
  for (const e of document.querySelectorAll(adonde + ' *, footer *, body > header *')) { if (!visible(e) || e.closest('svg') || e.matches('.brillo, .impreso')) continue; const c = caja(e), s = getComputedStyle(e);
    const texto = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (texto && (c.left < -1 || c.right > innerWidth + 1)) x.push('se sale a los costados: ' + quien(e));
    if (texto && parseFloat(s.fontSize) < 10) x.push('letra de ' + s.fontSize + ': ' + quien(e));
    if (texto && !['inline', 'inline-block'].includes(s.display) && (e.scrollWidth > e.clientWidth + 2 || e.scrollHeight > e.clientHeight + 3 + .4 * parseFloat(s.fontSize))) x.push('texto cortado: ' + quien(e));
    if (e.matches('button') && (c.height < 41 || c.width < 41)) x.push('boton chico (' + Math.round(c.width) + ' x ' + Math.round(c.height) + '): ' + quien(e));
    if (e.matches('img') && e.complete && !e.naturalWidth) x.push('falta la imagen ' + e.getAttribute('src')); }
  const pisa = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
  if (mirando) { const o = caja(document.querySelector('.objeto')), p = caja(document.querySelector('.papel')); if (pisa(o, p)) x.push('lo que se mira pisa el papel'); if (o.left < -1 || o.right > innerWidth + 1) x.push('lo que se mira se sale'); }
  else { for (const l of document.querySelectorAll('.lugar')) if (visible(l)) { const a = caja(l), b = caja(l.firstElementChild); if (b.width > a.width + 9 || b.height > a.height + 9) x.push('no entra en su lugar: ' + quien(l)); }
    const c = [...document.querySelectorAll('.sobre-en-la-mesa, .lugar > *, body > header h1, body > header p, .rival, .clasico, footer button')].filter(visible); for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) if (c[i].matches('.sobre-en-la-mesa, h1, p') && pisa(caja(c[i]), caja(c[j]))) x.push('se pisan: ' + quien(c[i]) + ' y ' + quien(c[j])); 
    for (const t of document.querySelectorAll('.solapa')) { const q = caja(t), m = document.elementFromPoint(q.left + q.width / 2, q.top + 36); if (m !== t) x.push('la solapa queda tapada: ' + quien(t)); } }
  return [...new Set(x)]; }'''

with sync_playwright() as p:
    navegador = p.chromium.launch(executable_path='/usr/bin/google-chrome')

    def abrir(ancho, alto, caso='sobre', dedo=False):
        g = navegador.new_context(viewport={'width': ancho, 'height': alto}, has_touch=dedo).new_page()
        g.on('console', lambda m: fallas.append(f'{ancho}x{alto} consola: {m.text[:200]}') if m.type == 'error' else None)
        g.on('pageerror', lambda e: fallas.append(f'{ancho}x{alto} error: {e}'))
        g.goto(f'{URL}?caso={caso}')
        g.wait_for_selector('.boton-prueba', timeout=90000)
        g.wait_for_timeout(300)
        return g

    def tocar(g, que):
        g.click(f'{que}:visible', timeout=5000)
        g.wait_for_function('!document.body.classList.contains("ocupado")', timeout=90000)

    pagina = lambda g: int(g.get_attribute('.pagina.actual:not(.tapando)', 'data-pagina'))
    pegadas = lambda g: int(g.inner_text('#saldo').split()[0])

    def en_reposo(g):
        """Terminó de girar la hoja y de caer el sobre."""
        g.wait_for_timeout(400); g.wait_for_selector('.hoja-que-gira', state='detached')
        g.wait_for_function("document.getAnimations().every((a) => a.playState !== 'running' || a.effect.getComputedTiming().iterations === Infinity)"); g.wait_for_timeout(60)

    def recorrer(g, aqui, de_cerca=True):
        una = g.evaluate('matchMedia("(max-aspect-ratio: 1/1)").matches')
        def mirar(paso):
            en_reposo(g)
            fallas.extend(f'{aqui} {paso}: {x}'.replace('\n', ' ') for x in g.evaluate(REVISAR))
            if capturas: g.screenshot(path=f'{capturas}/{aqui}-{paso}.png')
        def cerca(que, paso): 
            if g.locator(f'{que}:visible').count(): g.locator(f'{que}:visible').first.click(); mirar(paso); tocar(g, '.volver')
        for n in range(0, PAGINAS, 1 if una else 2):
            if n: tocar(g, '[data-a="pasar:1"]')
            mirar(f'pagina-{n + 1}')
            if de_cerca and n == (1 if una else 0): cerca('.figurita', 'figurita'); cerca('.hueco:not(.lista)', 'hueco')
        if de_cerca:
            cerca('.clasico', 'rival')
            if g.locator('.sobre-en-la-mesa').count(): tocar(g, '[data-a="abrir:sobre"]'); mirar('sobre'); tocar(g, '.papel [data-a=romper]'); mirar('sobre-abierto'); tocar(g, '.volver'); mirar('sueltas')

    def esperar(que, bien):
        print('bien ' if bien else 'MAL  ', que)
        if not bien: fallas.append(que)

    for ancho, alto in TAMANOS:
        for caso in ('sobre', 'estrella'):
            g = abrir(ancho, alto, caso); recorrer(g, f'{ancho}x{alto}-{caso}'); g.close()
    for caso in ('nueva', 'cumple', 'profe'):
        for ancho, alto in ((390, 844), (1280, 720)): g = abrir(ancho, alto, caso); recorrer(g, f'{ancho}x{alto}-{caso}'); g.close()

    g = abrir(1280, 720, 'sobre')
    esperar('arranca con las pegadas y sin las dos del sobre', pegadas(g) == 3 and g.locator('.sobre-en-la-mesa img').count() == 1)
    tocar(g, '[data-a="abrir:sobre"]'); tocar(g, '.papel [data-a=romper]'); esperar('el sobre trae dos', g.locator('.suelta').count() == 2 and pegadas(g) == 3)
    tocar(g, '[data-a="pegar:campeonNacional"]'); esperar('pegar una abre su página y la deja pegada', pagina(g) == 3 and g.locator('.figurita.recien').count() == 1 and pegadas(g) == 4)
    esperar('la otra queda suelta en la mesa', '1 suelta' in g.inner_text('.sobre-en-la-mesa'))
    tocar(g, '[data-a="abrir:sobre"]'); tocar(g, '.papel [data-a^="pegar:"]'); esperar('pegada la última, no queda nada en la mesa', pagina(g) == 8 and pegadas(g) == 5 and g.locator('.sobre-en-la-mesa').count() == 0)
    en_reposo(g); g.keyboard.press('ArrowRight'); en_reposo(g); esperar('las flechas pasan la hoja', pagina(g) == 10)
    tocar(g, '[data-a="ir:0"]'); en_reposo(g); esperar('las solapas llevan a su parte y no queda ninguna hoja a medio girar', pagina(g) == 0 and g.locator('.hoja-que-gira, .tapando').count() == 0); g.close()

    g = abrir(1280, 720, 'cumple'); antes = pegadas(g); esperar('antes de cerrar el año no hay sobre', g.locator('.sobre-en-la-mesa').count() == 0)
    tocar(g, '.semana-prueba'); esperar('al cerrar el año llega el sobre y todavía no cuenta', g.locator('.sobre-en-la-mesa img').count() == 1 and pegadas(g) == antes)
    tocar(g, '[data-a="abrir:sobre"]'); tocar(g, '.papel [data-a=romper]'); esperar('trae la que cumplió', g.locator('[data-a="pegar:copaDeClubes"]').count() >= 1); g.close()

    g = abrir(390, 844, 'estrella', dedo=True)
    tocar(g, '[data-a="abrir:sobre"]'); tocar(g, '.papel [data-a=romper]'); n = g.locator('.suelta').count(); tocar(g, '[data-a=pegarTodas]'); esperar('pegar todas', n > 10 and pegadas(g) == n)
    era = pagina(g); g.evaluate('''() => { const t = (tipo, x) => { const d = new Touch({ identifier: 1, target: document.querySelector('#escena'), clientX: x, clientY: 400 }); document.querySelector('#escena').dispatchEvent(new TouchEvent(tipo, { bubbles: true, touches: tipo === 'touchend' ? [] : [d], changedTouches: [d] })); }; t('touchstart', 300); t('touchend', 90); }''')
    en_reposo(g); esperar('deslizar el dedo pasa la hoja', pagina(g) == era + 1); g.close()
    navegador.close()

print('\n'.join(fallas))
print(f'{len(fallas)} errores')
sys.exit(bool(fallas))
