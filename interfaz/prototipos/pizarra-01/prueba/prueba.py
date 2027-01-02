"""Prueba de Pizarra 01 en Chrome. Con un servidor en la raíz del repo (python3 -m http.server 8766): python3 prueba.py [carpeta para capturas]

En 8 tamaños y con todos los casos: la pizarra, las tres pestañas de la ficha, la sesión y el plan abiertos, la escuelita con sus fichas y la hoja «Ver chicos» con la ficha de un chico, sin errores de consola, textos cortados, cosas encimadas ni botones chicos.
Una vez: que lo que se decide (pedidos, charla, sesión y plan) quede en la ficha y en la pizarra, y que se pueda deshacer; en la escuelita, abrirla, cambiarla, cerrarla y sumar al chico; y en «Ver chicos», anotar que se va a ver a uno e invitarlo, y deshacerlo."""
import sys
from playwright.sync_api import sync_playwright

URL = 'http://localhost:8766/interfaz/prototipos/pizarra-01/'
TAMANOS = [(320, 640), (360, 740), (393, 735), (393, 873), (844, 390), (1280, 720), (1366, 768), (1920, 1080)]
CASOS = ['ayudante', 'principal', 'problemas', 'principalConProblemas', 'meses', 'sinAlumnos']
ESCUELITAS = ['sinEscuelita', 'escuelitaNueva', 'escuelitaEnMarcha', 'escuelitaLlena']
CHICOS = ['verChicos', 'verChicosDeAyudante', 'verChicosSinPlata']
capturas = sys.argv[1] if len(sys.argv) > 1 else None
fallas = []

REVISAR = '''() => { const x = [], caja = (e) => e.getBoundingClientRect(), quien = (e) => e.tagName + '.' + (e.className.baseVal ?? e.className) + ' "' + e.textContent.trim().slice(0, 28) + '"';
  const abierta = !document.querySelector('#de-cerca').hidden; const donde = abierta ? '.papel, .papel *, .pestanas button, .cartel-del-alumno, .cartel-del-alumno *, .volver' : '.pizarra *, .solapas button, .tarjeta-del-patio, .tarjeta-del-patio *';
  for (const e of document.querySelectorAll(`${donde}, body > footer .puerta, body > header *`)) { const c = caja(e); if (!c.width || e.closest('svg')) continue;
    if (c.left < -1 || c.right > innerWidth + 1) x.push('se sale a los costados: ' + quien(e));
    if (!e.matches('.papel, .foto, .alumno') && !e.querySelector('.circulo, img') && e.scrollWidth > e.clientWidth + 2 && !['inline', 'inline-block'].includes(getComputedStyle(e).display)) x.push('texto cortado: ' + quien(e));
    if (e.matches('button') && (c.height < 41 || c.width < 41)) x.push('boton chico (' + Math.round(c.width) + ' x ' + Math.round(c.height) + '): ' + quien(e)); }
  const pisa = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
  const grupos = abierta ? [['.volver', 'body > header p', '.menu-boton', '.pestanas button']] : [['body > header h1', 'body > header p', '.solapas', '.pizarra', '.el-patio', '.tarjeta-del-patio'], ['.tarjeta-del-patio', 'body > footer .puerta'], ['.alumno'], ['.chico .anotado i']];
  for (const g of grupos) { const s = [...document.querySelectorAll(g.join(','))].filter((e) => caja(e).width && getComputedStyle(e).visibility !== 'hidden'); for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) if (pisa(caja(s[i]), caja(s[j])) && !(g[0] === '.alumno' && Math.abs(caja(s[i]).right - caja(s[j]).left) < 8)) x.push('se pisan: ' + quien(s[i]) + ' y ' + quien(s[j])); }
  if (abierta && document.querySelector('.cartel-del-alumno') && pisa(caja(document.querySelector('.cartel-del-alumno')), caja(document.querySelector('.ficha')))) x.push('el cartel pisa la ficha');
  if ([...document.images].some((i) => i.complete && !i.naturalWidth)) x.push('falta una imagen');
  return [...new Set(x)]; }'''

with sync_playwright() as p:
    navegador = p.chromium.launch(executable_path='/usr/bin/google-chrome')

    def abrir(ancho, alto, caso='ayudante'):
        g = navegador.new_page(viewport={'width': ancho, 'height': alto})
        g.on('console', lambda m: fallas.append(f'{ancho}x{alto} consola: {m.text[:200]}') if m.type == 'error' else None)
        g.on('pageerror', lambda e: fallas.append(f'{ancho}x{alto} error: {e}'))
        g.goto(f'{URL}?caso={caso}'); g.wait_for_selector('.solapas', timeout=60000); g.wait_for_timeout(400); g.add_style_tag(content='.botones-prueba { display: none !important; }')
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

    def al_patio(g):
        tocar(g, '[data-a="hoja:escuelita"]'); g.wait_for_selector('canvas.el-patio', timeout=60000); g.wait_for_timeout(500)

    def recorrerLaEscuelita(g, aqui):
        def mirar(que):
            fallas.extend(f'{aqui} {que}: {x}'.replace('\n', ' ') for x in g.evaluate(REVISAR))
            if capturas: g.screenshot(path=f'{capturas}/{aqui}-{que}.png')
        al_patio(g); mirar('patio')
        for ficha in ('volante', 'talento', 'clases', 'pasaron'):
            if not g.locator(f'[data-a="abrir:{ficha}"]').count(): continue
            tocar(g, f'[data-a="abrir:{ficha}"]'); g.wait_for_timeout(500); mirar(ficha); tocar(g, '.volver')
        esperar(f'{aqui}: se cierran las fichas y sigue en el patio', g.locator('#de-cerca').is_hidden() and g.locator('canvas.el-patio').is_visible())

    def a_los_chicos(g):
        tocar(g, '[data-a="hoja:chicos"]'); g.wait_for_function('[...document.querySelectorAll("img[data-chico]")].every((i) => i.naturalWidth)', timeout=60000); g.wait_for_timeout(300)

    def recorrerLosChicos(g, aqui):
        def mirar(que):
            fallas.extend(f'{aqui} {que}: {x}'.replace('\n', ' ') for x in g.evaluate(REVISAR))
            if capturas: g.screenshot(path=f'{capturas}/{aqui}-{que}.png')
        a_los_chicos(g); mirar('chicos')
        g.evaluate('document.querySelector(".pizarra").scrollTo(0, 99999)'); mirar('chicos-abajo'); g.evaluate('document.querySelector(".pizarra").scrollTo(0, 0)')
        for n in (0, 1): tocar(g, '.chico', n); g.wait_for_timeout(500); mirar(f'chico-{n}'); tocar(g, '.volver')
        esperar(f'{aqui}: se cierra la ficha y sigue en los chicos', g.locator('#de-cerca').is_hidden() and g.locator('.chico').count() > 0)

    for ancho, alto in TAMANOS:
        for caso in CHICOS: g = abrir(ancho, alto, caso); recorrerLosChicos(g, f'{ancho}x{alto}-{caso}'); g.close()
    for ancho, alto in TAMANOS:
        for caso in ESCUELITAS: g = abrir(ancho, alto, caso); recorrerLaEscuelita(g, f'{ancho}x{alto}-{caso}'); g.close()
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
    # la escuelita: lo que se hace en el momento
    g = abrir(393, 873, 'sinEscuelita'); al_patio(g); tocar(g, '[data-a="abrir:volante"]')
    g.locator('[data-campo=nombre]').fill('Los Tigres del barrio'); tocar(g, '[data-a="dias:2"]'); esperar('el volante se escribe solo', 'Los Tigres del barrio' in g.inner_text('.volante') and '2 días' in g.inner_text('.volante'))
    tocar(g, '[data-a=abrirEscuelita]'); g.wait_for_selector('canvas.el-patio'); esperar('la abre', 'LOS TIGRES DEL BARRIO' in g.inner_text('.tarjeta-del-patio').upper())
    tocar(g, '[data-a="abrir:clases"]'); tocar(g, '[data-a="cambiarDias:3"]'); g.wait_for_timeout(300); tocar(g, '.volver'); esperar('cambia los días', '3 días' in g.inner_text('.tarjeta-del-patio'))
    tocar(g, '[data-a="abrir:clases"]'); tocar(g, '[data-a=confirmar]'); tocar(g, '[data-a=cerrarEscuelita]'); g.wait_for_timeout(300); esperar('la cierra', g.locator('[data-a="abrir:volante"]').count() == 1); g.close()
    g = abrir(393, 873, 'escuelitaLlena'); al_patio(g); tocar(g, '[data-a="abrir:talento"]'); nombre = g.inner_text('.polaroid figcaption').split()[0]; tocar(g, '[data-a^=sumarTalento]'); g.wait_for_timeout(300)
    esperar('suma al chico', g.locator('[data-a="abrir:talento"]').count() == 0); tocar(g, '[data-a="hoja:alumnos"]'); esperar('y aparece en la pizarra', nombre in g.inner_text('.alumnos')); g.close()
    # ver chicos: lo que se anota queda y se puede deshacer
    g = abrir(393, 873, 'verChicos'); a_los_chicos(g); cuantas = lambda: g.inner_text('.de-arriba p'); antes = cuantas(); tocar(g, '.chico', 1); nombre = g.inner_text('.cartel-del-alumno b')
    tocar(g, '[data-a^="mirar:"]'); esperar('anota que lo va a ver', g.get_attribute('[data-a^="mirar:"]', 'aria-pressed') == 'true'); tocar(g, '[data-a^="invitar:"]'); esperar('anota la invitación', g.get_attribute('[data-a^="invitar:"]', 'aria-pressed') == 'true')
    tocar(g, '.volver'); esperar('queda en la pizarra y gasta dos acciones', g.locator('.chico .anotado .hecho').count() == 2 and cuantas() != antes)
    tocar(g, '.chico', 1); esperar('es el mismo', g.inner_text('.cartel-del-alumno b') == nombre); tocar(g, '[data-a^="mirar:"]'); tocar(g, '[data-a^="invitar:"]'); tocar(g, '.volver'); esperar('y se puede deshacer', g.locator('.chico .anotado .hecho').count() == 0 and cuantas() == antes); g.close()
    g = abrir(393, 873, 'verChicosDeAyudante'); a_los_chicos(g); tocar(g, '.chico'); esperar('de ayudante no se puede invitar', g.locator('[data-a^="invitar:"]').count() == 0 and 'entrenador principal' in g.inner_text('.papel')); g.close()
    navegador.close()

for f in fallas: print('FALLA', f)
print(f'\n{len(fallas)} errores'); sys.exit(bool(fallas))
