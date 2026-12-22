"""Recorre Cuaderno 01 en un navegador de verdad y compara lo que se ve con lo que dice la API.

Desde la raíz del repo: `python3 -m http.server 8766` y, en otra terminal, `python3 interfaz/prototipos/cuaderno-01/prueba/prueba.py [carpeta de capturas]`.
Necesita Playwright y Chrome (la ruta va en la variable CHROME). Tiene que terminar con "0 errores".
"""
import os
import sys
from playwright.sync_api import sync_playwright

URL = 'http://localhost:8766/interfaz/prototipos/cuaderno-01/'
CAPTURAS = sys.argv[1] if len(sys.argv) > 1 else None
TAMANOS = [('celular', 390, 844), ('poco', 393, 750), ('chico', 320, 640), ('pc', 1280, 800), ('pc-bajo', 1366, 660), ('pc-grande', 1920, 1000)]
errores = []


def revisar(bien, texto):
    if not bien:
        errores.append(texto)
        print('  MAL', texto)


# Textos que se salen de su caja, se pisan con el vecino o quedan fuera de la pantalla.
DESBORDES = """() => {
  const malos = []
  if (document.documentElement.scrollWidth > innerWidth) malos.push('la página se va de ancho')
  for (const x of document.querySelectorAll('.pie > section, .tarjeta p, .goldbtn, .tapa, .fecha, .gasto, .carta li, .sugerencia, .siempre, .tools button')) {
    const r = x.getBoundingClientRect()
    if (r.width && (r.left < -1 || r.right > innerWidth + 1)) malos.push(x.className + ' fuera de ancho')
    if (x.scrollWidth > x.clientWidth + 2 && !x.matches('.tapa')) malos.push((x.className || x.parentNode.className) + ' texto cortado: ' + x.textContent.slice(0, 40))
  }
  const pie = document.querySelector('.pie')?.getBoundingClientRect()
  if (pie?.height) for (const x of document.querySelectorAll('.pie > section')) { const r = x.getBoundingClientRect(); if (r.top < pie.top - 3 || r.bottom > pie.bottom + 3) malos.push('el pie se encima: ' + x.textContent.slice(0, 50)) }
  for (const x of document.querySelectorAll('.brush h2, .inkpad > h2')) if (x.offsetHeight > 1.6 * parseFloat(getComputedStyle(x).fontSize)) malos.push('título en más de una línea: ' + x.textContent)
  if (!document.querySelector('.propuesta') && document.querySelector('.casilla.distinta')) malos.push('marcas de cambio en la semana propia')
  return malos
}"""


def probar(navegador, nombre, ancho, alto):
    print(nombre)
    p = navegador.new_page(viewport={'width': ancho, 'height': alto}, is_mobile=ancho < 700, has_touch=ancho < 700)
    p.on('pageerror', lambda e: revisar(False, f'{nombre}: error de página {e}'))
    p.on('console', lambda m: revisar(m.type != 'error', f'{nombre}: consola {m.text}'))
    n = [0]

    def foto(que):
        for d in p.evaluate(DESBORDES):
            revisar(False, f'{nombre}, {que}: {d}')
        if CAPTURAS:
            n[0] += 1
            p.wait_for_timeout(150)
            p.screenshot(path=f'{CAPTURAS}/{nombre}-{n[0]:02}-{que}.png', full_page=True)

    def tocar(accion):
        p.locator(f'[data-a="{accion}"]:visible').first.click()
        p.wait_for_function("!document.body.classList.contains('ocupado')")

    def abrir(caso):
        p.goto(f'{URL}?caso={caso}')
        p.wait_for_selector('.cuaderno', state='attached', timeout=60000)

    etiquetas = lambda: p.eval_on_selector_all('.casilla', 'x => x.map(y => y.getAttribute("aria-label").replace(/,.*/, ""))')
    pintadas = lambda: p.locator('.casilla.distinta').count()
    tarjeta = lambda: p.inner_text('.tarjeta p')
    mensaje = lambda: p.inner_text('#aviso')

    abrir('propia')
    revisar(len(etiquetas()) == 21, f'{nombre}: 21 franjas')
    mia = etiquetas()
    foto('semana')
    tocar('plan')
    plan = etiquetas()
    revisar(pintadas() > 0 and f'{pintadas()} cambios' in p.inner_text('.fecha'), f'{nombre}: los cambios pintados coinciden con la cuenta')
    revisar(all(a == b or p.locator('.casilla').nth(i).evaluate('x => x.classList.contains("distinta")') for i, (a, b) in enumerate(zip(mia, plan))), f'{nombre}: todo lo distinto está pintado')
    foto('propuesta')
    for i in range(21):  # el pie tiene que entrar en las 21 franjas
        p.locator('.casilla').nth(i).click()
        for d in p.evaluate(DESBORDES):
            revisar(False, f'{nombre}, franja {i} de la propuesta: {d}')
    tocar('volver')
    revisar(etiquetas() == mia, f'{nombre}: Volver no cambia nada')
    tocar('plan'); tocar('aceptar')
    revisar(etiquetas() == plan and 'Estás usando' in tarjeta(), f'{nombre}: Usar este plan')
    foto('usado')
    tocar('deshacer')
    revisar(etiquetas() == mia, f'{nombre}: Deshacer vuelve a la semana guardada')

    # Un cambio propio de esta semana también tiene que volver con Deshacer.
    tocar('casilla:17'); tocar('editar')
    foto('catalogo')
    p.get_by_role('button', name='Descanso', exact=True).click()
    foto('actividad')
    tocar('guardar')
    cambiada = etiquetas()
    revisar(cambiada[17].endswith('Descanso') and cambiada != mia, f'{nombre}: editar una franja')
    tocar('plan'); tocar('aceptar'); tocar('deshacer')
    revisar(etiquetas() == cambiada, f'{nombre}: Deshacer conserva lo cambiado esta semana')
    tocar('plan'); tocar('aceptar'); tocar('casilla:4'); tocar('editar')
    foto('club')
    tocar('liberar')
    revisar(etiquetas()[4].endswith('Libre'), f'{nombre}: después de usarlo se puede cambiar')

    # Todas las semanas.
    abrir('propia')
    tocar('plan'); p.locator('.siempre').click()
    revisar('siempre' in p.inner_text('[data-a=aceptar]').lower(), f'{nombre}: el botón dice Usar siempre')
    foto('siempre')
    tocar('aceptar')
    revisar('todas las semanas' in tarjeta(), f'{nombre}: queda prendido')
    tocar('casos'); foto('casos'); tocar('avanzar')
    revisar('Semana 2' in mensaje() and 'todas las semanas' in tarjeta(), f'{nombre}: sigue prendido la semana siguiente ({mensaje()} / {tarjeta()})')
    tocar('plan'); foto('prendido'); p.locator('.siempre').click(); tocar('aceptar')
    revisar(etiquetas() == mia, f'{nombre}: al apagarlo vuelve la semana propia')

    # Sugerencias pagas.
    abrir('cansado')
    tocar('plan')
    revisar(p.locator('[name=sugerencia]:checked').count() == 0, f'{nombre}: ninguna sugerencia viene puesta')
    antes = p.inner_text('.gasto strong')
    foto('sugerencia')
    p.locator('.sugerencia').first.click()
    revisar(p.inner_text('.gasto strong') != antes, f'{nombre}: el gasto cuenta la sugerencia')
    gasto = p.inner_text('.gasto strong')
    foto('sugerencia-elegida')
    tocar('aceptar')
    revisar(any('Psicólogo' in x for x in etiquetas()) and p.inner_text('.gasto strong') == gasto, f'{nombre}: la sugerencia queda en la semana con el mismo gasto')
    abrir('volviendo')
    tocar('plan')
    revisar('no te alcanza' in p.inner_text('.sugerencia'), f'{nombre}: avisa que no alcanza la plata')
    foto('volviendo')

    abrir('aviso')
    revisar(p.locator('.tarjeta.llamado').count() == 1, f'{nombre}: el plan viejo avisa')
    foto('aviso')
    tocar('plan'); foto('aviso-propuesta'); tocar('aceptar')
    revisar(p.locator('.tarjeta.llamado').count() == 0, f'{nombre}: el aviso se va al usar el plan nuevo')
    abrir('sinProfe')
    revisar(p.locator('[data-a=plan]').count() == 0 and 'no tiene' in tarjeta(), f'{nombre}: club sin profe')
    foto('sin-profe')
    abrir('vacia')
    foto('vacia')
    tocar('plan'); foto('vacia-propuesta')
    p.close()


with sync_playwright() as pw:
    navegador = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'))
    for tamano in TAMANOS:
        probar(navegador, *tamano)
    navegador.close()
print(f'{len(errores)} errores')
sys.exit(bool(errores))
