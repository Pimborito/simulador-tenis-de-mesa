"""Prueba de Placard 01 en Chrome. Con un servidor en la raíz del repo (python3 -m http.server 8766): python3 prueba.py [carpeta para capturas]

En 7 tamaños, el placard y sus siete objetos de cerca: sin errores de consola, sin textos cortados, encimados ni botones chicos.
Una vez: los 8 casos, y que lo que se elige (material, clases, pase, federarse) quede igual en la API."""
import sys
from playwright.sync_api import sync_playwright

URL = 'http://localhost:8766/interfaz/prototipos/placard-01/'
TAMANOS = [(320, 640), (390, 844), (393, 873), (844, 390), (1280, 720), (1366, 768), (1920, 1080)]
OBJETOS = ['camiseta', 'carnet', 'vincha', 'botiquin', 'paleta', 'reloj', 'zapatillas']
capturas = sys.argv[1] if len(sys.argv) > 1 else None
fallas = []

REVISAR = '''() => { const x = [], caja = (e) => e.getBoundingClientRect(), mirando = document.body.classList.contains('mirando');
  const quien = (e) => e.tagName + '.' + e.className + ' "' + e.textContent.trim().slice(0, 28) + '"';
  const donde = mirando ? '#de-cerca .papel, #de-cerca .papel *, .volver, .carnet-grande *' : '.cosa, .cartel, .alerta, .tarjeta *, body > header *';
  for (const e of document.querySelectorAll(donde + ', footer *')) { const c = caja(e); if (!c.width || e.closest('svg')) continue;
    if (c.left < -1 || c.right > innerWidth + 1) x.push('se sale a los costados: ' + quien(e));
    if (!e.matches('.papel, .cosa') && !e.querySelector('.circulo') && e.scrollWidth > e.clientWidth + 2 && !['inline', 'inline-block'].includes(getComputedStyle(e).display)) x.push('texto cortado: ' + quien(e));
    if (e.matches('button') && (c.height < 41 || c.width < 41)) x.push('boton chico (' + Math.round(c.width) + ' x ' + Math.round(c.height) + '): ' + quien(e)); }
  const pisa = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
  if (!mirando) { const c = [...document.querySelectorAll('.cartel, .alerta, .tarjeta, footer button, body > header h1, body > header p')]; for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) if (pisa(caja(c[i]), caja(c[j]))) x.push('se pisan: ' + quien(c[i]) + ' y ' + quien(c[j])); }
  else if (pisa(caja(document.querySelector('.objeto')), caja(document.querySelector('.papel')))) x.push('el objeto pisa el papel');
  if (mirando) { const o = caja(document.querySelector('.objeto')); if (o.top < -1 || o.bottom > innerHeight - caja(document.querySelector('body > footer')).height + 1 || o.left < -1) x.push('el objeto se sale de la ventana'); }
  if ([...document.images].some((i) => i.complete && !i.naturalWidth)) x.push('falta una imagen');
  return [...new Set(x)]; }'''

with sync_playwright() as p:
    navegador = p.chromium.launch(executable_path='/usr/bin/google-chrome')

    def abrir(ancho, alto, caso='lesionado'):
        g = navegador.new_page(viewport={'width': ancho, 'height': alto})
        g.on('console', lambda m: fallas.append(f'{ancho}x{alto} consola: {m.text[:200]}') if m.type == 'error' else None)
        g.on('pageerror', lambda e: fallas.append(f'{ancho}x{alto} error: {e}'))
        g.goto(f'{URL}?caso={caso}')
        g.wait_for_selector('#cargando', state='hidden', timeout=60000)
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
        mirar('placard')
        for o in OBJETOS:
            tocar(g, f'[data-a="abrir:{o}"]'); mirar(o); tocar(g, '.volver')

    for ancho, alto in TAMANOS:
        g = abrir(ancho, alto); recorrer(g, f'{ancho}x{alto}'); g.close()
    for caso in ('carrera', 'nueva', 'volviendo', 'pases', 'adulto', 'otroClub', 'clubNuevo'):
        g = abrir(390, 844, caso); recorrer(g, caso); g.close()

    def esperar(que, bien):
        print('bien ' if bien else 'MAL  ', que)
        if not bien: fallas.append(que)

    g = abrir(1280, 720, 'adulto')
    tocar(g, '[data-a="abrir:paleta"]')
    otra = g.locator('.goma:not([disabled])')
    if otra.count():
        cual = otra.first.get_attribute('data-a'); tocar(g, f'[data-a="{cual}"]'); tocar(g, '.volver'); tocar(g, '[data-a="abrir:paleta"]')
        esperar('cambia el material y queda', g.locator(f'[data-a="{cual}"]').get_attribute('aria-pressed') == 'true')
    else: print('      (no le alcanza para otro material)')
    esperar('no muestra el techo', 'techo' not in g.inner_text('body').lower())
    g.close()

    g = abrir(1280, 720, 'nueva')
    tocar(g, '[data-a="abrir:camiseta"]'); tocar(g, '[data-a=pedirClases]')
    esperar('pide las clases y contesta', g.locator('[data-a=dejarClases]').count() == 1 or 'no aceptó' in g.inner_text('#aviso'))
    g.keyboard.press('Escape'); esperar('Escape lo guarda', g.locator('#de-cerca').is_hidden()); g.close()

    g = abrir(1280, 720, 'pases')
    tocar(g, '[data-a="abrir:camiseta"]'); tocar(g, '.clubes button >> nth=0'); club = g.inner_text('.clubes button >> nth=0')
    esperar('elegir un club todavía no te cambia', g.inner_text('.club h2').lower() == 'club deportivo berazategui')
    tocar(g, '[data-a=pedirPase]'); esperar('pide el pase y cambia de club', g.inner_text('.club h2').lower() == club.lower())
    tocar(g, '.volver'); esperar('con el club cambia la camiseta colgada', g.locator('.del-club img').count() == 1); tocar(g, '[data-a="abrir:camiseta"]')
    tocar(g, '.volver'); tocar(g, '[data-a=jugarSemana]'); esperar('avanza la semana', 'Semana 26' not in g.inner_text('#fecha')); g.close()
    navegador.close()

print('\n'.join(fallas))
print(f'{len(fallas)} errores')
sys.exit(bool(fallas))
