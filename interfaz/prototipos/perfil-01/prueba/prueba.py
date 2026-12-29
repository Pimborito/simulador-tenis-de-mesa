"""Prueba de Perfil 01 en Chrome. Con un servidor en la raíz del repo (python3 -m http.server 8766): python3 prueba.py [carpeta para capturas]

En 8 tamaños y con todos los casos, las cuatro pestañas: sin errores de consola, sin textos cortados, encimados ni botones chicos, y que las pestañas no se muevan de lugar.
Una vez: que lo que se toca al lado del jugador lleve a su parte y que lo que se elige (material, estudio y trabajo, recategorización) quede igual en la API."""
import sys
from playwright.sync_api import sync_playwright

URL = 'http://localhost:8766/interfaz/prototipos/perfil-01/'
TAMANOS = [(320, 640), (360, 740), (393, 735), (393, 873), (844, 390), (1280, 720), (1366, 768), (1920, 1080)]
CASOS = ['carrera', 'nueva', 'lesionadoDiestro', 'zurdaDePeloLargo', 'nombreLargo', 'dosRenglones', 'volviendo', 'adulto', 'estudia', 'recibido', 'inactivo', 'pocoInactivo', 'otroClub', 'europa', 'clubNuevo']
PESTANAS = ['quien', 'juego', 'estoy', 'estudio']
capturas = sys.argv[1] if len(sys.argv) > 1 else None
fallas = []

REVISAR = '''() => { const x = [], caja = (e) => e.getBoundingClientRect(), quien = (e) => e.tagName + '.' + (e.className.baseVal ?? e.className) + ' "' + e.textContent.trim().slice(0, 28) + '"';
  const pie = innerHeight - caja(document.querySelector('body > footer')).height;
  for (const e of document.querySelectorAll('.papel, .papel *, .pestanas button, .carnet *, .suya, .suya .cartel, .nivel-general, .duele b, footer *, body > header *')) { const c = caja(e); if (!c.width || e.closest('svg') || e.matches('.boton-prueba, .semana-prueba')) continue;
    if (c.left < -1 || c.right > innerWidth + 1) x.push('se sale a los costados: ' + quien(e));
    if (!e.matches('.papel, .foto, .suya, .barbas i') && !e.querySelector('.circulo') && e.scrollWidth > e.clientWidth + 2 && !['inline', 'inline-block'].includes(getComputedStyle(e).display)) x.push('texto cortado: ' + quien(e));
    if (e.matches('button') && (c.height < 41 || c.width < 41)) x.push('boton chico (' + Math.round(c.width) + ' x ' + Math.round(c.height) + '): ' + quien(e)); }
  const pisa = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
  const sueltos = [...document.querySelectorAll('.suya .cartel, .duele b, .nivel-general, .pestanas button, body > header h1, body > header p, body > footer button:not(.boton-prueba, .semana-prueba)')].filter((e) => caja(e).width);
  for (let i = 0; i < sueltos.length; i++) for (let j = i + 1; j < sueltos.length; j++) if (pisa(caja(sueltos[i]), caja(sueltos[j]))) x.push('se pisan: ' + quien(sueltos[i]) + ' y ' + quien(sueltos[j]));
  const medalla = document.querySelector('.carnet .nivel-general'); if (medalla) for (const e of document.querySelectorAll('.datos-de-quien > *, .carnet footer span')) { const r = document.createRange(); r.selectNodeContents(e); if ([...r.getClientRects()].some((c) => { const m = caja(medalla), x0 = m.left + m.width / 2, y0 = m.top + m.height / 2; return Math.hypot(Math.max(c.left - x0, 0, x0 - c.right), Math.max(c.top - y0, 0, y0 - c.bottom)) < m.width / 2; })) x.push('la medalla tapa: ' + quien(e)); }
  const o = caja(document.querySelector('.objeto')); if (pisa(o, caja(document.querySelector('.ficha')))) x.push('el jugador pisa la ficha'); if (!document.querySelector('#de-cerca').scrollTop && (o.top < -1 || o.bottom > pie + 1)) x.push('el jugador se sale de la ventana');
  if ([...document.images].some((i) => i.complete && !i.naturalWidth)) x.push('falta una imagen');
  return [...new Set(x)]; }'''

with sync_playwright() as p:
    navegador = p.chromium.launch(executable_path='/usr/bin/google-chrome')

    def abrir(ancho, alto, caso='lesionado'):
        g = navegador.new_page(viewport={'width': ancho, 'height': alto})
        g.on('console', lambda m: fallas.append(f'{ancho}x{alto} consola: {m.text[:200]}') if m.type == 'error' else None)
        g.on('pageerror', lambda e: fallas.append(f'{ancho}x{alto} error: {e}'))
        g.goto(f'{URL}?caso={caso}'); g.wait_for_selector('.pestanas', timeout=60000); g.wait_for_selector('.boton-prueba', timeout=60000); g.wait_for_timeout(400)
        return g

    def tocar(g, que):
        g.click(que, timeout=5000); g.wait_for_function('!document.body.classList.contains("ocupado")', timeout=60000)

    def esperar(que, bien):
        print('bien ' if bien else 'MAL  ', que)
        if not bien: fallas.append(que)

    def recorrer(g, aqui):
        donde = set()
        for p_ in PESTANAS:
            tocar(g, f'[data-a="abrir:{p_}"]'); g.wait_for_timeout(250); donde.add(round(g.locator('.pestanas').bounding_box()['y'])); fallas.extend(f'{aqui} {p_}: {x}'.replace('\n', ' ') for x in g.evaluate(REVISAR))
            if capturas: g.screenshot(path=f'{capturas}/{aqui}-{p_}.png')
        esperar(f'{aqui}: las pestañas no se mueven', len(donde) == 1)

    for ancho, alto in TAMANOS: g = abrir(ancho, alto); recorrer(g, f'{ancho}x{alto}'); g.close()
    for caso in CASOS: g = abrir(393, 873, caso); recorrer(g, caso); g.close()

    for ancho, alto in ((393, 735), (1366, 768)):
        g = abrir(ancho, alto); aqui = f'{ancho}x{alto}'; ve = lambda parte: (g.wait_for_timeout(700), g.evaluate("(q) => { const c = document.querySelector(q).getBoundingClientRect(); return c.top > 0 && c.top < innerHeight * .75; }", f'[data-parte={parte}]'))[1]
        tocar(g, '[data-a="abrir:juego"]'); tocar(g, '.suya.vincha'); esperar(f'{aqui}: la vincha lleva a lo mental', ve('mental'))
        tocar(g, '[data-a="abrir:estoy"]'); tocar(g, '.duele'); esperar(f'{aqui}: la zona que duele lleva a la ficha médica', ve('lesiones')); g.close()

    # la paleta, en la mano con que juega: se busca de qué lado del cuerpo está el rojo
    LADO = '''async () => { const i = document.querySelector('.cuerpo-entero'); await i.decode(); const l = document.createElement('canvas'); l.width = i.naturalWidth; l.height = i.naturalHeight; const c = l.getContext('2d'); c.drawImage(i, 0, 0); const d = c.getImageData(0, 0, l.width, l.height).data; let suma = 0, n = 0;
      for (let k = 0; k < d.length; k += 4) if (d[k] > 170 && d[k + 1] < 40 && d[k + 2] < 45 && d[k + 3] > 200) { suma += (k / 4) % l.width; n++; } return n > 500 ? (suma / n < l.width / 2 ? 'izquierda' : 'derecha') : 'no está'; }'''
    for caso, lado in (('lesionado', 'derecha'), ('lesionadoDiestro', 'izquierda'), ('zurdaDePeloLargo', 'derecha')):
        g = abrir(393, 873, caso); tocar(g, '[data-a="abrir:juego"]'); esperar(f'{caso}: la paleta se ve a la {lado}', g.evaluate(LADO) == lado); esperar(f'{caso}: dice el nivel general', g.inner_text('.nivel-general b').isdigit()); g.close()

    g = abrir(1280, 720, 'adulto'); tocar(g, '[data-a="abrir:juego"]'); cual = g.locator('.goma:not([disabled])').first.get_attribute('data-a'); tocar(g, f'[data-a="{cual}"]'); tocar(g, '[data-a="abrir:quien"]'); tocar(g, '[data-a="abrir:juego"]')
    esperar('cambia el material y queda', g.locator(f'[data-a="{cual}"]').get_attribute('aria-pressed') == 'true'); esperar('no muestra el techo', 'techo' not in g.inner_text('body').lower()); g.close()

    for ancho, alto in ((320, 640), (393, 735), (1366, 768)):
        g = abrir(ancho, alto, 'estudia'); tocar(g, '[data-a="abrir:estudio"]'); elegir = lambda *que: [tocar(g, f'[data-a="elegirVida:{q}"]') for q in que]; aqui = f'{ancho}x{alto}'
        esperar(f'{aqui}: las dos completas no se pueden', g.locator('[data-a="elegirVida:trabajo:completo"]').is_disabled())
        elegir('estudio:medio', 'trabajo:medio'); fallas.extend(f'{aqui} así quedaría: {x}' for x in g.evaluate(REVISAR) if 'el objeto' not in x); esperar(f'{aqui}: muestra el cambio antes de hacerlo', g.locator('.asi-quedaria s').count() == 3 and g.locator('.semana-chica .facultad').count() == 3 and g.locator('.semana-chica .trabajo').count() == 4 and 'medio' not in g.inner_text('.papel .datos >> nth=0').lower())
        tocar(g, '[data-a=cambiarVida]'); esperar(f'{aqui}: cambia y queda', 'medio ritmo y medio trabajo' in g.inner_text('.papel').lower() and g.locator('.asi-quedaria').count() == 0)
        elegir('estudio:nada'); esperar(f'{aqui}: avisa que la familia pone menos', g.locator('.asi-quedaria .ojo').count() == 1); tocar(g, '[data-a=cambiarVida]'); elegir('estudio:completo'); esperar(f'{aqui}: retoma la carrera donde la dejó', g.locator('[data-a="elegirVida:carrera:kinesiologia"]').get_attribute('aria-pressed') == 'true'); g.close()
    g = abrir(1280, 720, 'recibido'); tocar(g, '[data-a="abrir:estudio"]'); tocar(g, '[data-a="elegirVida:trabajo:nada"]'); tocar(g, '[data-a="elegirVida:estudio:completo"]')
    esperar('sin carrera no deja confirmar, y la que ya tiene no se elige', g.locator('[data-a=cambiarVida]').is_disabled() and g.locator('[data-a="elegirVida:carrera:educacionFisica"]').is_disabled())
    tocar(g, '[data-a="elegirVida:carrera:otra"]'); tocar(g, '[data-a=cambiarVida]'); esperar('empieza otra carrera', '0 %' in g.inner_text('.mi-carrera')); g.close()

    for ancho, alto in ((320, 640), (393, 735), (1366, 768)):
        g = abrir(ancho, alto, 'inactivo'); aqui = f'{ancho}x{alto}'
        tocar(g, '[data-a="confirmar:retirarse"]'); esperar(f'{aqui}: antes de retirarse dice qué pasa y que no hay vuelta atrás', 'No hay vuelta atrás' in g.inner_text('.papel') and g.locator('[data-a=retirarse]').count() == 1); fallas.extend(f'{aqui} retirarse: {x}' for x in g.evaluate(REVISAR) if 'el objeto' not in x)
        tocar(g, '.dos-caminos .linea'); esperar(f'{aqui}: se puede seguir jugando', g.locator('[data-a=retirarse]').count() == 0)
        tocar(g, '[data-a="confirmar:recategorizar"]'); fallas.extend(f'{aqui} recategorizarse: {x}' for x in g.evaluate(REVISAR) if 'el objeto' not in x)
        esperar(f'{aqui}: dice dónde quedaría', g.locator('.chances li').count() > 1)
        tocar(g, '.dos-caminos .linea'); esperar(f'{aqui}: se puede arrepentir', g.locator('.dos-caminos').count() == 0); tocar(g, '[data-a="confirmar:recategorizar"]'); tocar(g, '[data-a=recategorizar]')
        esperar(f'{aqui}: la pide, dice dónde quedó y no se puede pedir otra vez', 'quedaste en' in g.inner_text('#aviso') and g.locator('[data-a="confirmar:recategorizar"]').count() == 0); print('      ', g.inner_text('#aviso')); g.close()
    g = abrir(393, 735, 'nueva'); esperar('antes de los 18 no ofrece retirarse', g.locator('[data-a="confirmar:retirarse"]').count() == 0 and 'Desde los 18' in g.inner_text('.papel')); g.close()
    navegador.close()

print('\n'.join(dict.fromkeys(fallas))); print(f'{len(set(fallas))} errores'); sys.exit(bool(fallas))
