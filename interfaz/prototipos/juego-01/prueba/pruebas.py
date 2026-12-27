"""El panel de pruebas: se abre con la llave, cada situación arranca y las vidas de la mesa no se tocan.
Con un servidor en la raíz del repo (python3 -m http.server 8766): CLAVE=... python3 pruebas.py [dirección del juego] [carpeta para capturas]. Sin CLAVE no prueba la clave: activa el panel a mano. Sale con error si algo no da."""
import os, sys
from playwright.sync_api import sync_playwright

JUEGO = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8766/interfaz/prototipos/juego-01/'; RAIZ = JUEGO.split('interfaz/')[0]; CAPTURAS = sys.argv[2] if len(sys.argv) > 2 else None; CLAVE = os.environ.get('CLAVE'); fallas = []
ABRIR = '''const { crearGuardado } = await import(raiz + 'guardado/guardado.js'); const { crearAlmacenIndexedDB } = await import(raiz + 'guardado/almacen.js'); const s = crearGuardado({ almacen: crearAlmacenIndexedDB('una-vida-de-mesa-prototipos') });'''
CARGAR = 'async ([raiz, archivo, ranura]) => { ' + ABRIR + ' const x = await s.importar(new Uint8Array(await (await fetch(raiz + archivo)).arrayBuffer())); await s.guardarEn(ranura, x.partida ?? x); }'
RANURAS = 'async (raiz) => { ' + ABRIR + ' return Object.fromEntries(Object.entries(await s.listar()).map(([r, c]) => [r, JSON.stringify([c.resumen.nombre, c.resumen.semana, c.fecha])])); }'
REVISAR = '''() => { const d = document.querySelector('dialog[open]'), p = d.getBoundingClientRect(), x = []; if (p.left < 0 || p.right > innerWidth || p.top < 0 || p.bottom > innerHeight) x.push('el papel se sale');
  if (d.scrollWidth > d.clientWidth) x.push('se corre a los costados'); for (const b of d.querySelectorAll('button, input')) if (b.getBoundingClientRect().height < 44) x.push('botón chico: ' + b.textContent); return x; }'''

def bien(nombre, da, tiene=True):
    print(f'{"bien" if da == tiene else "MAL "} {nombre}' + ('' if da == tiene else f': da {da} y tiene que dar {tiene}'))
    if da != tiene: fallas.append(nombre)

with sync_playwright() as p:
    navegador = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for ancho, alto in ((393, 873), (1366, 768)):
        print(f'== {ancho}x{alto}'); g = navegador.new_context(viewport={'width': ancho, 'height': alto}, reduced_motion='reduce').new_page()
        g.on('pageerror', lambda e: fallas.append(f'error: {e}') or print('MAL ', e)); g.on('dialog', lambda d: d.accept())
        def quieta(): g.wait_for_function("!document.body.matches('.ocupado, .cargando') && !document.querySelector('.tocado, .trabajando')", timeout=120000); g.wait_for_timeout(250)
        def tocar(que): g.locator(que).first.dispatch_event('click'); g.wait_for_timeout(60); quieta()
        def foto(nombre): CAPTURAS and g.screenshot(path=f'{CAPTURAS}/{ancho}-{nombre}.png')
        titulo = lambda: g.locator('dialog[open] h2').first.inner_text().upper()
        def revisar(donde): fallas.extend(f'{ancho} {donde}: {x}' for x in g.evaluate(REVISAR))
        ranuras = lambda: g.evaluate(RANURAS, RAIZ)
        g.goto(JUEGO); g.wait_for_selector('.vida', timeout=120000); g.evaluate(CARGAR, [RAIZ, 'interfaz/prototipos/comun/prueba/partidas/carrera.gz', 'manual1']); g.goto(JUEGO); g.wait_for_selector('.vida:not(.nueva)', timeout=120000); quieta(); antes = ranuras()

        tocar('[data-a=ajustes]'); foto('ajustes'); bien('en Ajustes no se nombra', 'prueba' in g.locator('dialog[open]').inner_text().lower(), False)
        for _ in range(6): g.locator('[data-llave]').click()
        bien('con seis toques no pasa nada', titulo(), 'AJUSTES'); g.locator('[data-llave]').click(); bien('con siete pide la clave', titulo(), 'CLAVE'); foto('clave'); revisar('clave')
        g.fill('[name=clave]', 'cualquiera'); g.keyboard.press('Enter'); g.wait_for_timeout(200); bien('con otra clave no entra', g.inner_text('.de-pruebas .mal'), 'No es esa.')
        if CLAVE: g.fill('[name=clave]', f' {CLAVE.upper()} '); g.keyboard.press('Enter'); g.wait_for_timeout(300); quieta()
        else: g.evaluate("async () => { const t = await (await fetch('../comun/situaciones/llave.js')).text(); localStorage.setItem('una-vida-de-mesa:pruebas', t.match(/HUELLA = '([0-9a-f]+)'/)[1]); }"); tocar('[data-prueba=cerrar]'); tocar('[data-a=ajustes]'); tocar('[data-llave]')
        bien('entra al panel', titulo(), 'PRUEBAS'); foto('panel'); revisar('panel')

        claves = g.eval_on_selector_all('[data-prueba^="situacion:"]', 'x => x.map(b => b.dataset.prueba)')
        for i, clave in enumerate(claves):
            if i: tocar('[data-menu=abrir]'); tocar('[data-menu=ajustes]'); tocar('[data-llave]')
            tocar(f'[data-prueba="{clave}"]'); g.wait_for_selector('.cosa.cuaderno', timeout=60000); quieta(); bien(f'abre {clave[10:]}: {g.locator(".persona").inner_text()!r}', 'vida=4' in g.url and not g.locator('dialog[open]').count()); foto(clave[10:])
        tocar('[data-menu=abrir]'); bien('el menú dice que es de prueba', 'De prueba' in g.locator('.menu-arriba').inner_text()); foto('menu'); tocar('[data-menu="ir:laptop"]'); g.wait_for_selector('[data-a^="pestana"]'); quieta()
        tocar('[data-menu=abrir]'); tocar('[data-menu=salir]'); g.wait_for_selector('.vida'); quieta(); bien('en la mesa no aparece', g.locator('.vida:not(.nueva)').count(), 1); despues = ranuras(); bien('la vida de la mesa quedó igual', despues.get('manual1'), antes['manual1'])
        tocar('[data-a=ajustes]'); tocar('[data-llave]'); bien('ofrece seguir la de prueba', g.locator('[data-prueba=seguir]').count(), 1); tocar('[data-prueba=seguir]'); g.wait_for_selector('.cosa.cuaderno'); quieta(); bien('y la sigue', 'vida=4' in g.url)
        tocar('[data-menu=abrir]'); tocar('[data-menu=ajustes]'); tocar('[data-llave]'); tocar('[data-prueba="copia:1"]'); g.wait_for_selector('.cosa.cuaderno'); quieta(); bien('copia una vida de la mesa', '17 años' in g.locator('.persona').inner_text() and 'vida=4' in g.url); bien('sin tocarla', ranuras().get('manual1'), antes['manual1'])
        tocar('[data-menu=abrir]'); tocar('[data-menu=ajustes]'); tocar('[data-llave]'); tocar('[data-prueba=apagar]'); tocar('[data-menu=abrir]'); tocar('[data-menu=ajustes]'); tocar('[data-llave]'); bien('apagadas, un toque no abre nada', titulo(), 'AJUSTES'); g.context.close()
    navegador.close()
print('\n'.join(dict.fromkeys(fallas))); print(f'{len(set(fallas))} fallas'); sys.exit(bool(fallas))
