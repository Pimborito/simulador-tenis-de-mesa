"""Prueba de Planilla 01 en Chrome. Con un servidor en la raíz del repo (python3 -m http.server 8766): python3 prueba.py [carpeta para capturas]

En 8 tamaños y con todos los casos: las dos hojas, sin errores de consola, cosas fuera de la hoja, textos cortados, cosas encimadas ni botones chicos.
Y el papel «En qué se gastan»: que se vea entero, que lo marcado gaste acciones y que cada atajo lleve a su lugar.
Y pasando la semana: el balance, los avisos y la semana nueva; y con "Hasta que pase algo", el papel de qué frena, las semanas pasando y el balance de todas.
Una vez: que lo que se marca quede marcado y gaste acciones, que se pueda borrar, y lo mismo con las redes, los torneos, los consejos y la propuesta."""
import sys
from playwright.sync_api import sync_playwright

URL = 'http://localhost:8766/interfaz/prototipos/planilla-01/'
TAMANOS = [(320, 640), (360, 740), (393, 735), (393, 873), (844, 390), (1280, 720), (1366, 768), (1920, 1080)]
CASOS = ['ayudante', 'principal', 'problemas', 'principalConProblemas', 'sinAlumnos', 'familia', 'conClub', 'torneo', 'principalConTorneo']
capturas = sys.argv[1] if len(sys.argv) > 1 else None
fallas = []

REVISAR = '''() => { const x = [], caja = (e) => e.getBoundingClientRect(), quien = (e) => e.tagName + '.' + (e.className.baseVal ?? e.className) + ' "' + e.textContent.trim().slice(0, 28) + '"';
  const hoja = document.querySelector('.hoja-blanca'), borde = caja(hoja);
  if (hoja.scrollWidth > hoja.clientWidth + 1) x.push('la hoja se corre de costado');
  for (const e of document.querySelectorAll('.hoja-blanca *, body > footer .puerta, body > header *, .de-la-semana *, #papeles *')) { const c = caja(e); if (!c.width || e.closest('svg') || e.matches('.solo-lector')) continue;
    if (c.left < -1 || c.right > innerWidth + 1) x.push('se sale a los costados: ' + quien(e));
    if (hoja.contains(e) && (c.left < borde.left - 1 || c.right > borde.right + 1)) x.push('se sale de la hoja: ' + quien(e));
    if (!e.matches('.hoja-blanca *:has(img), img') && e.scrollWidth > e.clientWidth + 2 && !['inline', 'inline-block', 'table-cell', 'table', 'table-row', 'table-row-group', 'table-header-group'].includes(getComputedStyle(e).display)) x.push('texto cortado: ' + quien(e));
    if (e.matches('th') && e.scrollWidth > e.clientWidth + 2) x.push('título de columna cortado: ' + quien(e));
    if (e.matches('button') && (c.height < 41 || c.width < 41)) x.push('boton chico (' + Math.round(c.width) + ' x ' + Math.round(c.height) + '): ' + quien(e)); }
  const pisa = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
  const papel = document.querySelector('#de-cerca .papel');
  if (papel) { const b = caja(papel); if (papel.scrollWidth > papel.clientWidth + 1) x.push('el papel se corre de costado');
    for (const e of papel.querySelectorAll('*')) { const c = caja(e); if (!c.width) continue; if (c.left < b.left - 1 || c.right > b.right + 1) x.push('se sale del papel: ' + quien(e)); if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline') x.push('texto cortado: ' + quien(e)); if (e.matches('button') && (c.height < 41 || c.width < 41)) x.push('boton chico: ' + quien(e)); } }
  const s = [...document.querySelectorAll(papel ? '_' : 'body > header h1, body > header p, .menu-boton, .tablilla, body > footer .puerta, .saltear, .de-la-semana > .oro')] // con el papel abierto, el fondo queda agrandado detrás
    .filter((e) => caja(e).width);
  for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) if (pisa(caja(s[i]), caja(s[j]))) x.push('se pisan: ' + quien(s[i]) + ' y ' + quien(s[j]));
  if ([...document.images].some((i) => i.complete && !i.naturalWidth)) x.push('falta una imagen');
  return [...new Set(x)]; }'''

with sync_playwright() as p:
    navegador = p.chromium.launch(executable_path='/usr/bin/google-chrome')

    def abrir(ancho, alto, caso='ayudante'):
        g = navegador.new_page(viewport={'width': ancho, 'height': alto})
        g.on('console', lambda m: fallas.append(f'{ancho}x{alto} consola: {m.text[:200]}') if m.type == 'error' else None)
        g.on('pageerror', lambda e: fallas.append(f'{ancho}x{alto} error: {e}'))
        g.goto(f'{URL}?caso={caso}'); g.wait_for_selector('.tablilla', timeout=60000); g.wait_for_timeout(400); g.add_style_tag(content='.botones-prueba, .nota-prueba { display: none !important; }')
        return g

    def tocar(g, que, cual=0):
        g.locator(que).nth(cual).click(timeout=5000); g.wait_for_function('!document.body.classList.contains("ocupado")', timeout=60000); g.wait_for_timeout(120)

    def esperar(que, bien):
        print('bien ' if bien else 'MAL  ', que)
        if not bien: fallas.append(que)

    def recorrer(g, aqui):
        def mirar(que):
            fallas.extend(f'{aqui} {que}: {x}'.replace('\n', ' ') for x in g.evaluate(REVISAR))
            if capturas: g.screenshot(path=f'{capturas}/{aqui}-{que}.png')
        mirar('semana')
        tocar(g, 'button.acciones'); g.wait_for_timeout(600); mirar('papel'); tocar(g, '#de-cerca .volver'); g.wait_for_timeout(700)
        g.evaluate('document.querySelector(".hoja-blanca").scrollTop = 1e6'); mirar('semana-abajo')
        tocar(g, '[data-a="hoja:torneos"]'); mirar('torneos')
        tocar(g, '[data-a="hoja:semana"]')
        antes = g.inner_text('#fecha'); tocar(g, '[data-a=avanzar]'); g.wait_for_timeout(700); mirar('balance')
        g.evaluate('document.querySelector(".hoja-blanca").scrollTop = 1e6'); mirar('balance-abajo')
        if g.inner_text('#fecha') == antes: fallas.append(f'{aqui}: no pasó la semana')
        tocar(g, '[data-a=seguirSemana]'); g.wait_for_timeout(700)
        for n in range(12):
            if not g.locator('#papeles').count(): break
            mirar(f'aviso{n}'); tocar(g, '#papeles .aviso-opciones button'); g.wait_for_timeout(500)
        if g.locator('#papeles').count() or not g.locator('[data-a=avanzar]').count(): fallas.append(f'{aqui}: no llegó a la semana nueva')
        mirar('semana-nueva')
        tocar(g, '[data-a=frenos]'); g.wait_for_timeout(500); mirar('que-frena'); tocar(g, '[data-a=sacarPapel]')
        antes = g.inner_text('#fecha'); g.locator('[data-a=saltar]').click(); g.wait_for_selector('.las-que-pasan', timeout=30000); g.wait_for_function('document.querySelectorAll(".las-que-pasan li").length > 2 || document.querySelector("[data-a=seguirSemana]")', timeout=100000); mirar('pasando')
        g.wait_for_selector('[data-a=seguirSemana]', timeout=200000); g.wait_for_function('!document.body.classList.contains("ocupado")', timeout=60000); g.wait_for_timeout(800); mirar('varias')
        if g.inner_text('#fecha') == antes: fallas.append(f'{aqui}: no pasaron las semanas')
        if not g.locator('.por-que-freno').count(): fallas.append(f'{aqui}: no dice por qué frenó')

    for ancho, alto in [t for t in TAMANOS if len(sys.argv) < 3 or t[0] == int(sys.argv[2])]:
        for caso in ('ayudante', 'principalConTorneo'): g = abrir(ancho, alto, caso); recorrer(g, f'{ancho}x{alto}-{caso}'); g.close()
    for caso in CASOS: g = abrir(393, 873, caso); recorrer(g, caso); g.close()

    # lo que se decide, de ayudante
    g = abrir(393, 873, 'torneo'); quedan = lambda: g.inner_text('.acciones p'); esperar('empieza con sus acciones', '8 de 8' in quedan())
    tocar(g, '[data-a^="casillero:charlas"]'); esperar('marca la charla y gasta una', g.locator('.grilla .marcado').count() == 1 and '7 de 8' in quedan() and g.locator('.acciones .usada').count() == 1)
    tocar(g, '[data-a^="casillero:charlas"]'); esperar('y se borra', g.locator('.grilla .marcado').count() == 0 and '8 de 8' in quedan())
    tocar(g, '.casillero.no'); esperar('lo que no se puede dice por qué', 'edad' in g.inner_text('#aviso'))
    tocar(g, '[data-a="redes:1"]'); tocar(g, '[data-a="redes:1"]'); esperar('dos publicaciones', g.inner_text('.contador b') == '2' and '6 de 8' in quedan()); tocar(g, '[data-a="redes:-1"]'); esperar('saca una', g.inner_text('.contador b') == '1')
    marcados = g.locator('.grilla .marcado').count(); tocar(g, '.nota-pegada li button'); esperar('hace lo que dice el consejo', g.locator('.nota-pegada li.hecho').count() == 1)
    tocar(g, '[data-a="hoja:torneos"]'); tocar(g, '.torneo'); esperar('va al torneo', g.get_attribute('.torneo', 'aria-pressed') == 'true' and '$ 0' not in g.inner_text('.total'))
    capturas and g.screenshot(path=f'{capturas}/va-al-torneo.png'); tocar(g, '[data-a="hoja:semana"]'); esperar('queda en lo suyo', 'Acompañar' in g.inner_text('.lo-tuyo'))
    tocar(g, '[data-a="hoja:torneos"]'); tocar(g, '.torneo'); esperar('y se baja', g.get_attribute('.torneo', 'aria-pressed') == 'false'); g.close()

    g = abrir(1366, 768, 'principalConTorneo'); tocar(g, '[data-a="hoja:torneos"]'); esperar('el principal con torneo tiene a cuál ir', g.locator('.torneo').count() > 0); g.close()

    # «En qué se gastan»: lo que se marca ahí, y a dónde lleva cada renglón
    g = abrir(393, 873, 'familia'); quedan = lambda: g.locator('#de-cerca .papel > .acciones p').inner_text(); tocar(g, 'button.acciones'); antes = quedan()
    for accion, cuesta in (('reventa', 1), ('familia', 1), ('tmt', 2)):
        n = int(quedan().split()[2]); tocar(g, f'#de-cerca [data-a={accion}]'); esperar(f'{accion}: marca y gasta {cuesta}', int(quedan().split()[2]) == n - cuesta and g.get_attribute(f'#de-cerca [data-a={accion}]', 'aria-pressed') == 'true')
    tocar(g, '#de-cerca .volver'); esperar('lo marcado queda en lo suyo', all(t in g.inner_text('.hoja-blanca .lo-tuyo') for t in ('Vender material', 'Estar con tu familia', 'Organizar un TMT')))
    for accion in ('reventa', 'familia', 'tmt'): tocar(g, f'.hoja-blanca [data-a={accion}]')
    tocar(g, 'button.acciones'); esperar('y se saca desde la hoja', quedan() == antes); g.close()
    g = abrir(393, 873, 'conClub'); tocar(g, 'button.acciones'); tocar(g, '#de-cerca [data-a="aDonde:club"]'); esperar('lleva a Mi club', 'clubDeEntrenador' in g.inner_text('.nota-prueba')); g.close()
    g = abrir(393, 873, 'torneo'); tocar(g, 'button.acciones'); tocar(g, '#de-cerca [data-a="aDonde:torneos"]'); esperar('lleva a la hoja de torneos', g.locator('.los-torneos').count() == 1 and not g.locator('#de-cerca').is_visible())
    tocar(g, 'button.acciones'); tocar(g, '#de-cerca [data-a="aDonde:alumnos"]'); esperar('lleva a la grilla', g.locator('.grilla').count() == 1 and not g.locator('#de-cerca').is_visible()); g.close()
    g = abrir(393, 873, 'ayudante'); tocar(g, 'button.acciones'); esperar('de ayudante no hay TMT ni familia', g.locator('#de-cerca [data-a=tmt], #de-cerca [data-a=familia]').count() == 0); g.close()

    # la propuesta, de principal
    g = abrir(1366, 768, 'principal'); lapiz = g.locator('.grilla .lapiz').count(); esperar('lo propuesto está en lápiz', lapiz > 0)
    tocar(g, '.grilla .lapiz'); esperar('se pasa en limpio de a uno', g.locator('.grilla .lapiz').count() == lapiz - 1 and g.locator('.grilla .marcado').count() == 1)
    tocar(g, '[data-a=propuesta]'); esperar('o todo junto', g.locator('.grilla .lapiz').count() == 0 and 'Borrar' in g.inner_text('[data-a=propuesta]'))
    g.wait_for_timeout(500); capturas and g.screenshot(path=f'{capturas}/en-limpio.png')
    tocar(g, '[data-a=propuesta]'); esperar('y se puede borrar', g.locator('.grilla .lapiz').count() == lapiz); g.close()
    # hasta que pase algo: con todo apagado llega al máximo, y se puede frenar a mano
    g = abrir(393, 873, 'ayudante'); tocar(g, '[data-a=frenos]'); tocar(g, '[data-a="freno:importantes"]'); tocar(g, '[data-a="maximo:4"]')
    esperar('se apaga una opción y se elige el máximo', g.get_attribute('[data-a="freno:importantes"]', 'aria-checked') == 'false' and g.get_attribute('[data-a="maximo:4"]', 'aria-pressed') == 'true'); tocar(g, '[data-a=sacarPapel]')
    tocar(g, '[data-a=frenos]'); esperar('y queda elegido', g.get_attribute('[data-a="freno:importantes"]', 'aria-checked') == 'false'); tocar(g, '[data-a=sacarPapel]')
    g.locator('[data-a=saltar]').click(); g.wait_for_selector('[data-a=seguirSemana]', timeout=200000); g.wait_for_function('!document.body.classList.contains("ocupado")', timeout=60000)
    texto = g.inner_text('.hoja-blanca'); esperar('pasan varias semanas seguidas: ' + texto.split(chr(10))[0], 'PASARON' in texto.upper()); g.close()
    g = abrir(393, 873, 'ayudante'); g.locator('[data-a=saltar]').click(); g.wait_for_selector('[data-frenar]'); g.locator('[data-frenar]').click(); g.wait_for_selector('[data-a=seguirSemana]', timeout=200000)
    esperar('se frena a mano', 'Frenaste vos' in g.inner_text('.hoja-blanca') or 'Esta semana hay' in g.inner_text('.hoja-blanca')); g.close()
    navegador.close()

for f in fallas: print('FALLA', f)
print(f'\n{len(fallas)} errores'); sys.exit(bool(fallas))
