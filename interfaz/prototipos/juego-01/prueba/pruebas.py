"""El panel de pruebas: se abre con la llave, cada situación arranca, se puede cambiar, adelantar y provocar, y las vidas de la mesa no se tocan.
Con un servidor en la raíz del repo (python3 -m http.server 8766): CLAVE=... python3 pruebas.py [dirección del juego] [carpeta para capturas]. Sin CLAVE no prueba la clave: activa el panel a mano. Sale con error si algo no da."""
import os, sys
from playwright.sync_api import sync_playwright

JUEGO = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8766/interfaz/prototipos/juego-01/'; RAIZ = JUEGO.split('interfaz/')[0]; CAPTURAS = sys.argv[2] if len(sys.argv) > 2 else None; CLAVE = os.environ.get('CLAVE'); fallas = []
ABRIR = '''const { crearGuardado } = await import(raiz + 'guardado/guardado.js'); const { crearAlmacenIndexedDB } = await import(raiz + 'guardado/almacen.js'); const s = crearGuardado({ almacen: crearAlmacenIndexedDB('una-vida-de-mesa-prototipos') });'''
CARGAR = 'async ([raiz, archivo, ranura]) => { ' + ABRIR + ' const x = await s.importar(new Uint8Array(await (await fetch(raiz + archivo)).arrayBuffer())); await s.guardarEn(ranura, x.partida ?? x); }'
RANURAS = 'async (raiz) => { ' + ABRIR + ' return Object.fromEntries(Object.entries(await s.listar()).map(([r, c]) => [r, JSON.stringify([c.resumen.nombre, c.resumen.semana, c.fecha])])); }'
REVISAR = '''() => { const d = document.querySelector('dialog[open]'), p = d.getBoundingClientRect(), x = []; if (p.left < 0 || p.right > innerWidth || p.top < 0 || p.bottom > innerHeight) x.push('el papel se sale');
  if (d.scrollWidth > d.clientWidth) x.push('se corre a los costados'); for (const b of d.querySelectorAll('button, input, select, summary')) { const { height } = b.getBoundingClientRect(); if (height && height < 43.5) x.push('botón chico: ' + b.textContent); if (b.scrollWidth > b.clientWidth + 1 && !b.matches('input, select')) x.push('texto cortado: ' + b.textContent); } return x; }'''

# Lo que está puesto en todas las pantallas (el menú, los carteles y este panel) no puede vestir nada de ellas: cada regla empieza por lo suyo.
SUELTOS = '''() => { const mal = []; const mirar = (reglas) => { for (const r of reglas) if (r.cssRules?.length) mirar(r.cssRules); else for (const s of r.selectorText?.split(/,(?![^(]*\\))/) ?? []) if (!/^\\s*(dialog)?(\\.de-pruebas|\\.de-papel|\\.del-juego|\\.menu-|\\[data-llave\\])/.test(s)) mal.push(s.trim()); };
  for (const h of document.styleSheets) if (/(cartel|menu|panel)\\.css/.test(h.href)) mirar(h.cssRules); return mal; }'''
DE_ENTRENADOR = ('ayudante', 'principal', 'clubPropio')
def bien(nombre, da, tiene=True):
    print(f'{"bien" if da == tiene else "MAL "} {nombre}' + ('' if da == tiene else f': da {da} y tiene que dar {tiene}'))
    if da != tiene: fallas.append(nombre)

with sync_playwright() as p:
    navegador = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for ancho, alto in ((393, 873), (1366, 768), (320, 640), (844, 390)):
        print(f'== {ancho}x{alto}'); g = navegador.new_context(viewport={'width': ancho, 'height': alto}, reduced_motion='reduce').new_page()
        g.on('pageerror', lambda e: fallas.append(f'error: {e}') or print('MAL ', e)); g.on('dialog', lambda d: d.accept())
        def quieta(): g.wait_for_function("!document.body.matches('.ocupado, .cargando') && !document.querySelector('.tocado, .trabajando')", timeout=120000); g.wait_for_timeout(250)
        def tocar(que): g.locator(que).first.dispatch_event('click'); g.wait_for_timeout(60); quieta()
        def foto(nombre): CAPTURAS and g.screenshot(path=f'{CAPTURAS}/{ancho}-{nombre}.png')
        titulo = lambda: g.locator('dialog[open] h2').first.inner_text().upper()
        def revisar(donde): fallas.extend(f'{ancho} {donde}: {x}' for x in g.evaluate(REVISAR))
        ranuras = lambda: g.evaluate(RANURAS, RAIZ)
        g.goto(JUEGO); g.wait_for_selector('.vida', timeout=120000); g.evaluate(CARGAR, [RAIZ, 'interfaz/prototipos/comun/prueba/partidas/carrera.gz', 'manual1']); g.goto(JUEGO); g.wait_for_selector('.vida:not(.nueva)', timeout=120000); quieta(); antes = ranuras()

        bien('los estilos fijos no tocan las pantallas', g.evaluate(SUELTOS), [])
        tocar('[data-a=ajustes]'); foto('ajustes'); bien('en Ajustes no se nombra', 'prueba' in g.locator('dialog[open]').inner_text().lower(), False)
        for _ in range(6): g.locator('[data-llave]').click()
        bien('con seis toques no pasa nada', titulo(), 'AJUSTES'); g.locator('[data-llave]').click(); bien('con siete pide la clave', titulo(), 'CLAVE'); foto('clave'); revisar('clave')
        g.fill('[name=clave]', 'cualquiera'); g.keyboard.press('Enter'); g.wait_for_timeout(200); bien('con otra clave no entra', g.inner_text('.de-pruebas .mal'), 'No es esa.')
        if CLAVE: g.fill('[name=clave]', f' {CLAVE.upper()} '); g.keyboard.press('Enter'); g.wait_for_timeout(300); quieta()
        else: g.evaluate("async () => { const t = await (await fetch('../comun/situaciones/llave.js')).text(); localStorage.setItem('una-vida-de-mesa:pruebas', t.match(/HUELLA = '([0-9a-f]+)'/)[1]); }"); tocar('[data-prueba=cerrar]'); tocar('[data-a=ajustes]'); tocar('[data-llave]')
        bien('entra al panel', titulo(), 'PRUEBAS'); foto('panel'); revisar('panel')

        def al_panel(solapa): # desde una pantalla de la vida de prueba
            if not g.locator('.de-pruebas[open]').count(): tocar('[data-menu=abrir]'); tocar('dialog[open] [data-llave]')
            tocar(f'[data-prueba="solapa:{solapa}"]')
        claves = g.eval_on_selector_all('[data-prueba^="situacion"]:not(:disabled)', 'x => x.map(b => b.dataset.prueba)'); de_entrenador = [c for c in claves if c.split(':')[1] in DE_ENTRENADOR]; claves = [c for c in claves if c not in de_entrenador]
        bien('están todas las situaciones de jugador', len(claves) >= 14); bien('las de entrenador se abren', len(de_entrenador), 3); bien('solo la del final espera su pantalla', g.locator('.de-pruebas .caso:disabled').count(), 1)
        claves = de_entrenador + claves if (ancho, alto) in ((393, 873), (1366, 768)) else claves[:1] # las de jugador al final: lo que sigue se prueba sobre una
        for i, clave in enumerate(claves):
            if i: al_panel('empezar')
            casa = '[data-a=tablilla]' if clave in de_entrenador else '.cosa.cuaderno'; tocar(f'[data-prueba="{clave}"]'); g.wait_for_selector(casa, timeout=60000); quieta(); bien(f'abre {clave.split(":")[1]}: {g.locator(".persona").inner_text()!r}', 'vida=4' in g.url and not g.locator('dialog[open]').count()); foto(clave.split(':')[1])

        # Cambiar
        def dato(clave): return g.locator(f'[data-prueba="abrir:{clave}"] b').inner_text()
        def cambiar(clave, **campos):
            if not g.locator(f'[data-forma="cambiar:{clave}"]').count(): tocar(f'[data-prueba="abrir:{clave}"]')
            for campo, valor in campos.items():
                x = g.locator(f'.cambio [name={campo}]'); x.select_option(valor) if x.evaluate('e => e.matches("select")') else x.fill(str(valor))
            g.locator('.cambio .oro').click(); g.wait_for_timeout(60); quieta()
        al_panel('cambiar'); revisar('cambiar'); foto('cambiar')
        for campo in g.eval_on_selector_all('[data-prueba^="abrir:"]', 'x => x.map((b) => b.dataset.prueba)'): tocar(f'[data-prueba="{campo}"]'); revisar(campo)
        cambiar('edad', valor=17); cambiar('plata', valor=2345678); bien('cambia la edad y la plata', [dato('edad'), dato('plata')], ['17', '$ 2.345.678']); bien('y lo dice', 'Cambiado' in g.inner_text('.dicho'))
        cambiar('atributo:saque', valor=61); bien('cambia un atributo', dato('atributo:saque'), '61'); cambiar('lesion', zona='hombro', gravedad='grave', semanas=9); bien('lo lesiona', dato('lesion'), 'Hombro, 9 semanas'); foto('lesionado')
        tocar('[data-prueba="abrir:lesion"]'); tocar('[data-prueba=sanar]'); bien('y lo sana', dato('lesion'), 'Ninguna')
        tocar('[data-prueba="abrir:club"]'); otro, nombre = g.eval_on_selector('.cambio select', 'e => { const o = [...e.options].find((x) => !x.selected); return [o.value, o.text]; }'); cambiar('club', valor=otro); bien('lo cambia de club', dato('club'), nombre)
        g.evaluate("() => document.querySelector('.de-pruebas').addEventListener('invalid', (e) => { window.invalido = e.target.name; }, { capture: true })"); tocar('[data-prueba="abrir:nivel"]'); g.fill('.cambio [name=valor]', '400'); g.locator('.cambio .oro').click(); bien('no deja pasarse de los límites', g.evaluate('window.invalido'), 'valor')
        tocar('[data-prueba=cerrar]'); bien('al cerrar, la habitación ya muestra lo nuevo', '17 años' in g.inner_text('.persona') and nombre in g.inner_text('.persona') and '2.345.678' in g.inner_text('#saldo') and not g.locator('dialog[open]').count()); foto('cambiada')

        # Adelantar
        semana = lambda: g.evaluate(r"() => [...document.querySelectorAll('.de-pruebas p')].map((p) => p.textContent.match(/por la semana (\d+) de (\d+)/)).find(Boolean).slice(1).map(Number)")
        al_panel('adelantar'); revisar('adelantar'); foto('adelantar'); cuando = g.inner_text('[data-prueba="hasta:ligaEquipos"] small'); tocar('[data-prueba="hasta:ligaEquipos"]'); s1 = semana(); bien('llega a la fecha de la Liga', f'Semana {s1[0]} ' in cuando)
        g.fill('[name=anio]', str(s1[1] + 2)); g.locator('[data-forma=semana] button').click(); g.wait_for_function("document.querySelector('.faltan')?.textContent.includes('Falta')", timeout=60000); revisar('andando'); foto('andando'); g.locator('[data-prueba=cortar]').dispatch_event('click'); quieta()
        s2 = semana(); bien('se corta donde uno quiere', 0 < (s2[1] - s1[1]) * 52 + s2[0] - s1[0] < 8); foto('cortado'); tocar('[data-prueba=cerrar]'); bien('y la habitación queda en esa semana', f'Semana {s2[0]} ' in g.inner_text('.hoy'))

        # Provocar
        al_panel('provocar'); revisar('provocar'); foto('provocar'); g.fill('.buscar', 'VIRAL'); bien('busca sin importar cómo se escribe', g.locator('.de-pruebas section .caso:visible').count(), 1); g.fill('.buscar', 'zzz'); bien('y dice si no hay nada', g.locator('.nada').is_visible()); g.fill('.buscar', ''); bien('los que no se pueden dicen por qué', g.eval_on_selector_all('.de-pruebas details .caso', 'x => x.length > 5 && x.every((b) => Boolean(b.disabled && b.querySelector("small")))'))
        tocar('[data-prueba="sale:momentoViral"]'); bien('queda elegido', 'viral' in g.inner_text('.va-a-salir').lower()); revisar('elegido'); foto('elegido'); tocar('[data-prueba="sale:"]'); bien('se puede arrepentir', g.locator('.va-a-salir').count(), 0); tocar('[data-prueba="sale:momentoViral"]'); tocar('[data-prueba=jugarla]'); g.wait_for_selector('[data-a=avanzar]'); tocar('[data-a=avanzar]'); vistos = ''
        for _ in range(400):
            if g.locator('.cosa.cuaderno').count(): break
            vistos += (g.text_content('#papeles') or '').lower() if g.locator('#papeles').count() else ''
            sigue = next((x for x in map(g.locator, ('#papeles [data-a^="contestar"]:visible', '[data-a=verTodo]:visible', '[data-a=seguir]:visible')) if x.count()), None) # como en guardado.py
            if sigue: sigue.evaluate_all('x => x.at(-1)?.click()')
            g.wait_for_timeout(150)
        quieta(); bien('sale al terminar la semana', 'viral' in vistos)

        tocar('[data-menu=abrir]'); bien('el menú dice que es de prueba', 'De prueba' in g.locator('.menu-arriba').inner_text()); foto('menu'); tocar('[data-menu="ir:laptop"]'); g.wait_for_selector('[data-a^="pestana"]'); quieta()
        tocar('[data-menu=abrir]'); tocar('[data-menu=salir]'); g.wait_for_selector('.vida'); quieta(); bien('en la mesa no aparece', g.locator('.vida:not(.nueva)').count(), 1); despues = ranuras(); bien('la vida de la mesa quedó igual', despues.get('manual1'), antes['manual1'])
        tocar('[data-a=ajustes]'); tocar('[data-llave]'); bien('ofrece seguir la de prueba', g.locator('[data-prueba=seguir]').count(), 1); tocar('[data-prueba=seguir]'); g.wait_for_selector('.cosa.cuaderno'); quieta(); bien('y la sigue', 'vida=4' in g.url)
        al_panel('empezar'); tocar('[data-prueba="copia:1"]'); g.wait_for_selector('.cosa.cuaderno'); quieta(); bien('copia una vida de la mesa', '17 años' in g.locator('.persona').inner_text() and 'vida=4' in g.url); bien('sin tocarla', ranuras().get('manual1'), antes['manual1'])
        al_panel('empezar'); tocar('[data-prueba=apagar]'); tocar('[data-menu=abrir]'); bien('apagadas, el menú no las nombra', g.locator('dialog[open] [data-llave]').count(), 0); tocar('[data-menu=cerrar]'); tocar('[data-menu=abrir]'); tocar('[data-menu=ajustes]'); tocar('[data-llave]'); bien('apagadas, un toque no abre nada', titulo(), 'AJUSTES'); g.context.close()
    navegador.close()
print('\n'.join(dict.fromkeys(fallas))); print(f'{len(set(fallas))} fallas'); sys.exit(bool(fallas))
