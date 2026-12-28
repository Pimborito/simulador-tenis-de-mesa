"""Prueba de Club 01 en Chrome. Con un servidor en la raíz del repo (python3 -m http.server 8766): python3 prueba.py [carpeta para capturas]

En 8 tamaños y con todos los casos, las cuatro pestañas: sin errores de consola, sin textos cortados, encimados ni botones chicos, y que las pestañas no se muevan de lugar.
Una vez: que lo que se elige (clases, pase, equipo personal, renovar y volver de Europa) quede igual en la API y que se pruebe la remera del club que mira."""
import sys
from playwright.sync_api import sync_playwright

URL = 'http://localhost:8766/interfaz/prototipos/club-01/'
TAMANOS = [(320, 640), (360, 740), (393, 735), (393, 873), (844, 390), (1280, 720), (1366, 768), (1920, 1080)]
CASOS = ['carrera', 'nueva', 'entreLosMejores', 'flojo', 'adulto', 'conPlata', 'conEquipo', 'otroClub', 'otroProfe', 'europa', 'europaSinPlata', 'clubNuevo']
PESTANAS = ['club', 'profe', 'equipo', 'pase']
capturas = sys.argv[1] if len(sys.argv) > 1 else None
fallas = []

REVISAR = '''() => { const x = [], caja = (e) => e.getBoundingClientRect(), quien = (e) => e.tagName + '.' + (e.className.baseVal ?? e.className) + ' "' + e.textContent.trim().slice(0, 28) + '"';
  const pie = innerHeight - caja(document.querySelector('body > footer')).height;
  for (const e of document.querySelectorAll('.papel, .papel *, .pestanas button, .el-otro-club, .el-otro-club .cartel, footer *, body > header *')) { const c = caja(e); if (!c.width || e.closest('svg') || e.matches('.boton-prueba, .semana-prueba')) continue;
    if (c.left < -1 || c.right > innerWidth + 1) x.push('se sale a los costados: ' + quien(e));
    if (!e.matches('.papel') && !e.querySelector('.circulo') && e.scrollWidth > e.clientWidth + 2 && !['inline', 'inline-block'].includes(getComputedStyle(e).display)) x.push('texto cortado: ' + quien(e));
    if (e.matches('button') && (c.height < 41 || c.width < 41)) x.push('boton chico (' + Math.round(c.width) + ' x ' + Math.round(c.height) + '): ' + quien(e)); }
  const pisa = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
  const sueltos = [...document.querySelectorAll('.el-otro-club, .pestanas button, body > header h1, body > header p, body > footer button:not(.boton-prueba, .semana-prueba)')].filter((e) => caja(e).width);
  for (let i = 0; i < sueltos.length; i++) for (let j = i + 1; j < sueltos.length; j++) if (pisa(caja(sueltos[i]), caja(sueltos[j]))) x.push('se pisan: ' + quien(sueltos[i]) + ' y ' + quien(sueltos[j]));
  const o = caja(document.querySelector('.objeto')); if (pisa(o, caja(document.querySelector('.ficha')))) x.push('el dibujo pisa la ficha'); if (!document.querySelector('#de-cerca').scrollTop && (o.top < -1 || o.bottom > pie + 1)) x.push('el dibujo se sale de la ventana');
  if ([...document.images].some((i) => i.complete && !i.naturalWidth)) x.push('falta una imagen');
  return [...new Set(x)]; }'''

with sync_playwright() as p:
    navegador = p.chromium.launch(executable_path='/usr/bin/google-chrome')

    def abrir(ancho, alto, caso='pases'):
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

    # el profe dibujado: uno distinto en cada club, y la camiseta si no hay una persona
    for caso in ('carrera', 'otroProfe', 'clubNuevo'): g = abrir(393, 873, caso); tocar(g, '[data-a="abrir:equipo"]'); jugador = g.get_attribute('.cuerpo-entero', 'src'); tocar(g, '[data-a="abrir:profe"]'); esperar(f'{caso}: se ve al profe, y no al jugador', g.locator('.cuerpo-entero').count() == 1 and g.get_attribute('.cuerpo-entero', 'src') != jugador and g.locator('.camiseta-grande').count() == 0); g.close()
    g = abrir(393, 873, 'europa'); tocar(g, '[data-a="abrir:profe"]'); esperar('en Europa, la camiseta', g.locator('.camiseta-grande').count() == 1 and g.locator('.cuerpo-entero').count() == 0); g.close()

    g = abrir(1280, 720, 'nueva'); tocar(g, '[data-a="abrir:profe"]'); tocar(g, '[data-a=pedirClases]'); esperar('pide las clases y contesta', g.locator('[data-a=dejarClases]').count() == 1 or 'no aceptó' in g.inner_text('#aviso')); g.close()

    # el pase: se prueba la remera, y elegir un club todavía no cambia nada
    for ancho, alto in ((320, 640), (393, 873), (1366, 768)):
        aqui = f'{ancho}x{alto}'; foto = lambda: g.get_attribute('.cuerpo-entero', 'src'); g = abrir(ancho, alto); tocar(g, '[data-a="abrir:pase"]'); suya = foto(); tocar(g, '.club-del-pase >> nth=0'); fallas.extend(f'{aqui} un club: {x}'.replace('\n', ' ') for x in g.evaluate(REVISAR))
        club = g.inner_text('.club-del-pase b >> nth=0'); esperar(f'{aqui}: se prueba la remera del otro club', foto() != suya and g.locator('.el-otro-club').count() == 1); esperar(f'{aqui}: la lista muestra cómo le queda solo si el dibujo quedó arriba', g.locator('.con-su-remera').is_visible() == (alto > ancho))
        tocar(g, '.club-del-pase >> nth=0'); esperar(f'{aqui}: al soltarlo vuelve a la suya', foto() == suya); tocar(g, '.club-del-pase >> nth=0'); tocar(g, '[data-a=pedirPase]'); tocar(g, '[data-a="abrir:club"]'); esperar(f'{aqui}: pide el pase y cambia de club', g.inner_text('.papel > header h2').lower() == club.lower()); g.close()

    # lo que ya había decidido para la semana y el pase deja afuera
    for ancho, alto in ((320, 640), (393, 873), (1366, 768)):
        aqui = f'{ancho}x{alto}'; g = abrir(ancho, alto, 'paseConPedido'); tocar(g, '[data-a="abrir:pase"]'); tocar(g, '.club-del-pase >> nth=0'); tocar(g, '[data-a=pedirPase]'); dice = g.inner_text('.se-perdio'); esperar(f'{aqui}: dice qué se perdió de la semana y por qué', 'Clase particular' in dice and 'profe anterior' in dice); fallas.extend(f'{aqui} lo que se perdió: {x}'.replace('\n', ' ') for x in g.evaluate(REVISAR))
        if capturas: g.wait_for_timeout(200); g.screenshot(path=f'{capturas}/{aqui}-se-perdio.png')
        tocar(g, '[data-a="abrir:club"]'); esperar(f'{aqui}: al mirar otra cosa se va', g.locator('.se-perdio').count() == 0); g.close()

    # viviendo en Europa: volver antes, con confirmación, y deshacerlo
    g = abrir(393, 873, 'europa'); esperar('en Europa abre en el contrato', 'mi contrato' in g.inner_text('.papel').lower()); tocar(g, '[data-a="confirmar:volverDeEuropa"]'); fallas.extend(f'volver antes: {x}'.replace('\n', ' ') for x in g.evaluate(REVISAR)); tocar(g, '[data-a="volverDeEuropa:si"]'); esperar('pide volver', g.locator('[data-a="volverDeEuropa:no"]').count() == 1); tocar(g, '[data-a="volverDeEuropa:no"]'); esperar('y lo deshace', g.locator('[data-a="confirmar:volverDeEuropa"]').count() == 1)
    tocar(g, '[data-a="abrir:equipo"]'); alla = g.get_attribute('.cuerpo-entero', 'src'); tocar(g, '[data-a="abrir:pase"]'); esperar('en la pestaña de Argentina va con la remera de su club de acá', g.get_attribute('.cuerpo-entero', 'src') != alla); g.close()

    # el equipo personal: contratarlo, dejarlo con confirmación y antes de los 16
    for ancho, alto in ((320, 640), (393, 735), (1366, 768)):
        aqui = f'{ancho}x{alto}'; revisar = lambda que: fallas.extend(f'{aqui} {que}: {x}'.replace('\n', ' ') for x in g.evaluate(REVISAR))
        g = abrir(ancho, alto, 'conPlata'); tocar(g, '[data-a="abrir:equipo"]'); tocar(g, '[data-a="equipo:elite"]'); revisar('un equipo caro'); esperar(f'{aqui}: el que no puede pagar dice por qué', '8 semanas' in g.inner_text('.para-elegir .ojo') and g.locator('[data-a="contratarEquipo:elite"]').is_disabled())
        tocar(g, '[data-a="equipo:conExperiencia"]'); revisar('un equipo'); tocar(g, '[data-a="contratarEquipo:conExperiencia"]'); esperar(f'{aqui}: lo contrata', g.locator('[data-a="confirmar:dejarEquipo"]').count() == 1 and g.locator('.equipo-personal').count() == 2)
        tocar(g, '[data-a="confirmar:dejarEquipo"]'); revisar('dejarlo'); tocar(g, '[data-a=dejarEquipo]'); esperar(f'{aqui}: lo deja', g.locator('.equipo-personal').count() == 3); g.close()
    g = abrir(393, 735, 'nueva'); tocar(g, '[data-a="abrir:equipo"]'); esperar('antes de los 16 dice desde cuándo', 'desde los 16' in g.inner_text('.papel') and g.locator('.equipo-personal').count() == 0); g.close()

    navegador.close()

print('\n'.join(dict.fromkeys(fallas))); print(f'{len(set(fallas))} errores'); sys.exit(bool(fallas))
