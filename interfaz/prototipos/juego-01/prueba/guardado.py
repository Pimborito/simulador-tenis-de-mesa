"""El guardado a mano y el menú, de punta a punta: guardar, salir con y sin guardar, cerrar el juego sin guardar y el automático.
Con un servidor en la raíz del repo (python3 -m http.server 8766): python3 guardado.py [dirección del juego]. Sale con error si algo no da."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

JUEGO = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8766/interfaz/prototipos/juego-01/'; RAIZ = JUEGO.split('interfaz/')[0]; fallas = []
CARGAR = '''async ([raiz, archivo, ranura]) => { const { crearGuardado } = await import(raiz + 'guardado/guardado.js'); const { crearAlmacenIndexedDB } = await import(raiz + 'guardado/almacen.js'); const s = crearGuardado({ almacen: crearAlmacenIndexedDB('una-vida-de-mesa-prototipos') });
  const x = await s.importar(new Uint8Array(await (await fetch(raiz + archivo)).arrayBuffer())); await s.guardarEn(ranura, x.partida ?? x); }'''
RANURAS = '''async (raiz) => { const { crearGuardado } = await import(raiz + 'guardado/guardado.js'); const { crearAlmacenIndexedDB } = await import(raiz + 'guardado/almacen.js'); const l = await crearGuardado({ almacen: crearAlmacenIndexedDB('una-vida-de-mesa-prototipos') }).listar(); return Object.fromEntries(Object.entries(l).map(([k, c]) => [k, c.resumen.semana])); }'''

def bien(nombre, da, tiene):
    print(f'{"bien" if da == tiene else "MAL "} {nombre}' + ('' if da == tiene else f': da {da} y tiene que dar {tiene}'))
    if da != tiene: fallas.append(nombre)

with sync_playwright() as p:
    navegador = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for ancho, alto in ((393, 873), (1366, 768)):
        print(f'== {ancho}x{alto}'); contexto = navegador.new_context(viewport={'width': ancho, 'height': alto}, reduced_motion='reduce'); g = contexto.new_page()
        g.on('pageerror', lambda e: fallas.append(f'error: {e}') or print('MAL ', e)); g.on('dialog', lambda d: d.accept()) # el aviso del navegador al cerrar con algo sin guardar
        def quieta(): g.wait_for_function("!document.body.matches('.ocupado, .cargando') && !document.querySelector('.tocado')", timeout=120000); g.wait_for_timeout(250)
        def tocar(que): g.locator(que).first.dispatch_event('click'); g.wait_for_timeout(60); quieta()
        ranuras = lambda: g.evaluate(RANURAS, RAIZ)
        semana = lambda: int(g.locator('.hoy span').inner_text().split('·')[0].split()[1])
        titulo = lambda: g.locator('dialog[open] h2').first.inner_text()
        def al_menu(que=None): tocar('[data-menu=abrir]'); g.wait_for_selector('dialog.del-juego[open]'); que and tocar(f'[data-menu="{que}"]')
        def avanzar(): # una semana entera desde el cuaderno, hasta volver a la habitación
            al_menu('ir:cuaderno'); g.wait_for_selector('[data-a=avanzar]'); tocar('[data-a=avanzar]')
            for _ in range(400):
                if g.locator('.cosa.cuaderno').count(): break
                sigue = next((x for x in map(g.locator, ('#papeles [data-a^="contestar"]:visible', '[data-a=verTodo]:visible', '[data-a=seguir]:visible')) if x.count()), None) # los avisos van encima
                if sigue: sigue.evaluate_all('x => x.at(-1)?.click()') # puede irse justo antes del toque
                g.wait_for_timeout(150)
            g.wait_for_selector('.cosa.cuaderno'); quieta()
        def entrar(): tocar('.papel[data-a="abrir:1"]')

        g.goto(JUEGO); g.wait_for_selector('.vida', timeout=120000); g.evaluate(CARGAR, [RAIZ, 'interfaz/prototipos/comun/prueba/partidas/carrera.gz', 'manual1']); g.goto(JUEGO); g.wait_for_selector('.vida:not(.nueva)', timeout=120000); quieta(); entrar(); g.wait_for_selector('.cosa.cuaderno'); quieta(); s0 = semana()
        al_menu(); bien('recién entrado no hay nada para guardar', g.locator('dialog .oro').is_disabled(), True); tocar('[data-menu=cerrar]')
        avanzar(); bien('avanza una semana', semana(), s0 + 1); bien('lo guardado no cambia y queda la de rescate', ranuras(), {'manual1': s0, 'rescate1': s0 + 1})
        al_menu('salir'); bien('al salir pregunta', titulo(), 'Tenés cosas sin guardar'); tocar('[data-menu=cerrar]'); bien('seguir jugando se queda', g.locator('.cosa.cuaderno').count(), 1)
        g.go_back(); g.wait_for_timeout(600); quieta(); bien('volver atrás también pregunta', g.locator('dialog.del-juego[open]').count() and titulo(), 'Tenés cosas sin guardar')
        tocar('[data-menu=salirSinGuardar]'); g.wait_for_selector('.vida'); quieta(); bien('salir sin guardar borra la de rescate', ranuras(), {'manual1': s0}); entrar(); g.wait_for_selector('.cosa.cuaderno'); quieta(); bien('y se vuelve a lo guardado', semana(), s0)
        avanzar(); al_menu('guardar'); bien('guardar guarda', ranuras(), {'manual1': s0 + 1}); bien('y lo dice', g.locator('dialog .oro').is_disabled(), True); tocar('[data-menu=cerrar]')
        avanzar(); g.goto(JUEGO + '?pantalla=laptop&vida=1'); g.wait_for_selector('dialog[open]', timeout=120000); quieta(); bien('si se cerró sin guardar, pregunta desde dónde', 'tenía cosas sin guardar' in titulo(), True)
        tocar('[data-a="retomar:1"]'); g.wait_for_selector('.cosa.cuaderno'); quieta(); bien('desde donde estaba', semana(), s0 + 2); bien('sigue sin guardar', ranuras(), {'manual1': s0 + 1, 'rescate1': s0 + 2})
        g.goto(JUEGO); g.wait_for_selector('.vida', timeout=120000); quieta(); entrar(); tocar('[data-a="desdeLoGuardado:1"]'); g.wait_for_selector('.cosa.cuaderno'); quieta(); bien('desde lo guardado', semana(), s0 + 1); bien('y la de rescate se va', ranuras(), {'manual1': s0 + 1})
        al_menu('ir:club'); tocar('[data-a="abrir:profe"]'); tocar('[data-a=dejarClases]'); al_menu('salir'); tocar('[data-menu=guardarYSalir]'); g.wait_for_selector('.vida'); quieta(); entrar(); g.wait_for_selector('.cosa.cuaderno'); quieta(); al_menu('ir:club'); tocar('[data-a="abrir:profe"]'); bien('guardar y salir guarda lo cambiado', g.locator('[data-a=pedirClases]').count(), 1)
        al_menu('ajustes'); tocar('[data-menu="automatico:mes"]'); bien('elige el automático', g.locator('[data-menu="automatico:mes"]').get_attribute('aria-current'), 'true'); tocar('[data-menu=abrir]'); tocar('[data-menu="ir:habitacion"]'); s1 = semana()
        for _ in range(4): avanzar()
        bien('cada mes guarda solo', ranuras(), {'manual1': s1 + 4}); contexto.close()
    navegador.close()
print('\n'.join(dict.fromkeys(fallas))); print(f'{len(set(fallas))} fallas'); sys.exit(bool(fallas))
