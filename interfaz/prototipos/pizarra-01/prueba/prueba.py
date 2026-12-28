"""Prueba de Pizarra 01 en Chrome. Con un servidor en la raíz del repo (python3 -m http.server 8766): python3 prueba.py [carpeta para capturas]

En 8 tamaños y con todos los casos: la pizarra, las tres pestañas de la ficha, la sesión y el plan abiertos, sin errores de consola, textos cortados, cosas encimadas ni botones chicos.
Una vez: que lo que se decide (pedidos, charla, sesión y plan) quede en la ficha y en la pizarra, y que se pueda deshacer."""
import sys
from playwright.sync_api import sync_playwright

URL = 'http://localhost:8766/interfaz/prototipos/pizarra-01/'
TAMANOS = [(320, 640), (360, 740), (393, 735), (393, 873), (844, 390), (1280, 720), (1366, 768), (1920, 1080)]
CASOS = ['ayudante', 'principal', 'problemas', 'principalConProblemas', 'meses', 'sinAlumnos']
capturas = sys.argv[1] if len(sys.argv) > 1 else None
fallas = []

REVISAR = '''() => { const x = [], caja = (e) => e.getBoundingClientRect(), quien = (e) => e.tagName + '.' + (e.className.baseVal ?? e.className) + ' "' + e.textContent.trim().slice(0, 28) + '"';
  const abierta = !document.querySelector('#de-cerca').hidden; const donde = abierta ? '.papel, .papel *, .pestanas button, .cartel-del-alumno, .cartel-del-alumno *, .volver' : '.pizarra *';
  for (const e of document.querySelectorAll(`${donde}, body > footer .puerta, body > header *`)) { const c = caja(e); if (!c.width || e.closest('svg')) continue;
    if (c.left < -1 || c.right > innerWidth + 1) x.push('se sale a los costados: ' + quien(e));
    if (!e.matches('.papel, .foto, .alumno, .pizarra h2') && !e.querySelector('.circulo, img') && e.scrollWidth > e.clientWidth + 2 && !['inline', 'inline-block'].includes(getComputedStyle(e).display)) x.push('texto cortado: ' + quien(e));
    if (e.matches('button') && (c.height < 41 || c.width < 41)) x.push('boton chico (' + Math.round(c.width) + ' x ' + Math.round(c.height) + '): ' + quien(e)); }
  const pisa = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
  const grupos = abierta ? [['.volver', 'body > header p', '.menu-boton', '.pestanas button']] : [['body > header h1', 'body > header p', '.pizarra'], ['.alumno']];
  for (const g of grupos) { const s = [...document.querySelectorAll(g.join(','))].filter((e) => caja(e).width && getComputedStyle(e).visibility !== 'hidden'); for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) if (pisa(caja(s[i]), caja(s[j])) && !(g[0] === '.alumno' && Math.abs(caja(s[i]).right - caja(s[j]).left) < 8)) x.push('se pisan: ' + quien(s[i]) + ' y ' + quien(s[j])); }
  if (abierta && pisa(caja(document.querySelector('.cartel-del-alumno')), caja(document.querySelector('.ficha')))) x.push('el cartel pisa la ficha');
  if ([...document.images].some((i) => i.complete && !i.naturalWidth)) x.push('falta una imagen');
  return [...new Set(x)]; }'''

with sync_playwright() as p:
    navegador = p.chromium.launch(executable_path='/usr/bin/google-chrome')

    def abrir(ancho, alto, caso='ayudante'):
        g = navegador.new_page(viewport={'width': ancho, 'height': alto})
        g.on('console', lambda m: fallas.append(f'{ancho}x{alto} consola: {m.text[:200]}') if m.type == 'error' else None)
        g.on('pageerror', lambda e: fallas.append(f'{ancho}x{alto} error: {e}'))
        g.goto(f'{URL}?caso={caso}'); g.wait_for_selector('.pizarra', timeout=60000); g.wait_for_timeout(400); g.add_style_tag(content='.botones-prueba { display: none !important; }')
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
        mirar('pizarra')
        if not g.locator('.alumno').count(): return
        tocar(g, '.alumno'); g.wait_for_timeout(500); mirar('semana')
        for cual in ('juego', 'estado', 'semana'): tocar(g, f'[data-a="pestana:{cual}"]'); mirar(cual)
        tocar(g, '[data-a=armar]'); tocar(g, '.lista-de-ejercicios button', 0); mirar('sesion'); tocar(g, '[data-a=armar]')
        tocar(g, '[data-a="verPlan:inicial"]'); mirar('plan'); tocar(g, '.volver'); esperar(f'{aqui}: se cierra y vuelve a la pizarra', g.locator('#de-cerca').is_hidden())

    for ancho, alto in TAMANOS:
        for caso in ('ayudante', 'principalConProblemas'): g = abrir(ancho, alto, caso); recorrer(g, f'{ancho}x{alto}-{caso}'); g.close()
    for caso in CASOS: g = abrir(393, 873, caso); recorrer(g, caso); g.close()

    # todos los de la pizarra de un principal se abren
    g = abrir(1366, 768, 'principalConProblemas'); cuantos = g.locator('.alumno').count(); vistos = set()
    for i in range(cuantos): tocar(g, '.alumno', i); vistos.add(g.inner_text('.cartel-del-alumno')); tocar(g, '.volver')
    esperar(f'se abren los {cuantos}', len(vistos) == cuantos); esperar('con todas las fotos', g.evaluate('[...document.images].every((i) => i.naturalWidth)')); g.close()

    # lo que se decide
    g = abrir(393, 873); quedan = lambda: g.inner_text('.de-arriba p'); antes = quedan(); esperar('empieza con sus acciones', '8 de 8' in antes)
    tocar(g, '[data-a=todos]'); esperar('acepta todos los pedidos', g.locator('.anotado i').count() == 0 and 'Sacar' in g.inner_text('[data-a=todos]')); tocar(g, '[data-a=todos]'); esperar('y se puede deshacer', g.locator('.anotado i').count() == 2)
    tocar(g, '.alumno'); tocar(g, '[data-a="alternar:aceptarPedidos"]'); esperar('le acepta el pedido', g.locator('.nota-pegada.aceptado').count() == 1)
    tocar(g, '[data-a="alternar:charlas"]'); esperar('anota la charla', g.get_attribute('[data-a="alternar:charlas"]', 'aria-pressed') == 'true'); tocar(g, '[data-a="alternar:psicologo"]')
    tocar(g, '[data-a=armar]')
    for i in range(3): tocar(g, '.lista-de-ejercicios button:not([aria-pressed=true])', 0)
    esperar('hasta tres ejercicios', g.locator('.lista-de-ejercicios [aria-pressed=true]').count() == 3 and g.locator('.lista-de-ejercicios button:not([aria-pressed=true]):not(:disabled)').count() == 0)
    tocar(g, '[data-a=guardarSesion]'); esperar('le arma la sesión', g.locator('.su-sesion li').count() == 3)
    tocar(g, '[data-a="verPlan:siPierde"]'); tocar(g, '[data-a="plan:siPierde:agresivo"]'); esperar('cambia el plan', 'Agresivo' in g.inner_text('[data-a="verPlan:siPierde"]') and 'Agresivo' not in g.inner_text('[data-a="verPlan:inicial"]'))
    tocar(g, '.volver'); esperar('en la pizarra queda anotado', '6 de 8' in quedan() and 'Charla +1' in g.inner_text('.alumnos'))
    g.wait_for_timeout(600); capturas and g.screenshot(path=f'{capturas}/decidido.png')
    tocar(g, '.alumno', 1); esperar('la sesión de la otra no cambió', g.locator('.su-sesion').count() == 0); tocar(g, '.volver')
    tocar(g, '.alumno >> text=Leandro'); tocar(g, '[data-a=conElGrupo]'); esperar('vuelve con el grupo', g.locator('.su-sesion').count() == 0); g.close()

    g = abrir(393, 873, 'problemas'); tocar(g, '.anotado .urgente >> nth=0'); esperar('un problema avisa en su pestaña', g.locator('.pestanas .avisa').count() == 1); g.close()
    navegador.close()

for f in fallas: print('FALLA', f)
print(f'\n{len(fallas)} errores'); sys.exit(bool(fallas))
