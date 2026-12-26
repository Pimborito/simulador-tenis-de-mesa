"""Prueba de Lata 01 en Chrome. Con un servidor en la raíz del repo (python3 -m http.server 8766): python3 prueba.py [carpeta para capturas]

En 8 tamaños, el escritorio y sus tres objetos de cerca: sin errores de consola, sin textos cortados, encimados, fuera de su hoja ni botones chicos.
Una vez: los 6 casos con el nivel de la lata que les toca, y que firmar, romper y cobrar un préstamo quede igual en la API."""
import sys
from playwright.sync_api import sync_playwright

URL = 'http://localhost:8766/interfaz/prototipos/lata-01/'
TAMANOS = [(320, 640), (390, 844), (393, 735), (393, 873), (844, 390), (1280, 720), (1366, 768), (1920, 1080)]
OBJETOS = ['lata', 'libreta', 'pagares']
NIVELES = {'justo': 1, 'nueva': 0, 'prestamo': 3, 'rojo': 0, 'ahorro': 4, 'rebalsa': 5}
capturas = sys.argv[1] if len(sys.argv) > 1 else None
fallas = []

REVISAR = '''() => { const x = [], caja = (e) => e.getBoundingClientRect(), mirando = document.body.classList.contains('mirando');
  const quien = (e) => e.tagName + '.' + e.className + ' "' + e.textContent.trim().slice(0, 28) + '"';
  const donde = mirando ? '#de-cerca .papel, #de-cerca .papel *, .volver, .objeto *' : '.cosa, .cartel, .alerta, body > header *';
  for (const e of document.querySelectorAll(donde + ', footer *')) { const c = caja(e); if (!c.width || e.closest('svg')) continue;
    if (c.left < -1 || c.right > innerWidth + 1) x.push('se sale a los costados: ' + quien(e));
    if (!e.matches('.papel, .cosa, .prestamista b') && e.scrollWidth > e.clientWidth + 2 && !['inline', 'inline-block'].includes(getComputedStyle(e).display)) x.push('texto cortado: ' + quien(e));
    if (e.matches('button') && (c.height < 41 || c.width < 41)) x.push('boton chico (' + Math.round(c.width) + ' x ' + Math.round(c.height) + '): ' + quien(e)); }
  const pisa = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
  if (!mirando) for (const h of document.querySelectorAll('.hoja-pegada')) if (h.scrollHeight > h.clientHeight + 2 || h.scrollWidth > h.clientWidth + 2) x.push('no entra en la hoja: ' + quien(h));
  if (!mirando) { const c = [...document.querySelectorAll('.cartel, .alerta, body > footer button, body > header h1, body > header p')]; for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) if (pisa(caja(c[i]), caja(c[j]))) x.push('se pisan: ' + quien(c[i]) + ' y ' + quien(c[j])); }
  else if (pisa(caja(document.querySelector('.objeto')), caja(document.querySelector('.papel')))) x.push('el objeto pisa el papel');
  if (mirando) { const o = caja(document.querySelector('.objeto')); if (innerWidth > innerHeight && (o.top < -1 || o.bottom > innerHeight - caja(document.querySelector('body > footer')).height + 1) || o.left < -1) x.push('el objeto se sale de la ventana'); const u = document.querySelector('.objeto'); if (u.tagName === 'IMG' && !u.naturalWidth) x.push('falta la imagen'); }
  return [...new Set(x)]; }'''

with sync_playwright() as p:
    navegador = p.chromium.launch(executable_path='/usr/bin/google-chrome')

    def abrir(ancho, alto, caso='prestamo'):
        g = navegador.new_page(viewport={'width': ancho, 'height': alto})
        g.on('console', lambda m: fallas.append(f'{ancho}x{alto} consola: {m.text[:200]}') if m.type == 'error' else None)
        g.on('pageerror', lambda e: fallas.append(f'{ancho}x{alto} error: {e}'))
        g.goto(f'{URL}?caso={caso}')
        g.wait_for_selector('.boton-prueba', timeout=60000)
        g.wait_for_timeout(400)
        return g

    def tocar(g, que):
        g.click(que, timeout=5000)
        g.wait_for_function('!document.body.classList.contains("ocupado")', timeout=60000)

    def recorrer(g, aqui):
        def mirar(paso):
            g.wait_for_timeout(600)
            fallas.extend(f'{aqui} {paso}: {x}'.replace('\n', ' ') for x in g.evaluate(REVISAR))
            if capturas: g.screenshot(path=f'{capturas}/{aqui}-{paso}.png')
        mirar('escritorio')
        for o in OBJETOS:
            tocar(g, f'[data-a="abrir:{o}"]'); mirar(o)
            if o == 'libreta':
                for i in range(1, g.locator('.solapas button').count()): tocar(g, f'.solapas button >> nth={i}'); mirar(f'libreta-{i}')
            if o == 'pagares' and g.locator('.prestamista:not([disabled])').count(): tocar(g, '.prestamista:not([disabled])'); mirar('pagares-eligiendo')
            tocar(g, '.volver')

    def esperar(que, bien):
        print('bien ' if bien else 'MAL  ', que)
        if not bien: fallas.append(que)

    for ancho, alto in TAMANOS:
        g = abrir(ancho, alto); recorrer(g, f'{ancho}x{alto}'); g.close()
    for caso, nivel in NIVELES.items():
        g = abrir(390, 844, caso); recorrer(g, caso)
        esperar(f'{caso}: la lata muestra el nivel {nivel}', g.locator('.contenido').get_attribute('data-nivel') == str(nivel)); g.close()

    g = abrir(1280, 720, 'justo')
    antes = g.inner_text('#saldo')
    tocar(g, '[data-a="abrir:pagares"]'); tocar(g, '[data-a="origen:familia"]')
    g.locator('#monto').fill('200000'); esperar('la barra cambia el pagaré', '200.000' in g.inner_text('.suma') and '3.846' in g.inner_text('.pagare') and '200.000' in g.inner_text('.cuanto'))
    tocar(g, '[data-a=firmar]'); esperar('queda firmado y la plata todavía no entra', g.inner_text('.firma') == 'Nico' and g.inner_text('#saldo') == antes)
    tocar(g, '[data-a=romper]'); esperar('se rompe', g.locator('[data-a=romper]').count() == 0 and g.inner_text('.firma') == '')
    tocar(g, '[data-a="origen:familia"]'); g.locator('#monto').fill('100000'); tocar(g, '[data-a=firmar]'); tocar(g, '.volver'); tocar(g, '.semana-prueba')
    tocar(g, '[data-a="abrir:pagares"]'); esperar('al avanzar la semana entra y aparece la deuda', '98.077' in g.inner_text('.deudas'))
    g.keyboard.press('Escape'); esperar('Escape lo guarda', g.locator('#de-cerca').is_hidden()); g.close()

    # la casa y el auto: comprar, entregar una vivienda por otra, vender con confirmación y antes de los 18
    for ancho, alto in ((320, 640), (393, 735), (1366, 768)):
        aqui = f'{ancho}x{alto}'; revisar = lambda que: fallas.extend(f'{aqui} {que}: {x}'.replace('\n', ' ') for x in g.evaluate(REVISAR))
        g = abrir(ancho, alto, 'comprar'); tocar(g, '[data-a="abrir:lata"]'); tocar(g, '[data-a="bien:casa"]'); revisar('la casa'); esperar(f'{aqui}: dice cuánto falta para la casa', 'Te faltan' in g.inner_text('.asi-quedaria') and g.locator('[data-a="comprar:casa"]').is_disabled())
        tocar(g, '[data-a="bien:auto"]'); revisar('el auto'); tocar(g, '[data-a="comprar:auto"]'); esperar(f'{aqui}: compra el auto y baja la plata', g.locator('.bien.mio').count() == 1 and '41.000.000' not in g.inner_text('#saldo'))
        tocar(g, '[data-a="bien:auto"]'); tocar(g, '[data-a="confirmar:vender"]'); revisar('venderlo'); tocar(g, '[data-a=confirmar]'); esperar(f'{aqui}: se puede arrepentir', g.locator('.dos-caminos').count() == 0 and g.locator('.bien.mio').count() == 1)
        tocar(g, '[data-a="confirmar:vender"]'); tocar(g, '[data-a="vender:auto"]'); esperar(f'{aqui}: lo vende por menos de lo que salió', g.locator('.bien.mio').count() == 0 and '$' in g.inner_text('#saldo') and '41.000.000' not in g.inner_text('#saldo')); g.close()
    g = abrir(393, 735, 'conDepartamento'); tocar(g, '[data-a="abrir:lata"]'); tocar(g, '[data-a="bien:casa"]'); esperar('entrega el departamento', 'Entregás el departamento' in g.inner_text('.asi-quedaria')); tocar(g, '[data-a="comprar:casa"]'); esperar('vive en la casa y ya no tiene el departamento', g.locator('.bien.mio').count() == 1 and 'casa' in g.inner_text('.bien.mio').lower()); g.close()
    # lo que ahorra por semana, con la cuenta hecha
    for ancho, alto in ((393, 735), (320, 568), (1366, 768)):
        for caso, cual, dice in (('comprar', 'departamento', 'a favor'), ('comprar', 'casa', 'en contra'), ('comprar', 'auto', 'en contra'), ('viajando', 'auto', 'a favor'), ('conDepartamento', 'departamento', 'a favor')):
            g = abrir(ancho, alto, caso); tocar(g, '[data-a="abrir:lata"]'); tocar(g, f'[data-a="bien:{cual}"]'); esperar(f'{ancho}x{alto}: {caso}, {cual}: ahorra y queda {dice}', 'Ahorrás por semana' in g.inner_text('.asi-quedaria') and dice in g.inner_text('.cuenta')); esperar(f'{ancho}x{alto}: {caso}, {cual}: entra todo', g.evaluate("[...document.querySelectorAll('.asi-quedaria, .asi-quedaria *')].every((e) => e.scrollWidth <= e.clientWidth + 1 || !e.clientWidth)")); g.close()
        g = abrir(ancho, alto, 'conDepartamento'); tocar(g, '[data-a="abrir:lata"]'); tocar(g, '[data-a="bien:casa"]'); esperar(f'{ancho}x{alto}: al entregar la vivienda no dice que ahorra el alquiler', 'Ahorrás' not in g.inner_text('.asi-quedaria')); esperar(f'{ancho}x{alto}: al entregarla entra todo', g.evaluate("[...document.querySelectorAll('.asi-quedaria, .asi-quedaria *')].every((e) => e.scrollWidth <= e.clientWidth + 1 || !e.clientWidth)")); g.close()
    g = abrir(393, 735, 'justo'); tocar(g, '[data-a="abrir:lata"]'); esperar('antes de los 18 dice desde cuándo', 'desde los 18' in g.inner_text('.papel') and g.locator('.bien').count() == 0); g.close()
    navegador.close()

print('\n'.join(fallas))
print(f'{len(fallas)} errores')
sys.exit(bool(fallas))
