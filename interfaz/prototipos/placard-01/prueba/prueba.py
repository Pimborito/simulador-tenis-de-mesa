"""Prueba de Placard 01 en Chrome. Con un servidor en la raíz del repo (python3 -m http.server 8766): python3 prueba.py [carpeta para capturas]

En 7 tamaños, el placard y sus siete objetos de cerca: sin errores de consola, sin textos cortados, encimados ni botones chicos.
Una vez: los 12 casos, y que lo que se elige (material, clases, pase, federarse, estudio y trabajo, recategorización) quede igual en la API."""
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
  if (!mirando) { const c = [...document.querySelectorAll('.cartel, .alerta, .tarjeta, body > footer button, body > header h1, body > header p')]; for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) if (pisa(caja(c[i]), caja(c[j]))) x.push('se pisan: ' + quien(c[i]) + ' y ' + quien(c[j])); }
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
        mirar('placard')
        for o in OBJETOS:
            tocar(g, f'[data-a="abrir:{o}"]'); mirar(o); tocar(g, '.volver')

    for ancho, alto in TAMANOS:
        g = abrir(ancho, alto); recorrer(g, f'{ancho}x{alto}'); g.close()
    for caso in ('carrera', 'nueva', 'volviendo', 'pases', 'adulto', 'estudia', 'recibido', 'inactivo', 'pocoInactivo', 'otroClub', 'clubNuevo'):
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

    for ancho, alto in ((320, 640), (393, 735), (1366, 768)):
        g = abrir(ancho, alto, 'estudia'); tocar(g, '[data-a="abrir:carnet"]'); elegir = lambda *que: [tocar(g, f'[data-a="elegirVida:{q}"]') for q in que]; aqui = f'{ancho}x{alto}'
        esperar(f'{aqui}: las dos completas no se pueden', g.locator('[data-a="elegirVida:trabajo:completo"]').is_disabled())
        elegir('estudio:medio', 'trabajo:medio'); fallas.extend(f'{aqui} así quedaría: {x}' for x in g.evaluate(REVISAR) if 'el objeto' not in x); esperar(f'{aqui}: muestra el cambio antes de hacerlo', g.locator('.asi-quedaria s').count() == 3 and g.locator('.semana-chica .facultad').count() == 3 and g.locator('.semana-chica .trabajo').count() == 4 and 'medio' not in g.inner_text('.dorso .datos >> nth=1').lower())
        tocar(g, '[data-a=cambiarVida]'); esperar(f'{aqui}: cambia y queda', 'medio ritmo y medio trabajo' in g.inner_text('.dorso').lower() and g.locator('.asi-quedaria').count() == 0)
        elegir('estudio:nada'); esperar(f'{aqui}: avisa que la familia pone menos', g.locator('.asi-quedaria .ojo').count() == 1); tocar(g, '[data-a=cambiarVida]'); elegir('estudio:completo'); esperar(f'{aqui}: retoma la carrera donde la dejó', g.locator('[data-a="elegirVida:carrera:kinesiologia"]').get_attribute('aria-pressed') == 'true'); g.close()
    g = abrir(1280, 720, 'recibido'); tocar(g, '[data-a="abrir:carnet"]'); tocar(g, '[data-a="elegirVida:trabajo:nada"]'); tocar(g, '[data-a="elegirVida:estudio:completo"]')
    esperar('sin carrera no deja confirmar, y la que ya tiene no se elige', g.locator('[data-a=cambiarVida]').is_disabled() and g.locator('[data-a="elegirVida:carrera:educacionFisica"]').is_disabled())
    tocar(g, '[data-a="elegirVida:carrera:otra"]'); tocar(g, '[data-a=cambiarVida]'); esperar('empieza otra carrera', '0 %' in g.inner_text('.mi-carrera')); g.close()

    for ancho, alto in ((320, 640), (393, 735), (1366, 768)):
        g = abrir(ancho, alto, 'inactivo'); tocar(g, '[data-a="abrir:carnet"]'); aqui = f'{ancho}x{alto}'
        esperar(f'{aqui}: retirarse está bloqueado y dice por qué', g.locator('[data-a="confirmar:retirarse"]').is_disabled() and 'Todavía no está lista' in g.inner_text('.dorso'))
        tocar(g, '[data-a="confirmar:recategorizar"]'); fallas.extend(f'{aqui} recategorizarse: {x}' for x in g.evaluate(REVISAR) if 'el objeto' not in x)
        esperar(f'{aqui}: dice dónde quedaría', g.locator('.chances li').count() > 1)
        tocar(g, '.dos-caminos .linea'); esperar(f'{aqui}: se puede arrepentir', g.locator('.dos-caminos').count() == 0); tocar(g, '[data-a="confirmar:recategorizar"]'); tocar(g, '[data-a=recategorizar]')
        esperar(f'{aqui}: la pide, dice dónde quedó y no se puede pedir otra vez', 'quedaste en' in g.inner_text('#aviso') and g.locator('[data-a="confirmar:recategorizar"]').count() == 0); print('      ', g.inner_text('#aviso')); g.close()
    g = abrir(393, 735, 'nueva'); tocar(g, '[data-a="abrir:carnet"]'); esperar('antes de los 18 no ofrece retirarse', g.locator('[data-a="confirmar:retirarse"]').count() == 0 and 'Desde los 18' in g.inner_text('.dorso')); g.close()

    g = abrir(1280, 720, 'nueva')
    tocar(g, '[data-a="abrir:camiseta"]'); tocar(g, '[data-a=pedirClases]')
    esperar('pide las clases y contesta', g.locator('[data-a=dejarClases]').count() == 1 or 'no aceptó' in g.inner_text('#aviso'))
    g.keyboard.press('Escape'); esperar('Escape lo guarda', g.locator('#de-cerca').is_hidden()); g.close()

    g = abrir(1280, 720, 'pases')
    tocar(g, '[data-a="abrir:camiseta"]'); tocar(g, '.clubes button >> nth=0'); club = g.inner_text('.club-del-pase b >> nth=0')
    esperar('elegir un club todavía no te cambia', g.inner_text('.club h2').lower() == 'club deportivo berazategui')
    tocar(g, '[data-a=pedirPase]'); esperar('pide el pase y cambia de club', g.inner_text('.club h2').lower() == club.lower())
    tocar(g, '.volver'); esperar('con el club cambia la camiseta colgada', g.locator('.del-club img').count() == 1); tocar(g, '[data-a="abrir:camiseta"]')
    tocar(g, '.volver'); tocar(g, '.semana-prueba'); esperar('avanza la semana', 'Semana 26' not in g.inner_text('#fecha')); g.close()

    # el equipo personal: contratarlo, dejarlo con confirmación y antes de los 16
    for ancho, alto in ((320, 640), (393, 735), (1366, 768)):
        aqui = f'{ancho}x{alto}'; revisar = lambda que: fallas.extend(f'{aqui} {que}: {x}'.replace('\n', ' ') for x in g.evaluate(REVISAR) if 'el objeto' not in x)
        g = abrir(ancho, alto, 'conPlata'); tocar(g, '[data-a="abrir:camiseta"]'); tocar(g, '[data-a="equipo:elite"]'); revisar('un equipo caro'); esperar(f'{aqui}: el que no puede pagar dice por qué', '8 semanas' in g.inner_text('.para-elegir .ojo') and g.locator('[data-a="contratarEquipo:elite"]').is_disabled())
        tocar(g, '[data-a="equipo:conExperiencia"]'); revisar('un equipo'); tocar(g, '[data-a="contratarEquipo:conExperiencia"]'); esperar(f'{aqui}: lo contrata', g.locator('[data-a="confirmar:dejarEquipo"]').count() == 1 and g.locator('.equipo-personal').count() == 2)
        tocar(g, '[data-a="confirmar:dejarEquipo"]'); revisar('dejarlo'); tocar(g, '[data-a=dejarEquipo]'); esperar(f'{aqui}: lo deja', g.locator('.equipo-personal').count() == 3); g.close()
    g = abrir(393, 735, 'nueva'); tocar(g, '[data-a="abrir:camiseta"]'); esperar('antes de los 16 dice desde cuándo', 'desde los 16' in g.inner_text('.papel') and g.locator('.equipo-personal').count() == 0); g.close()
    navegador.close()

print('\n'.join(fallas))
print(f'{len(fallas)} errores')
sys.exit(bool(fallas))
