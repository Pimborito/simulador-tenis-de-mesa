"""Juega partidos en Partido 01 con un navegador de verdad y compara lo que se ve con lo que dice la API.

Desde la raíz del repo: `python3 -m http.server 8766` y, en otra terminal, `python3 interfaz/prototipos/partido-01/prueba/prueba.py [carpeta de capturas]`.
Necesita Playwright y Chrome (la ruta va en la variable CHROME). Tiene que terminar con "0 errores".
"""
import os
import sys
from playwright.sync_api import sync_playwright

URL = 'http://localhost:8766/interfaz/prototipos/partido-01/'
CAPTURAS = sys.argv[1] if len(sys.argv) > 1 else None
TAMANOS = [('celular', 390, 844), ('poco', 393, 750), ('chico', 320, 640), ('pc', 1280, 800), ('pc-bajo', 1366, 660), ('pc-grande', 1920, 1000)]
errores = []

# Se guarda lo que contesta el motor para compararlo con la pantalla.
ESPIA = """(() => { const O = Worker; window.respuestas = []; window.Worker = class extends O { constructor(...a) { super(...a); this.addEventListener('message', (e) => { const r = e.data.respuesta; if (r?.estado?.freno || r?.partidoTerminado) window.ultima = r; if (r?.partidoTerminado) window.respuestas.push(r.partidoTerminado); }) } } })()"""

DESBORDES = """() => {
  const malos = [], ancho = innerWidth
  if (document.documentElement.scrollWidth > ancho || document.documentElement.scrollHeight > innerHeight + 1) malos.push('la página se va de la pantalla')
  for (const x of document.querySelectorAll('.golpe, .plan, .oro, .etiqueta, .situacion p, .final p, .cartel, .numeros, blockquote, td, .renglon')) {
    const r = x.getBoundingClientRect()
    if (!r.width || getComputedStyle(x).visibility === 'hidden') continue
    if (r.left < -1 || r.right > ancho + 1) malos.push((x.className || x.tagName) + ' fuera de ancho: ' + x.textContent.slice(0, 40))
    if (x.scrollWidth > x.clientWidth + 2 && getComputedStyle(x).display !== 'inline') malos.push((x.className || x.tagName) + ' texto cortado: ' + x.textContent.slice(0, 40))
  }
  const cancha = document.querySelector('.cancha').getBoundingClientRect()
  if (cancha.height > 60) for (const f of document.querySelectorAll('.ficha .goma')) { const r = f.getBoundingClientRect(); if (r.right < cancha.left + 4 || r.left > cancha.right - 4 || r.bottom < cancha.top + 8 || r.top > cancha.bottom - 8) malos.push('una paleta quedó fuera de la cancha') }
  if (document.querySelector('.eligiendo')) for (const t of document.querySelectorAll('.toque polygon')) { const r = t.getBoundingClientRect(); if (r.width < 44 || r.height < 40) malos.push('zona chica para el dedo: ' + Math.round(r.width) + 'x' + Math.round(r.height)) }
  return malos
}"""


def revisar(bien, texto):
    if not bien:
        errores.append(texto)
        print('  MAL', texto)


def probar(navegador, nombre, ancho, alto):
    print(nombre)
    p = navegador.new_page(viewport={'width': ancho, 'height': alto}, is_mobile=ancho < 700, has_touch=ancho < 700)
    p.add_init_script(ESPIA)
    p.on('pageerror', lambda e: revisar(False, f'{nombre}: error de página {e}'))
    p.on('console', lambda m: revisar(m.type != 'error', f'{nombre}: consola {m.text}'))
    n = [0]
    vista = lambda: p.evaluate('document.body.dataset.vista')

    def foto(que):
        for d in p.evaluate(DESBORDES):
            revisar(False, f'{nombre}, {que}: {d}')
        if CAPTURAS:
            n[0] += 1
            p.screenshot(path=f'{CAPTURAS}/{nombre}-{n[0]:02}-{que}.png')

    def abrir(caso, ritmo='quieto'):
        p.goto(f'{URL}?caso={caso}')
        p.evaluate(f"localStorage.setItem('unaVidaDeMesa.ritmoDePelota', '{ritmo}')")
        p.reload()
        p.wait_for_selector('body:not(:has(#cargando))', timeout=60000)

    def esperar_decision():
        p.wait_for_function("['decidiendo','pausa','final','plan','jornada'].includes(document.body.dataset.vista)", timeout=60000)
        return vista()

    def comparar():
        """El marcador, los sets y el saque de la pantalla contra la situación de la API."""
        visto = p.evaluate("""() => { const d = ultima.estado.freno?.datos; const s = d?.decision?.situacion; if (!s?.marcador) return null
          return { api: [...s.marcador, ...s.sets, s.sacaElUsuario], pantalla: [...[...document.querySelectorAll('.numeros strong')].map(x => +x.textContent), ...[...document.querySelectorAll('.sets')].map(x => x.querySelectorAll('.ganado').length), document.querySelector('.al-saque').nextElementSibling !== null],
            golpes: d.decision.elecciones?.golpes?.length, botones: document.querySelectorAll('.golpe').length, zonas: document.querySelectorAll('.toque').length } }""")
        if visto:
            revisar(visto['api'] == visto['pantalla'], f"{nombre}: marcador {visto['pantalla']} y la API dice {visto['api']}")
            revisar(visto['golpes'] == visto['botones'] and visto['zonas'] == 3, f'{nombre}: faltan golpes o zonas')

    def tocar(que):
        # Se marca la vista antes de tocar, para saber cuándo la pantalla ya reaccionó.
        p.evaluate("document.body.dataset.vista = 'esperando'")
        que.click()

    def jugar(golpe, zona):
        p.locator('.golpe').nth(golpe % p.locator('.golpe').count()).click()
        tocar(p.locator('.toque').nth(zona % 3))

    abrir('nuevo', 'normal')
    foto('plan')
    tocar(p.locator('.plan').first)
    esperar_decision(); p.wait_for_timeout(200)
    comparar()
    foto('decision')
    p.locator('.toque').first.evaluate('x => x.onclick()')
    revisar(vista() == 'decidiendo' and 'Primero' in p.inner_text('#mensaje'), f'{nombre}: sin golpe elegido la mesa no juega')
    p.locator('.golpe').nth(1).click()
    foto('elegido')
    tocar(p.locator('.toque').nth(2))
    p.wait_for_timeout(350)
    foto('en-juego')
    esperar_decision()

    # Un partido entero, sin movimiento, comparando en cada decisión.
    abrir('nuevo')
    tocar(p.locator('.plan').nth(1))
    decisiones, pausas = 0, 0
    while decisiones < 200:
        donde = esperar_decision()
        if donde == 'pausa':
            pausas += 1
            foto('pausa')
            revisar(p.evaluate("(() => { const [a, b] = [...document.querySelectorAll('.numeros strong')].map((x) => +x.textContent); return Math.max(a, b) >= 11 })()"), f'{nombre}: la pausa muestra cómo terminó el set')
            if pausas == 1:
                tocar(p.locator('[data-a=repetir]'))
                p.wait_for_function("document.body.dataset.vista === 'pausa'", timeout=30000)
            tocar(p.locator('[data-a=seguir]'))
            continue
        if donde != 'decidiendo':
            break
        comparar()
        decisiones += 1
        if decisiones % 9 == 0:
            for d in p.evaluate(DESBORDES):
                revisar(False, f'{nombre}, decisión {decisiones}: {d}')
        jugar(decisiones * 5, decisiones)
        for _ in range(60):  # no hace falta mirar cada punto
            if vista() not in ('jugando', 'esperando'):
                break
            if p.locator('.saltear').is_visible():
                p.locator('.saltear').click(timeout=1000, force=True)
            p.wait_for_timeout(15)
    revisar(vista() == 'final', f'{nombre}: el partido llega al final ({vista()}, {decisiones} decisiones)')
    foto('final')
    fin = p.evaluate("() => ({ api: respuestas.at(-1), sets: document.querySelector('p.grande').textContent.trim().split(/\\s+/), titulo: document.querySelector('.situacion h2').textContent, puntos: [...document.querySelectorAll('tbody tr:last-child td')].map(x => +x.textContent) })")
    revisar(fin['sets'] == ['-'.join(map(str, x)) for x in fin['api']['sets']], f"{nombre}: sets del final {fin['sets']}")
    revisar((fin['titulo'] == 'Ganaste') == fin['api']['ganoElUsuario'], f'{nombre}: quién ganó')
    revisar(fin['puntos'] == [sum(x[i] for x in fin['api']['sets']) for i in (0, 1)], f"{nombre}: los puntos del resumen no suman {fin['puntos']}")
    revisar(pausas == len(fin['api']['sets']) - 1, f'{nombre}: {pausas} pausas entre sets')
    tocar(p.locator('[data-a^=revivir]').first)
    p.wait_for_function("document.body.dataset.vista === 'final'", timeout=30000)
    tocar(p.locator('[data-a=seguir]'))
    revisar(esperar_decision() in ('plan', 'jornada'), f'{nombre}: sigue el próximo partido')
    tocar(p.locator('.plan').first) if vista() == 'plan' else None
    esperar_decision()

    # Simular desde los ajustes, volver a ver un punto y los demás casos.
    abrir('cierre', 'normal')
    foto('punto-importante')
    p.click('[data-a=repetir]')
    p.wait_for_timeout(350)
    foto('repeticion')
    p.click('.saltear')
    p.wait_for_function("document.body.dataset.vista === 'decidiendo'", timeout=20000)
    comparar()
    p.click('[data-a=ajustes]'); foto('ajustes')
    p.click('dialog [data-a="contestar:simular"]')
    p.wait_for_timeout(500); foto('simulando')
    p.click('.saltear')
    p.wait_for_function("document.body.dataset.vista === 'final'", timeout=30000)
    p.click('[data-a=ajustes]'); p.click('dialog [data-a=casos]'); foto('casos')
    p.click('dialog input[value=puntosImportantes]'); p.click('dialog [data-a="caso:nuevo"]')
    p.wait_for_function("document.body.dataset.vista === 'plan' && !document.querySelector('dialog').open")
    tocar(p.locator('.plan').first); esperar_decision()
    comparar()
    foto('salto-a-importante')
    for caso in ('peloteo', 'visto', 'zurdo', 'pausa'):
        abrir(caso)
        comparar()
        foto(caso)
    for k in range(12):  # hasta la pausa, para ver el ajuste del profe
        if vista() == 'pausa':
            break
        jugar(k * 3, k)
        esperar_decision()
    foto('ajuste-del-profe')
    if ancho > 860 and vista() == 'decidiendo':
        p.keyboard.press('2'); p.keyboard.press('a')
        p.wait_for_function("document.body.dataset.vista !== 'decidiendo'", timeout=5000)
    p.close()


with sync_playwright() as pw:
    navegador = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'))
    for tamano in TAMANOS:
        if len(sys.argv) < 3 or tamano[0] in sys.argv[2:]:
            probar(navegador, *tamano)
    navegador.close()
print(f'{len(errores)} errores')
sys.exit(bool(errores))
