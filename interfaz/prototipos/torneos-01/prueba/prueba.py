"""Prueba de Torneos 01 en Chrome. Con un servidor en la raíz del repo (python3 -m http.server 8766): python3 prueba.py [carpeta para capturas]

En 7 tamaños, las siete secciones con su detalle: sin errores de consola, sin textos cortados, fuera de su lugar ni botones chicos.
Una vez: los 8 casos y que lo que se elige quede igual en la API (inscribir, categorías, dobles, plan, pareja, de afuera, planilla completa, faltar al equipo), los rankings y lo que viene."""
import sys
from playwright.sync_api import sync_playwright

URL = 'http://localhost:8766/interfaz/prototipos/torneos-01/'
TAMANOS = [(320, 640), (390, 844), (393, 873), (844, 390), (1280, 720), (1366, 768), (1920, 1080)]
capturas = sys.argv[1] if len(sys.argv) > 1 else None
fallas = []

REVISAR = '''() => { const x = [], p = document.querySelector('#pantalla').getBoundingClientRect();
  for (const e of document.querySelectorAll('#pantalla *, footer *')) { const c = e.getBoundingClientRect(); if (!c.width || e.closest('svg') || e.matches('.cruz input') || e.closest('h1') || e.closest('.barral, .solapas, .tira-de-clubes') && !e.matches('.barral, .solapas, .tira-de-clubes')) continue;
    const quien = e.tagName + '.' + e.className + ' "' + e.textContent.trim().slice(0, 28) + '"', enPie = e.closest('footer');
    if (c.left < (enPie ? 0 : p.left) - 1 || c.right > (enPie ? innerWidth : p.right) + 1) x.push('se sale a los costados: ' + quien);
    if (!e.matches('.tira-de-clubes, .barral, .barral *, .solapas, .afiches, .afiche, .pasaje, .tela, .banderin.pieza, .elegir span, .quien small, .abanico') && e.scrollWidth > e.clientWidth + 2 && !['inline', 'inline-block'].includes(getComputedStyle(e).display)) x.push('texto cortado: ' + quien);
    if (e.matches('button, select, .cruz') && c.height < 41) x.push('boton chico (' + Math.round(c.height) + '): ' + quien); }
  const f = document.querySelector('footer').getBoundingClientRect(); if (f.top < p.bottom - 1 || f.bottom > innerHeight) x.push('el pie pisa la pantalla o se sale');
  const l = document.querySelector('#laptop').getBoundingClientRect(); if (l.left > 0 || l.right < innerWidth || l.top > 0 || l.bottom < innerHeight) x.push('la foto no cubre la ventana');
  return [...new Set(x)]; }'''

with sync_playwright() as p:
    navegador = p.chromium.launch(executable_path='/usr/bin/google-chrome')

    def abrir(ancho, alto, caso='temporada'):
        g = navegador.new_page(viewport={'width': ancho, 'height': alto})
        g.on('console', lambda m: fallas.append(f'{ancho}x{alto} consola: {m.text[:200]}') if m.type == 'error' else None)
        g.on('pageerror', lambda e: fallas.append(f'{ancho}x{alto} error: {e}'))
        g.goto(f'{URL}?caso={caso}')
        g.wait_for_selector('#pagina > *', timeout=60000)
        g.wait_for_timeout(600)
        return g

    def tocar(g, que):
        g.click(que, timeout=5000)
        g.wait_for_function('!document.body.classList.contains("ocupado")')

    for ancho, alto in TAMANOS:
        g = abrir(ancho, alto)
        aqui = f'{ancho}x{alto}'

        def mirar(paso):
            g.wait_for_timeout(120)
            fallas.extend(f'{aqui} {paso}: {x}' for x in g.evaluate(REVISAR))
            if capturas: g.screenshot(path=f'{capturas}/{aqui}-{paso}.png')

        mirar('semana'); g.evaluate('document.querySelector(".lista").scrollTop = 99999'); mirar('semana-lo-que-viene'); g.evaluate('document.querySelector(".lista").scrollTop = 0')
        tocar(g, '.afiches .afiche >> nth=1'); mirar('semana-detalle')
        tocar(g, '.cruz >> nth=1'); tocar(g, '[data-a=anotar]'); g.wait_for_timeout(500); mirar('semana-anotado')
        tocar(g, '[data-a=volver]'); mirar('semana-con-sello')
        tocar(g, '[data-a="pestana:afuera"]'); mirar('afuera')
        tocar(g, '.pasaje >> nth=2'); mirar('afuera-detalle')
        tocar(g, '[data-a="pestana:juego"]'); g.wait_for_timeout(400); mirar('juego')
        tocar(g, '[data-a="pestana:jugados"]'); mirar('jugados')
        tocar(g, '.barral button >> nth=3'); mirar('jugados-detalle')
        tocar(g, '[data-a="pestana:rankings"]'); mirar('rankings'); tocar(g, '[data-a="ranking:cual:carrera"]'); mirar('rankings-carrera'); tocar(g, '[data-a="ranking:cual:nacional"]'); mirar('rankings-nacional'); tocar(g, '[data-a="ranking:cual:tmt"]'); mirar('rankings-tmt'); tocar(g, '[data-a="ranking:cual:mundial"]'); mirar('rankings-mundial')
        tocar(g, '[data-a="pestana:clubes"]'); mirar('clubes'); tocar(g, '.banderin >> nth=5'); mirar('clubes-detalle')
        g.close()

    def esperar(que, bien):
        print('bien ' if bien else 'MAL  ', que)
        if not bien: fallas.append(que)

    g = abrir(1280, 720, 'dobles')
    tocar(g, '.afiches .afiche')
    tocar(g, '.cruz:has-text("Todo Competidor")'); tocar(g, '[data-a=anotar]')
    tocar(g, '.cruz:has([name=dobles])'); tocar(g, '[data-a=anotar]')
    tocar(g, '[data-a="pestana:afuera"]'); tocar(g, '[data-a="pestana:semana"]'); tocar(g, '.afiches .afiche')
    esperar('queda anotado, con la categoría y el dobles', g.locator('.sello').count() == 1 and g.locator('[name=categoria]:checked').count() == 1 and g.locator('[name=dobles]').is_checked())
    tocar(g, '[data-a=borrar]'); esperar('se borra', g.locator('.sello').count() == 0)
    tocar(g, '[data-a=anotar]'); esperar('sin categoría no se anota y lo dice', 'categoría' in g.inner_text('#aviso') and g.locator('.sello').count() == 0)
    for i in range(4): tocar(g, f'.cruz >> nth={i}')
    tocar(g, '.cruz >> nth=4'); esperar('no deja pasarse del máximo', g.locator('[name=categoria]:checked').count() == 4)
    tocar(g, '[data-a="pestana:juego"]'); tocar(g, '[data-a="plan:seguro"]'); esperar('elige el plan', g.locator('[data-a="plan:seguro"]').get_attribute('aria-pressed') == 'true')
    tocar(g, '[data-a="plan:seguro"]'); esperar('lo saca', g.locator('.jugada[aria-pressed=true]').count() == 0)
    tocar(g, '[data-a=cortar]'); tocar(g, '.candidatos button >> nth=0'); esperar('invita a alguien y contesta', len(g.inner_text('#aviso')) > 5)
    g.close()

    g = abrir(1280, 720, 'afuera')
    tocar(g, '[data-a="pestana:afuera"]'); tocar(g, '.pasaje:has-text("Buenos Aires")'); tocar(g, '[data-a="afuera:si"]')
    esperar('se anota al de afuera', g.locator('.sello').count() == 1)
    tocar(g, '[data-a="pestana:semana"]'); esperar('y figura en Esta semana, anotado, con lo que cuesta ir', g.locator('.afiches .afiche.mundial .sello').count() == 1 and '$' in g.inner_text('.afiche.mundial .pie') and 'si entrás' in g.inner_text('.recibo').lower())
    tocar(g, '.afiches .afiche.mundial'); tocar(g, '[data-a="afuera:no"]'); tocar(g, '[data-a=volver]'); esperar('se borra desde Esta semana y lo sigue ofreciendo', g.locator('.afiche.mundial').count() == 1 and g.locator('.sello').count() == 0)
    g.close()

    for ancho, alto in TAMANOS:
        g = abrir(ancho, alto, 'beca'); tocar(g, '[data-a="pestana:afuera"]'); fallas.extend(f'{ancho}x{alto} beca: {x}' for x in g.evaluate(REVISAR))
        if ancho == 393:
            esperar('la beca se ve, con un cupón por viaje y el usado marcado', g.locator('.credencial').bounding_box()['height'] > 100 and g.locator('.credencial li').count() == 4 and g.locator('.credencial li.usado').count() == 1)
            esperar('en Argentina paga la federación y afuera la beca', 'pago' in g.inner_text('.pasaje:has-text("Buenos Aires")').lower() and g.locator('.pasaje:has-text("Con la beca")').count() > 0)
        tocar(g, '.pasaje:has-text("Con la beca") >> nth=0'); fallas.extend(f'{ancho}x{alto} beca, el control: {x}' for x in g.evaluate(REVISAR)); g.close()

    for ancho, alto in TAMANOS:
        g = abrir(ancho, alto, 'acaYAfuera'); fallas.extend(f'{ancho}x{alto} acá y afuera: {x}' for x in g.evaluate(REVISAR))
        if ancho == 393: esperar('los sellos quedan centrados en su afiche', g.evaluate('''() => [...document.querySelectorAll('.afiche .sello')].every((s) => { const a = s.getBoundingClientRect(), b = s.parentElement.getBoundingClientRect(); return Math.abs(a.left + a.width / 2 - b.left - b.width / 2) < 4; })'''))
        tocar(g, '.afiches .afiche.super-serie'); esperar(f'{ancho}: avisa que si viaja no lo juega', 'esta semana viajás' in g.inner_text('.ficha').lower()); tocar(g, '[data-a=volver]')
        tocar(g, '.afiches .afiche.mundial'); fallas.extend(f'{ancho}x{alto} el de afuera de cerca: {x}' for x in g.evaluate(REVISAR)); g.close()

    g = abrir(1280, 720, 'temporada')
    tocar(g, '.afiches .afiche.tmt >> nth=0'); tocar(g, '[data-a=anotar]'); tocar(g, '[data-a=volver]'); tocar(g, '.afiches .afiche.tmt >> nth=1')
    esperar('avisa que el TMT es uno por fin de semana', 'uno por fin de semana' in g.inner_text('.detalle'))
    tocar(g, '[data-a=volver]'); tocar(g, '.afiches .afiche.regional >> nth=1'); tocar(g, '.cruz >> nth=1'); tocar(g, '[data-a=anotar]'); esperar('se anota a la segunda sede del Regional', g.locator('.sello').count() == 1)
    tocar(g, '[data-a=volver]'); tocar(g, '.afiches .afiche.equipos'); tocar(g, '[data-a="pedirDobles:si"]'); tocar(g, '[data-a=volver]'); esperar('pide el dobles del equipo', 'pediste' in g.inner_text('.lista').lower())
    tocar(g, '[data-a="pestana:jugados"]')
    antes = g.locator('.hoja').count(); tocar(g, '[data-a=masTorneos]'); esperar('carga más torneos', g.locator('.hoja').count() > antes)
    tocar(g, '[data-a="tipo:abierto"]'); esperar('filtra por tipo', 0 < g.locator('.hoja').count() < antes)
    g.close()

    g = abrir(390, 844, 'temporada')
    esperar('la nota del equipo está en los dos Regionales', g.locator('.nota-pegada').count() == 2)
    tocar(g, '.afiches .afiche.regional >> nth=0'); esperar('sin anotarse no ofrece faltar', g.locator('.nota-de-papel').count() == 1 and g.locator('[data-a="confirmarFalta:si"]').count() == 0)
    tocar(g, '.cruz >> nth=1'); tocar(g, '[data-a=anotar]'); tocar(g, '[data-a="confirmarFalta:si"]'); fallas.extend(f'faltar: {x}' for x in g.evaluate(REVISAR)); tocar(g, '[data-a="faltar:si"]'); tocar(g, '[data-a=volver]')
    esperar('falta y queda', 'Faltás a tu equipo' in g.inner_text('.nota-pegada >> nth=0')); tocar(g, '.afiches .afiche.regional >> nth=0'); tocar(g, '[data-a="faltar:no"]'); esperar('se arrepiente', g.locator('[data-a="confirmarFalta:si"]').count() == 1); g.close()

    def elegir(g, que, valor): g.select_option(f'[data-elige={que}]', valor); g.wait_for_function('!document.body.classList.contains("ocupado")')
    g = abrir(1366, 768, 'adulto'); tocar(g, '[data-a="pestana:rankings"]'); esperar('empieza en su división, con su fila', g.locator('.tabla .vos').count() == 1)
    vos = g.evaluate('(() => { const a = document.querySelector(".tabla .vos").getBoundingClientRect(), b = document.querySelector("#pantalla").getBoundingClientRect(); return a.top >= b.top && a.bottom <= b.bottom + 1; })()'); esperar('su fila está a la vista', vos)
    elegir(g, 'division', 'honor'); esperar('cambia de división', 'división de honor' in g.inner_text('.planilla-oficial h2').lower() and g.locator('.tabla li').count() > 10); esperar('la de la Federación es de todos juntos, sin Caballeros / Damas', g.locator('[data-a^="ranking:sexo"]').count() == 0 and 'jugadores' in g.inner_text('.planilla-oficial header').lower())
    tocar(g, '[data-a="ranking:cual:mundial"]'); elegir(g, 'categoria', 'sub19'); esperar('cambia el mundial', 'sub-19' in g.inner_text('.planilla-oficial h2').lower())
    tocar(g, '[data-a="pestana:clubes"]'); esperar('un banderín por club, uno es el suyo, y las copas', g.locator('.banderin').count() > 15 and g.locator('.tuyo').count() == 1 and g.locator('.estante figure').count() == 10); g.close()
    g = abrir(393, 735, 'nueva'); tocar(g, '[data-a="pestana:rankings"]'); tocar(g, '[data-a="ranking:cual:carrera"]'); esperar('sin puntos en la Carrera, lo explica', 'todavía no sumaste' in g.inner_text('.planilla-oficial').lower()); g.close()
    g = abrir(393, 735, 'temporada'); tocar(g, '[data-a="pestana:rankings"]'); tocar(g, '[data-a="ranking:cual:carrera"]'); esperar('la Carrera empieza en su mejor tabla, entera y con el corte', 'sub-15' in g.inner_text('.planilla-oficial h2').lower() and g.locator('.tabla li').count() > 40 and g.locator('.corte').count() == 1 and g.locator('.vos').count() == 1)
    tocar(g, '[data-a="ranking:rama:f"]'); esperar('pasa a Damas en la misma categoría', g.input_value('[data-elige=carrera]') == 'sub15-f'); elegir(g, 'carrera', 'mayores-f'); tocar(g, '[data-a="ranking:rama:m"]'); esperar('vuelve a Caballeros', g.input_value('[data-elige=carrera]') == 'honor' and g.locator('.tabla li').count() > 10); g.close()

    g = abrir(393, 735, 'temporada'); tocar(g, '[data-a="pestana:rankings"]'); tocar(g, '[data-a="ranking:cual:nacional"]'); esperar('el Nacional empieza en su mejor tabla, entera y con su fila', 'vos:' in g.inner_text('.planilla-oficial header').lower() and g.locator('.tabla li').count() > 40 and g.locator('.vos').count() == 1)
    esperar('solo ofrece las categorías con gente', g.locator('[data-elige=nacional] option').count() == 7 and g.evaluate('!document.querySelector("[data-elige=nacional]").innerText.includes("Maxi-70")'))
    suya = g.input_value('[data-elige=nacional]'); tocar(g, '[data-a="ranking:rama:f"]'); esperar('el Nacional pasa a Damas en la misma categoría', g.input_value('[data-elige=nacional]') == suya.replace('-m', '-f') and g.locator('.vos').count() == 0); elegir(g, 'nacional', 'tc-f'); esperar('cambia de categoría', 'todo competidor' in g.inner_text('.planilla-oficial h2').lower())
    tocar(g, '[data-a="ranking:cual:tmt"]'); esperar('el TMT empieza en su división, con su fila', 'la tuya' in g.evaluate('document.querySelector("[data-elige=tmt]").selectedOptions[0].textContent') and g.locator('.vos').count() == 1); elegir(g, 'tmt', 'octava'); esperar('cambia de división del TMT, hasta 100', '8va' in g.inner_text('.planilla-oficial h2').lower() and g.locator('.tabla li').count() >= 50); g.close()
    g = abrir(393, 735, 'nueva'); tocar(g, '[data-a="pestana:rankings"]')
    for cual, texto in (('nacional', 'todavía no tenés puesto'), ('tmt', 'todavía no jugaste')): tocar(g, f'[data-a="ranking:cual:{cual}"]'); esperar(f'sin haber jugado, el {cual} lo explica', texto in g.inner_text('.planilla-oficial').lower()); fallas.extend(f'{cual} sin jugar: {x}' for x in g.evaluate(REVISAR))
    g.close()

    for ancho, alto in TAMANOS:
        g = abrir(ancho, alto, 'lesionado'); fallas.extend(f'{ancho}x{alto} lesionado: {x}' for x in g.evaluate(REVISAR)); tocar(g, '.afiches .afiche.equipos'); fallas.extend(f'{ancho}x{alto} lesionado, la ficha: {x}' for x in g.evaluate(REVISAR))
        if ancho == 393:
            esperar('lesionado, su equipo juega sin él y no pide el dobles', 'juega sin vos' in g.inner_text('.ficha').lower() and g.locator('[data-a^=pedirDobles]').count() == 0); tocar(g, '[data-a="jugarLesionado:si"]')
            esperar('elige jugar igual y puede pedir el dobles', 'vas a jugar igual' in g.inner_text('.ficha').lower() and g.locator('[data-a^=pedirDobles]').count() == 1); tocar(g, '[data-a=volver]'); esperar('queda en el afiche', 'jugás igual' in g.inner_text('.equipos .nota-pegada').lower())
            tocar(g, '.afiches .afiche.equipos'); tocar(g, '[data-a="jugarLesionado:no"]'); esperar('se arrepiente de jugar lesionado', g.locator('[data-a="jugarLesionado:si"]').count() == 1)
        g.close()
    g = abrir(393, 735, 'lesionGrave'); tocar(g, '.afiches .afiche.equipos'); esperar('con una lesión grave no puede elegir y lo dice', 'grave' in g.inner_text('.ficha').lower() and g.locator('[data-a^=jugarLesionado]').count() == 0); g.close()

    # El sitio de la Liga y la Copa
    for ancho, alto in TAMANOS:
        g = abrir(ancho, alto, 'equipos'); aqui = f'{ancho}x{alto}'
        def mirar_sitio(paso): g.wait_for_timeout(120); fallas.extend(f'{aqui} equipos, {paso}: {x}' for x in g.evaluate(REVISAR)); capturas and g.screenshot(path=f'{capturas}/{aqui}-equipos-{paso}.png')
        tocar(g, '[data-a="pestana:equipos"]'); mirar_sitio('inicio')
        for seccion in ('resultados', 'proximos', 'equipo', 'competencias'): tocar(g, f'[data-a="equipos:seccion:{seccion}"]'); mirar_sitio(seccion)
        def competencia(cual): # en el celular la lista está cerrada
            if g.locator('.camino').is_visible() and not g.locator('.arbol.abierto').count(): tocar(g, '.camino')
            tocar(g, f'[data-a="{cual}"]')
        competencia('equipos:competencia:liga:actual'); mirar_sitio('la-lista'); competencia('equipos:categoria:octava'); mirar_sitio('octava'); competencia('equipos:competencia:copa:anterior'); competencia('equipos:etapa:playoff'); mirar_sitio('play-off'); tocar(g, '.cruce button >> nth=0'); mirar_sitio('quienes-jugaron'); g.close()
    g = abrir(393, 873, 'equipos'); tocar(g, '[data-a="pestana:equipos"]'); esperar('Inicio dice cómo va en los dos torneos', 'Juega la semifinal' in g.inner_text('.tarjetas') and 'Va 3º en la Zona Sur' in g.inner_text('.tarjetas') and not g.locator('#pantalla > nav').is_visible())
    tocar(g, '[data-a="equipos:suZona:copa"]'); esperar('va directo a su zona', 'La tuya' in g.inner_text('.zonas [aria-pressed=true]') and g.locator('.tabla .vos').count() == 1); tocar(g, '.zonas button >> nth=0'); esperar('mira otra zona', g.locator('.tabla .vos').count() == 0 and g.locator('.fecha').count() > 2)
    tocar(g, '.serie button:not(:disabled) >> nth=0'); esperar('una serie dice quiénes jugaron', g.locator('.quienes li').count() >= 4); tocar(g, '.serie button:not(:disabled) >> nth=0'); esperar('y se cierra', g.locator('.quienes').count() == 0)
    tocar(g, '[data-a="equipos:seccion:resultados"]'); antes = g.locator('.fecha').count(); esperar('en Resultados, primero la de su equipo y sin repetir', 'tuya' in g.locator('.serie >> nth=0').get_attribute('class') and g.evaluate('(() => { const x = [...document.querySelectorAll(".fecha")].map((f) => [...f.querySelectorAll(".serie")].map((s) => s.innerText)); return x.every((f) => new Set(f).size === f.length); })()')); tocar(g, '[data-a="equipos:mas"]'); esperar('ver más trae las otras fechas', g.locator('.fecha').count() > antes)
    tocar(g, '[data-a="equipos:torneo:liga"]'); g.select_option('[data-elige=categoria]', 'octava'); g.wait_for_function('!document.body.classList.contains("ocupado")'); esperar('Resultados de otra división', g.locator('.serie').count() > 3 and g.locator('.tuya').count() == 0)
    tocar(g, '[data-a="equipos:seccion:equipo"]'); esperar('Mi equipo: quiénes son y cuánto jugaron', g.locator('.plantel li').count() >= 3 and g.locator('.plantel .vos').count() == 1); tocar(g, '[data-a=salirDeEquipos]'); esperar('vuelve al escritorio', g.locator('#pantalla > nav').is_visible() and g.locator('.sitio').count() == 0); g.close()
    g = abrir(393, 735, 'nueva'); tocar(g, '[data-a="pestana:equipos"]'); esperar('sin equipo, dice por qué', 'ninguna edición' in g.inner_text('.tarjetas') and g.locator('.motivo').count() == 2)
    for seccion in ('resultados', 'proximos', 'competencias', 'equipo'): tocar(g, f'[data-a="equipos:seccion:{seccion}"]'); fallas.extend(f'equipos sin equipo, {seccion}: {x}' for x in g.evaluate(REVISAR))
    g.close()
    g = abrir(393, 873, 'argentino'); tocar(g, '[data-a="pestana:jugados"]')
    for i in range(g.locator('.hoja').count()):
        tocar(g, f'.hoja >> nth={i}')
        if g.locator('.ficha h3:has-text("Las series del equipo")').count(): break
        tocar(g, '[data-a=volver]')
    esperar('individual, dobles y equipos no se confunden', i == 3 and 'Equipos Sub-15' in g.inner_text('.ficha'))
    esperar('el Argentino por equipos: las series, con quiénes y tus partidos', g.locator('.ficha table').count() == 2 and 'Con ' in g.inner_text('.ficha')); fallas.extend(f'argentino por equipos: {x}' for x in g.evaluate(REVISAR)); capturas and g.screenshot(path=f'{capturas}/argentino.png'); g.close()

    # Con qué plan salió: en cada partido o, si fue siempre el mismo, una vez arriba
    for ancho, alto in ((320, 640), (393, 873), (1366, 768)):
        g = abrir(ancho, alto, 'conPlanes'); aqui = f'{ancho}x{alto}'; tocar(g, '[data-a="pestana:jugados"]'); vistos = set()
        for i in range(6):
            tocar(g, f'.hoja >> nth={i}'); arriba = 'Plan' in g.locator('.ficha dt').all_inner_texts(); filas = g.locator('.planilla .rival small').count(); cual = 'uno para todos' if arriba and not filas else 'uno por partido' if filas > 1 and not arriba else 'los dos'
            if cual not in vistos: fallas.extend(f'{aqui} {cual}: {x}' for x in g.evaluate(REVISAR)); capturas and g.screenshot(path=f'{capturas}/{aqui}-plan-{len(vistos)}.png')
            vistos.add(cual); tocar(g, '[data-a=volver]')
        esperar(f'{aqui}: el plan de cada partido, o uno solo arriba', vistos == {'uno para todos', 'uno por partido'}); g.close()

    g = abrir(393, 735, 'justo'); esperar('lo que viene: a unos llega, a otros guardando y a uno no', all(g.locator(f'.viene .{c}').count() for c in ('alcanza', 'guardando', 'noLlega')) and g.locator('.viene .consejo').count() == 1)
    g.click('.tira'); g.wait_for_timeout(1200); esperar('la tira lleva a la hoja', g.evaluate('(() => { const a = document.querySelector(".viene").getBoundingClientRect().top, b = document.querySelector(".lista").getBoundingClientRect().top; return a - b >= 0 && a - b < 40; })()')); g.close()

    for caso, texto in (('nueva', 'TMT'), ('sinPlata', 'no te alcanza'), ('libre', 'no hay torneos')):
        g = abrir(390, 844, caso)
        if caso == 'sinPlata': tocar(g, '.afiches .afiche >> nth=0')
        esperar(f'caso {caso}', texto.lower() in g.inner_text('#pagina').lower())
        fallas.extend(f'{caso}: {x}' for x in g.evaluate(REVISAR)); g.close()
    g = navegador.new_page(viewport={'width': 1440, 'height': 900})
    g.on('pageerror', lambda e: fallas.append(f'afiches: {e}')); g.on('requestfailed', lambda x: fallas.append(f'afiches: {x.url}'))
    g.goto(f'{URL}prueba/afiches.html'); g.wait_for_selector('.afiche'); g.wait_for_timeout(800)
    fallas.extend(g.evaluate('''() => [...document.querySelectorAll('.afiche')].flatMap((a) => { const p = a.getBoundingClientRect(), x = []; for (const e of a.querySelectorAll('.titular > *, .pie span')) { const c = e.getBoundingClientRect(); if (c.left < p.left + 2 || c.right > p.right - 2 || e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline') x.push('afiche que se corta: ' + e.textContent); } if (a.querySelector('.titular').getBoundingClientRect().bottom > p.top + p.height * .45) x.push('título muy alto: ' + a.innerText.slice(0, 40)); return x; })'''))
    if capturas: g.screenshot(path=f'{capturas}/afiches.png', full_page=True)
    navegador.close()

print('\n'.join(fallas))
print(f'{len(fallas)} errores')
sys.exit(bool(fallas))
